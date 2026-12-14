import { create } from "zustand";
import { toast } from "sonner";
import {
  buyPressure,
  detectClusters,
  detectSignals,
  extractFlows,
  extractReductions,
  flowsForWallet,
  meetsThreshold,
  scoreMarketMaker,
  toSignal,
} from "./engine";
import { formatHolding, formatUsd, marketTitle, shortWallet, windowLabel } from "./format";
import { getDeskSeed } from "./pascal-api";
import { loadSettings, saveSettings, windowMsFor } from "./settings";
import { listSignals, sendTelegram, upsertProfile, upsertSignals } from "./persist";
import type {
  DeskPhase,
  FlowEvent,
  MarketSlim,
  PositionSnap,
  PublicTrade,
  Settings,
  Signal,
  ClusterSignal,
  WalletProfile,
  WindowId,
} from "./types";

type DeskStore = {
  phase: DeskPhase;
  banner: string | null;
  markets: MarketSlim[];
  signals: Signal[];
  clusters: ClusterSignal[];
  profiles: Record<string, WalletProfile>;
  marks: Record<string, number>;
  tradeCount: number;
  flowCount: number;
  lastBeat: number | null;
  revision: number;
  seededWindowMs: number;
  settings: Settings;
  boot: () => void;
  updateSettings: (patch: Partial<Settings> & { windowId?: WindowId }) => void;
  watchSymbol: (symbol: string) => Promise<void>;
  refreshWallet: (wallet: string) => Promise<void>;
};

export type TapePrint = {
  id: string;
  symbol: string;
  takerSide: "BID" | "ASK";
  price: number;
  size: number;
  notional: number;
  maker: string;
  taker: string;
  ts: number;
};

const flows: FlowEvent[] = [];
const exits: FlowEvent[] = [];
const rawPrints: TapePrint[] = [];
const seenTrades = new Set<string>();
const seenOrder: string[] = [];
const accountAt = new Map<string, number>();
let ws: WebSocket | null = null;
let pingTimer: number | null = null;
let reconnectTimer: number | null = null;
let started = false;
let wsOpen = false;
const announcedSize = new Map<string, number>();
const announcedClusters = new Map<string, number>();
let upsertTimer: number | null = null;
const pendingUpserts = new Map<string, Signal>();
let accountQueue: string[] = [];
let pumping = false;
let reconnectDelay = 2_500;
let watchdog: number | null = null;
let recomputeTimer: number | null = null;

function marketMap(): Map<string, MarketSlim> {
  return new Map(useDesk.getState().markets.map((market) => [market.symbol, market]));
}

export function getFlows(): FlowEvent[] {
  return flows;
}

export function walletFlows(wallet: string): FlowEvent[] {
  return flowsForWallet(flows, wallet).sort((a, b) => b.ts - a.ts);
}

export function pressureNow() {
  const { settings } = useDesk.getState();
  return buyPressure(flows, settings.windowMs, Date.now());
}

export const useDesk = create<DeskStore>((set, get) => ({
  phase: "idle",
  banner: null,
  markets: [],
  signals: [],
  clusters: [],
  profiles: {},
  marks: {},
  tradeCount: 0,
  flowCount: 0,
  lastBeat: null,
  revision: 0,
  seededWindowMs: 0,
  settings: loadSettings(),
  boot: () => {
    if (started || typeof window === "undefined") return;
    started = true;
    const settings = loadSettings();
    set({ settings, phase: "scanning" });
    void hydrateArchived();
    void seed(Math.max(settings.windowMs, settings.clusterWindowMs));
    connect();
    startPoll();
    startMarkPoll();
    startWatchdog();
  },
  updateSettings: (patch) => {
    const prev = get().settings;
    const windowId = patch.windowId ?? prev.windowId;
    const minNotional = Math.min(
      5_000_000,
      Math.max(50, patch.minNotional ?? prev.minNotional),
    );
    const next: Settings = {
      ...prev,
      ...patch,
      windowId,
      windowMs: windowMsFor(windowId),
      mode: "notional",
      minNotional,
      clusterWindowId: windowId,
      clusterWindowMs: windowMsFor(windowId),
      clusterMinWallets: Math.min(
        6,
        Math.max(2, Math.round(patch.clusterMinWallets ?? prev.clusterMinWallets)),
      ),
      clusterMinNotional: minNotional,
    };
    saveSettings(next);
    set({ settings: next });
    recompute();
    const horizon = Math.max(next.windowMs, next.clusterWindowMs);
    if (horizon > get().seededWindowMs) void seed(horizon);
  },
  watchSymbol: async (symbol) => {
    const cleaned = symbol.trim();
    if (!/^[A-Za-z0-9._:-]{1,96}$/.test(cleaned)) {
      toast.error("That symbol doesn't look like a Pascal market.");
      return;
    }
    try {
      const url = new URL("https://data.pascal.trade/api/v1/trades");
      url.searchParams.set("symbols", cleaned);
      url.searchParams.set("limit", "100");
      const res = await fetch(url);
      if (!res.ok) throw new Error("lookup failed");
      const body = (await res.json()) as { data?: { items?: PublicTrade[] } };
      const items = body.data?.items ?? [];
      ingestTrades(items);
      if (!items.length) toast.message("No recent prints for that symbol.");
      else toast.message(`Added ${items.length} prints from ${cleaned}.`);
    } catch {
      toast.error("Couldn't load that market.");
    }
  },
  refreshWallet: async (wallet) => {
    await pullAccount(wallet, true);
  },
}));

async function hydrateArchived() {
  try {
    const archived = await listSignals();
    if (!archived.length) return;
    const settings = useDesk.getState().settings;
    const cutoff = Date.now() - settings.windowMs;
    const fresh = archived.filter(
      (signal) =>
        signal.notional >= settings.minNotional &&
        signal.lastTs >= cutoff &&
        !(settings.hideMakers && signal.suppressed),
    );
    if (!fresh.length) return;
    const current = useDesk.getState().signals;
    if (current.length) return;
    useDesk.setState({ signals: fresh });
  } catch {
    // Archive is optional. Live detection still runs.
  }
}

async function seed(windowMs: number) {
  try {
    const result = await getDeskSeed({ data: { windowMs } });
    useDesk.setState((state) => ({
      markets: result.markets,
      marks: mergeMarks(state.marks, result.markets),
      seededWindowMs: Math.max(state.seededWindowMs, windowMs),
      banner: null,
    }));
    ingestTrades(result.trades);
    if (wsOpen) useDesk.setState({ phase: "live" });
  } catch {
    useDesk.setState({
      banner: "Historical scan didn't finish. Live prints will still appear.",
      phase: wsOpen ? "live" : "offline",
    });
  }
}

let pollTimer: number | null = null;
let markTimer: number | null = null;
let marking = false;

function mergeMarks(current: Record<string, number>, markets: MarketSlim[]): Record<string, number> {
  const next = { ...current };
  for (const market of markets) {
    if (market.mark != null && Number.isFinite(market.mark)) next[market.symbol] = market.mark;
  }
  return next;
}

function applyMarks(incoming: Map<string, number>) {
  if (!incoming.size) return;
  useDesk.setState((state) => {
    const marks = { ...state.marks };
    let changed = false;
    for (const [symbol, mark] of incoming) {
      if (marks[symbol] !== mark) {
        marks[symbol] = mark;
        changed = true;
      }
    }
    if (!changed) return state;
    const markets = state.markets.map((market) => {
      const mark = incoming.get(market.symbol);
      if (mark == null || mark === market.mark) return market;
      return { ...market, mark };
    });
    return { marks, markets };
  });
}

function startMarkPoll() {
  if (markTimer != null || typeof window === "undefined") return;
  void refreshMarks();
  markTimer = window.setInterval(() => {
    void refreshMarks();
  }, 8_000);
}

async function refreshMarks() {
  if (marking) return;
  const symbols = [
    ...new Set([
      ...useDesk.getState().signals.map((signal) => signal.symbol),
      ...(useDesk.getState().clusters ?? []).map((cluster) => cluster.symbol),
    ]),
  ].slice(0, 40);
  if (!symbols.length) return;
  marking = true;
  try {
    const res = await fetch("https://data.pascal.trade/api/v1/markets/search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ symbols, events: [], games: [] }),
    });
    if (!res.ok) return;
    const body = (await res.json()) as { data?: Array<{ symbol?: string; mark_price?: string }> };
    const incoming = new Map<string, number>();
    for (const market of body.data ?? []) {
      if (!market.symbol) continue;
      const mark = Number(market.mark_price);
      if (Number.isFinite(mark)) incoming.set(market.symbol, mark);
    }
    applyMarks(incoming);
  } catch {
    // The last mark stays on the card until the next tick.
  } finally {
    marking = false;
  }
}

function startPoll() {
  if (pollTimer != null || typeof window === "undefined") return;
  pollTimer = window.setInterval(() => {
    void pollTopMarkets();
  }, 20_000);
}

async function pollTopMarkets() {
  const markets = useDesk
    .getState()
    .markets.filter((market) => market.volume24h > 0 || market.trades24h > 0)
    .slice(0, 16);
  if (!markets.length) return;
  const url = new URL("https://data.pascal.trade/api/v1/trades/batch");
  url.searchParams.set("symbols", markets.map((market) => market.symbol).join(","));
  url.searchParams.set("limit", "15");
  try {
    const res = await fetch(url);
    if (!res.ok) return;
    const body = (await res.json()) as {
      data?: { items?: { trades?: PublicTrade[] }[] };
    };
    const trades = (body.data?.items ?? []).flatMap((item) => item.trades ?? []);
    ingestTrades(trades);
  } catch {
    // The socket remains the primary feed.
  }
}

function connect() {
  if (typeof window === "undefined") return;
  const previous = ws;
  ws = null;
  try {
    previous?.close();
  } catch {
    // ignore a socket that was already closed
  }
  const socket = new WebSocket("wss://data.pascal.trade/ws");
  ws = socket;
  socket.onopen = () => {
    if (ws !== socket) return;
    wsOpen = true;
    reconnectDelay = 2_500;
    socket.send(JSON.stringify({ type: "subscribe", channels: [{ channel: "all_trades" }] }));
    useDesk.setState({ phase: "live", lastBeat: Date.now(), banner: null });
    if (pingTimer) window.clearInterval(pingTimer);
    pingTimer = window.setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "ping" }));
    }, 25_000);
  };
  socket.onmessage = (event) => {
    if (ws !== socket) return;
    let message: { type?: string; channel?: string; data?: PublicTrade[] };
    try {
      message = JSON.parse(String(event.data)) as typeof message;
    } catch {
      return;
    }
    if (message.type === "pong" || message.type === "ping") {
      useDesk.setState({ lastBeat: Date.now() });
      return;
    }
    const trades = readSocketTrades(message);
    if (!trades) return;
    useDesk.setState({ lastBeat: Date.now(), phase: "live" });
    ingestTrades(trades);
  };
  socket.onclose = () => {
    if (ws !== socket) return;
    wsOpen = false;
    if (pingTimer) window.clearInterval(pingTimer);
    useDesk.setState({ phase: "reconnecting" });
    if (reconnectTimer) window.clearTimeout(reconnectTimer);
    const wait = reconnectDelay;
    reconnectDelay = Math.min(30_000, Math.round(reconnectDelay * 1.6));
    reconnectTimer = window.setTimeout(connect, wait);
  };
  socket.onerror = () => {
    if (ws === socket) socket.close();
  };
}

function startWatchdog() {
  if (watchdog != null || typeof window === "undefined") return;
  watchdog = window.setInterval(() => {
    if (!wsOpen) return;
    const beat = useDesk.getState().lastBeat;
    if (beat && Date.now() - beat > 75_000) {
      useDesk.setState({ phase: "reconnecting" });
      connect();
    }
  }, 15_000);
}

function readSocketTrades(message: {
  channel?: string;
  data?: PublicTrade[] | PublicTrade;
}): PublicTrade[] | null {
  if (message.channel !== "all_trades" && message.channel !== "trades") return null;
  if (Array.isArray(message.data)) return message.data;
  if (message.data && typeof message.data === "object" && message.data.trade_id) return [message.data];
  return [];
}

function rememberTrade(id: string): boolean {
  if (seenTrades.has(id)) return false;
  seenTrades.add(id);
  seenOrder.push(id);
  if (seenOrder.length > 200_000) {
    const dropped = seenOrder.splice(0, seenOrder.length - 200_000);
    for (const old of dropped) seenTrades.delete(old);
  }
  return true;
}

function retentionCutoff(): number {
  const settings = useDesk.getState().settings;
  const horizon = Math.max(settings.windowMs, settings.clusterWindowMs);
  return Date.now() - horizon;
}

function dropOlder<T extends { ts: number }>(list: T[], cutoff: number) {
  const kept = list.filter((item) => item.ts >= cutoff);
  if (kept.length !== list.length) list.splice(0, list.length, ...kept);
}

function trimStreams() {
  const cutoff = retentionCutoff();
  dropOlder(flows, cutoff);
  dropOlder(exits, cutoff);
  dropOlder(rawPrints, cutoff);
}

function ingestTrades(trades: PublicTrade[]) {
  let added = 0;
  for (const trade of trades) {
    if (!trade?.trade_id || !rememberTrade(trade.trade_id)) continue;
    added += 1;
    rawPrints.push(toTapePrint(trade));
    flows.push(...extractFlows(trade));
    exits.push(...extractReductions(trade));
  }
  trimStreams();
  if (!added) return;
  useDesk.setState((state) => ({
    tradeCount: state.tradeCount + added,
    flowCount: flows.length,
    revision: state.revision + 1,
  }));
  scheduleRecompute();
}

function toTapePrint(trade: PublicTrade): TapePrint {
  const size = Number(trade.size);
  const price = Number(trade.price);
  const ts = Number(trade.trade_ts_ms);
  const safeSize = Number.isFinite(size) ? size : 0;
  const safePrice = Number.isFinite(price) ? price : 0;
  return {
    id: trade.trade_id,
    symbol: trade.symbol,
    takerSide: trade.taker_side === "ASK" ? "ASK" : "BID",
    price: safePrice,
    size: safeSize,
    notional: safeSize * safePrice,
    maker: trade.maker,
    taker: trade.taker,
    ts: Number.isFinite(ts) ? ts : Date.now(),
  };
}

function scheduleRecompute() {
  if (typeof window === "undefined") {
    recompute();
    return;
  }
  if (recomputeTimer != null) return;
  recomputeTimer = window.setTimeout(() => {
    recomputeTimer = null;
    recompute();
  }, 180);
}

function recompute() {
  trimStreams();
  const state = useDesk.getState();
  const drafts = detectSignals(flows, state.settings);
  const byWallet = new Map<string, FlowEvent[]>();
  for (const flow of flows) {
    const list = byWallet.get(flow.wallet);
    if (list) list.push(flow);
    else byWallet.set(flow.wallet, [flow]);
  }
  const blacklist = new Set(state.settings.blacklist);
  const verdicts = new Map<string, ReturnType<typeof scoreMarketMaker>>();
  const verdictFor = (wallet: string) => {
    const cached = verdicts.get(wallet);
    if (cached) return cached;
    const profile = state.profiles[wallet];
    const verdict = scoreMarketMaker(
      byWallet.get(wallet) ?? [],
      profile ? { maker: profile.makerNotional, taker: profile.takerNotional } : null,
      state.settings.makerRatioCutoff,
      state.settings.mmSuppressScore,
      blacklist.has(wallet),
    );
    verdicts.set(wallet, verdict);
    return verdict;
  };
  const previous = new Map(state.signals.map((signal) => [signal.id, signal]));
  const signals = drafts.map((draft) => {
    const profile = state.profiles[draft.wallet];
    const prior = previous.get(draft.id);
    const holding = holdingFor(profile, draft.symbol, prior);
    return toSignal(
      draft,
      verdictFor(draft.wallet),
      profile?.username ?? prior?.username ?? null,
      holding.size,
      holding.entry,
    );
  });

  signals.sort((a, b) => {
    if (a.suppressed !== b.suppressed) return a.suppressed ? 1 : -1;
    if (a.downranked !== b.downranked) return a.downranked ? 1 : -1;
    return b.lastTs - a.lastTs;
  });

  const clusterSettings = {
    windowMs: state.settings.windowMs,
    minWallets: state.settings.clusterMinWallets,
    minNotional: state.settings.minNotional,
    excluded: clusterExcluded(state.settings, verdictFor),
  };
  const clusters = detectClusters(flows, "buy", clusterSettings)
    .map((cluster) => ({
      ...cluster,
      members: cluster.members.map((member) => ({
        ...member,
        username: state.profiles[member.wallet]?.username ?? member.username,
      })),
    }))
    .sort((a, b) => b.lastTs - a.lastTs || b.notional - a.notional);

  const covered = new Set<string>();
  for (const cluster of clusters) {
    for (const member of cluster.members) {
      covered.add(`${member.wallet}|${cluster.symbol}|${cluster.side}`);
    }
  }
  const tape = signals.filter(
    (signal) => !covered.has(`${signal.wallet}|${signal.symbol}|${signal.side}`),
  );

  useDesk.setState({ signals, clusters, revision: state.revision + 1 });
  notifyFresh(tape);
  notifyClusters(clusters);
  queuePersist(signals);
  scheduleAccounts(signals);
  for (const cluster of clusters) {
    scheduleAccounts(
      cluster.members.map((member) => ({
        wallet: member.wallet,
        suppressed: false,
      })),
    );
  }
}

function clusterExcluded(
  settings: Settings,
  verdictFor: (wallet: string) => { suppressed: boolean },
): Set<string> {
  const excluded = new Set(settings.blacklist);
  const cutoff = Date.now() - settings.windowMs;
  const recent = new Map<string, number>();
  for (const flow of flows) {
    if (flow.ts < cutoff) continue;
    recent.set(flow.wallet, (recent.get(flow.wallet) ?? 0) + flow.notional);
  }
  for (const [wallet, notional] of recent) {
    if (notional < settings.minNotional) continue;
    if (verdictFor(wallet).suppressed) excluded.add(wallet);
  }
  return excluded;
}

function holdingFor(
  profile: WalletProfile | undefined,
  symbol: string,
  prior: Signal | undefined,
): { size: number | null; entry: number | null } {
  if (profile) {
    const position = profile.positions.find((item) => item.symbol === symbol);
    if (position) return { size: position.size, entry: position.entry };
    return { size: 0, entry: null };
  }
  return { size: prior?.holdingSize ?? null, entry: prior?.holdingEntry ?? null };
}

function notifyClusters(clusters: ClusterSignal[]) {
  const liveIds = new Set(clusters.map((cluster) => cluster.id));
  if (announcedClusters.size > 200) {
    for (const id of announcedClusters.keys()) {
      if (!liveIds.has(id)) announcedClusters.delete(id);
    }
  }
  const fresh = clusters.filter((cluster) => {
    if (Date.now() - cluster.lastTs > 120_000) return false;
    return cluster.members.length > (announcedClusters.get(cluster.id) ?? 0);
  });
  for (const cluster of fresh.slice(0, 2)) {
    announcedClusters.set(cluster.id, cluster.members.length);
    const markets = marketMap();
    const name = marketTitle(markets.get(cluster.symbol), cluster.symbol);
    const bought = cluster.side === "LONG" ? name.outcome || name.event : `NO on ${name.outcome || name.event}`;
    const settings = useDesk.getState().settings;
    toast.message(
      `In the last ${windowLabel(settings.windowId)}, ${cluster.members.length} wallets bought ${bought}`,
      { description: `Each above ${formatUsd(settings.minNotional)}` },
    );
  }
}

function notifyFresh(signals: Signal[]) {
  const liveIds = new Set(signals.map((signal) => signal.id));
  if (announcedSize.size > 800) {
    for (const id of announcedSize.keys()) {
      if (!liveIds.has(id)) announcedSize.delete(id);
    }
  }
  const fresh = signals.filter((signal) => {
    if (signal.suppressed) return false;
    if (Date.now() - signal.lastTs > 120_000) return false;
    const seen = announcedSize.get(signal.id) ?? 0;
    return seen === 0 || signal.contracts >= seen + Math.max(40, seen * 0.25);
  });
  for (const signal of fresh.slice(0, 3)) {
    announcedSize.set(signal.id, signal.contracts);
    const markets = marketMap();
    const name = marketTitle(markets.get(signal.symbol), signal.symbol);
    const bought = signal.side === "LONG" ? name.outcome || name.event : `NO on ${name.outcome || name.event}`;
    const settings = useDesk.getState().settings;
    toast.message(
      `Wallet ${shortWallet(signal.wallet)} bought ${formatUsd(signal.notional)}`,
      { description: `${bought} in the last ${windowLabel(settings.windowId)}` },
    );
    void maybeTelegram(signal, name.event, name.outcome);
  }
}

async function maybeTelegram(
  signal: Signal,
  event: string,
  outcome: string,
) {
  const settings = useDesk.getState().settings;
  if (!settings.telegramEnabled || !settings.telegramToken || !settings.telegramChatId) return;
  const bought = signal.side === "LONG" ? event : `NO on ${outcome || event}`;
  const text = [
    `Wallet ${shortWallet(signal.wallet)} bought ${formatUsd(signal.notional)} of ${bought} in the last ${windowLabel(settings.windowId)}.`,
    signal.holdingSize == null ? "" : `Holding ${formatHolding(signal.holdingSize)}`,
  ]
    .filter(Boolean)
    .join("\n");
  try {
    const result = await sendTelegram({
      data: { token: settings.telegramToken, chatId: settings.telegramChatId, text },
    });
    if (!result.ok) toast.error("Telegram didn't accept that alert.");
  } catch {
    toast.error("Telegram alert failed.");
  }
}

function queuePersist(signals: Signal[]) {
  for (const signal of signals) {
    if (signal.suppressed) continue;
    if (!meetsThreshold(signal.contracts, signal.notional, useDesk.getState().settings)) continue;
    pendingUpserts.set(signal.id, signal);
  }
  if (upsertTimer != null || typeof window === "undefined") return;
  upsertTimer = window.setTimeout(() => {
    upsertTimer = null;
    const batch = [...pendingUpserts.values()].slice(0, 40);
    pendingUpserts.clear();
    if (!batch.length) return;
    void upsertSignals({ data: { signals: batch } }).catch(() => {
      // Persistence is best-effort. The live feed does not depend on it.
    });
  }, 1500);
}

function scheduleAccounts(signals: { wallet: string; suppressed?: boolean }[]) {
  let considered = 0;
  for (const signal of signals) {
    if (signal.suppressed) continue;
    considered += 1;
    if (considered > 20) break;
    const at = accountAt.get(signal.wallet) ?? 0;
    if (Date.now() - at < 60_000) continue;
    if (accountQueue.includes(signal.wallet)) continue;
    accountQueue.push(signal.wallet);
  }
  void pumpAccounts();
}

async function pumpAccounts() {
  if (pumping) return;
  pumping = true;
  while (accountQueue.length) {
    const wallet = accountQueue.shift();
    if (!wallet) break;
    await pullAccount(wallet, false);
    await new Promise((resolve) => setTimeout(resolve, 280));
  }
  pumping = false;
}

type AccountResponse = {
  username?: string | null;
  collateral_usd?: string;
  lifetime_stats?: {
    maker?: { volume_notional_usd?: string };
    taker?: { volume_notional_usd?: string };
  };
  positions?: Array<{
    symbol: string;
    size: string;
    average_entry_price?: string;
    mark_price?: string;
    unrealized_pnl_usd?: string;
  }>;
};

async function pullAccount(wallet: string, force: boolean) {
  const at = accountAt.get(wallet) ?? 0;
  if (!force && Date.now() - at < 45_000) return;
  accountAt.set(wallet, Date.now());
  try {
    const res = await fetch(`https://data.pascal.trade/api/v1/accounts/${wallet}`);
    if (!res.ok) {
      await fillFromHolders(wallet);
      return;
    }
    const body = (await res.json()) as { data?: AccountResponse };
    const data = body.data;
    if (!data) return;
    const positions: PositionSnap[] = (data.positions ?? []).map((position) => ({
      symbol: position.symbol,
      size: Number(position.size),
      entry: Number(position.average_entry_price ?? 0),
      mark: position.mark_price != null ? Number(position.mark_price) : null,
      upnl: position.unrealized_pnl_usd != null ? Number(position.unrealized_pnl_usd) : null,
    }));
    const makerNotional = Number(data.lifetime_stats?.maker?.volume_notional_usd ?? 0);
    const takerNotional = Number(data.lifetime_stats?.taker?.volume_notional_usd ?? 0);
    const total = makerNotional + takerNotional;
    const profile: WalletProfile = {
      wallet,
      username: data.username ?? null,
      collateral: data.collateral_usd != null ? Number(data.collateral_usd) : null,
      makerNotional,
      takerNotional,
      makerRatio: total > 0 ? makerNotional / total : 0,
      positions,
      mmScore: 0,
      mmReasons: [],
      updatedAt: Date.now(),
    };
    const verdict = scoreMarketMaker(
      flowsForWallet(flows, wallet),
      { maker: makerNotional, taker: takerNotional },
      useDesk.getState().settings.makerRatioCutoff,
      useDesk.getState().settings.mmSuppressScore,
      useDesk.getState().settings.blacklist.includes(wallet),
    );
    profile.mmScore = verdict.score;
    profile.mmReasons = verdict.reasons;
    useDesk.setState((state) => ({
      profiles: { ...state.profiles, [wallet]: profile },
    }));
    scheduleRecompute();
    void upsertProfile({
      data: {
        wallet,
        username: profile.username,
        collateral: profile.collateral,
        makerNotional,
        takerNotional,
        makerRatio: profile.makerRatio,
        positionCount: positions.length,
        mmScore: profile.mmScore,
        mmReasons: profile.mmReasons,
      },
    }).catch(() => undefined);
  } catch {
    await fillFromHolders(wallet);
  }
}

type HolderRow = {
  owner?: string;
  position?: {
    symbol?: string;
    size?: string;
    average_entry_price?: string;
    mark_price?: string;
    unrealized_pnl_usd?: string;
  };
};

async function fillFromHolders(wallet: string) {
  const symbols = [
    ...new Set(
      useDesk
        .getState()
        .signals.filter((signal) => signal.wallet === wallet)
        .slice(0, 4)
        .map((signal) => signal.symbol),
    ),
  ];
  if (!symbols.length) return;
  try {
    const url = new URL("https://data.pascal.trade/api/v1/top-holders");
    url.searchParams.set("symbols", symbols.join(","));
    url.searchParams.set("limit", "50");
    const res = await fetch(url);
    if (!res.ok) return;
    const body = (await res.json()) as {
      data?: { holders?: Record<string, { longs?: HolderRow[]; shorts?: HolderRow[] }> };
    };
    const holders = body.data?.holders ?? {};
    const positions: PositionSnap[] = [];
    for (const symbol of symbols) {
      const book = holders[symbol];
      const rows = [...(book?.longs ?? []), ...(book?.shorts ?? [])];
      const match = rows.find((row) => row.owner === wallet && row.position);
      if (!match?.position) continue;
      positions.push({
        symbol: match.position.symbol || symbol,
        size: Number(match.position.size ?? 0),
        entry: Number(match.position.average_entry_price ?? 0),
        mark: match.position.mark_price != null ? Number(match.position.mark_price) : null,
        upnl:
          match.position.unrealized_pnl_usd != null
            ? Number(match.position.unrealized_pnl_usd)
            : null,
      });
    }
    if (!positions.length) return;
    const prev = useDesk.getState().profiles[wallet];
    const profile: WalletProfile = prev ?? {
      wallet,
      username: null,
      collateral: null,
      makerNotional: 0,
      takerNotional: 0,
      makerRatio: 0,
      positions: [],
      mmScore: 0,
      mmReasons: [],
      updatedAt: Date.now(),
    };
    const bySymbol = new Map(profile.positions.map((position) => [position.symbol, position]));
    for (const position of positions) bySymbol.set(position.symbol, position);
    useDesk.setState((state) => ({
      profiles: {
        ...state.profiles,
        [wallet]: { ...profile, positions: [...bySymbol.values()], updatedAt: Date.now() },
      },
    }));
    scheduleRecompute();
  } catch {
    // Holdings stay blank when both account and top-holder reads fail.
  }
}

export function recentPrints(limit = 80): TapePrint[] {
  const start = Math.max(0, rawPrints.length - Math.max(limit * 4, limit));
  return rawPrints
    .slice(start)
    .sort((a, b) => b.ts - a.ts || b.id.localeCompare(a.id))
    .slice(0, limit);
}
