import type { ClusterAction, ClusterSignal, FlowEvent, PublicTrade, Settings, Side, Signal } from "./types";

const WALLET_RE = /^[1-9A-HJ-NP-Za-km-z]{32,48}$/;

export function isWallet(value: string): boolean {
  return WALLET_RE.test(value);
}

function num(value: string | number | null | undefined): number {
  if (value == null || value === "") return Number.NaN;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : Number.NaN;
}

function increase(
  prev: number | null,
  delta: number,
): { side: Side; contracts: number } | null {
  if (!(Math.abs(delta) > 0)) return null;
  if (prev == null || !Number.isFinite(prev)) {
    return delta > 0
      ? { side: "LONG", contracts: delta }
      : { side: "SHORT", contracts: -delta };
  }
  const next = prev + delta;
  if (delta > 0 && prev >= 0) return { side: "LONG", contracts: delta };
  if (delta < 0 && prev <= 0) return { side: "SHORT", contracts: -delta };
  if (delta < 0 && prev > 0) {
    if (next >= 0) return null;
    return { side: "SHORT", contracts: -next };
  }
  if (delta > 0 && prev < 0) {
    if (next <= 0) return null;
    return { side: "LONG", contracts: next };
  }
  return null;
}

function decrease(
  prev: number | null,
  delta: number,
  reduceOnly: boolean,
): { side: Side; contracts: number } | null {
  if (!(Math.abs(delta) > 0)) return null;
  if (prev != null && Number.isFinite(prev)) {
    if (delta < 0 && prev > 0) {
      const closed = Math.min(prev, -delta);
      return closed > 0 ? { side: "LONG", contracts: closed } : null;
    }
    if (delta > 0 && prev < 0) {
      const closed = Math.min(-prev, delta);
      return closed > 0 ? { side: "SHORT", contracts: closed } : null;
    }
    return null;
  }
  if (!reduceOnly) return null;
  return delta < 0
    ? { side: "LONG", contracts: -delta }
    : { side: "SHORT", contracts: delta };
}

function notionOf(side: Side, contracts: number, price: number): number {
  if (price >= 0 && price <= 1) {
    return side === "LONG" ? contracts * price : contracts * (1 - price);
  }
  return contracts * price;
}

function toFlow(
  trade: PublicTrade,
  role: "taker" | "maker",
  wallet: string,
  inc: { side: Side; contracts: number },
  price: number,
  ts: number,
): FlowEvent {
  return {
    id: `${trade.trade_id}:${role}`,
    tradeId: trade.trade_id,
    wallet,
    symbol: trade.symbol,
    side: inc.side,
    role,
    contracts: inc.contracts,
    price,
    notional: notionOf(inc.side, inc.contracts, price),
    ts,
  };
}

/** Directional increases only. Closes, covers, and reduce-only fills are dropped. */
export function extractFlows(trade: PublicTrade): FlowEvent[] {
  const size = num(trade.size);
  const price = num(trade.price);
  const ts = num(trade.trade_ts_ms);
  if (!(size > 0) || !(price >= 0) || !(ts > 0)) return [];
  if (!trade.maker || !trade.taker || !trade.symbol) return [];

  const takerDelta = trade.taker_side === "BID" ? size : -size;
  const makerDelta = -takerDelta;
  const out: FlowEvent[] = [];

  if (!trade.taker_reduce_only) {
    const prev =
      trade.taker_position_size_prev != null
        ? num(trade.taker_position_size_prev)
        : null;
    const inc = increase(prev, takerDelta);
    if (inc) out.push(toFlow(trade, "taker", trade.taker, inc, price, ts));
  }
  if (!trade.maker_reduce_only) {
    const prev =
      trade.maker_position_size_prev != null
        ? num(trade.maker_position_size_prev)
        : null;
    const inc = increase(prev, makerDelta);
    if (inc) out.push(toFlow(trade, "maker", trade.maker, inc, price, ts));
  }
  return out;
}

/** Position reductions only. Opens stay in extractFlows so whale signals do not change. */
export function extractReductions(trade: PublicTrade): FlowEvent[] {
  const size = num(trade.size);
  const price = num(trade.price);
  const ts = num(trade.trade_ts_ms);
  if (!(size > 0) || !(price >= 0) || !(ts > 0)) return [];
  if (!trade.maker || !trade.taker || !trade.symbol) return [];

  const takerDelta = trade.taker_side === "BID" ? size : -size;
  const makerDelta = -takerDelta;
  const out: FlowEvent[] = [];

  const takerPrev =
    trade.taker_position_size_prev != null ? num(trade.taker_position_size_prev) : null;
  const takerCut = decrease(takerPrev, takerDelta, trade.taker_reduce_only === true);
  if (takerCut) out.push(toFlow(trade, "taker", trade.taker, takerCut, price, ts));

  const makerPrev =
    trade.maker_position_size_prev != null ? num(trade.maker_position_size_prev) : null;
  const makerCut = decrease(makerPrev, makerDelta, trade.maker_reduce_only === true);
  if (makerCut) out.push(toFlow(trade, "maker", trade.maker, makerCut, price, ts));
  return out;
}

export type Aggregate = {
  contracts: number;
  notional: number;
  avgPrice: number;
  fillCount: number;
  takerContracts: number;
  makerContracts: number;
  firstTs: number;
  lastTs: number;
};

export function aggregate(bucket: FlowEvent[]): Aggregate {
  let contracts = 0;
  let notional = 0;
  let takerContracts = 0;
  let makerContracts = 0;
  let priceWeighted = 0;
  for (const event of bucket) {
    contracts += event.contracts;
    notional += event.notional;
    priceWeighted += event.price * event.contracts;
    if (event.role === "taker") takerContracts += event.contracts;
    else makerContracts += event.contracts;
  }
  return {
    contracts,
    notional,
    avgPrice: contracts > 0 ? priceWeighted / contracts : 0,
    fillCount: bucket.length,
    takerContracts,
    makerContracts,
    firstTs: bucket[0]?.ts ?? 0,
    lastTs: bucket[bucket.length - 1]?.ts ?? 0,
  };
}

export function meetsThreshold(
  contracts: number,
  notional: number,
  settings: Pick<Settings, "mode" | "minContracts" | "minNotional">,
): boolean {
  if (settings.mode === "contracts") return contracts >= settings.minContracts;
  if (settings.mode === "notional") return notional >= settings.minNotional;
  return contracts >= settings.minContracts || notional >= settings.minNotional;
}

type Draft = {
  id: string;
  wallet: string;
  symbol: string;
  side: Side;
  contracts: number;
  notional: number;
  avgPrice: number;
  fillCount: number;
  windowMs: number;
  firstTs: number;
  lastTs: number;
  takerContracts: number;
  makerContracts: number;
};

function draftFrom(
  key: string,
  originTs: number,
  agg: Aggregate,
  windowMs: number,
): Draft {
  const [wallet, symbol, side] = key.split("|");
  return {
    id: `${key}|${originTs}`,
    wallet,
    symbol,
    side: side as Side,
    contracts: agg.contracts,
    notional: agg.notional,
    avgPrice: agg.avgPrice,
    fillCount: agg.fillCount,
    windowMs,
    firstTs: agg.firstTs,
    lastTs: agg.lastTs,
    takerContracts: agg.takerContracts,
    makerContracts: agg.makerContracts,
  };
}

/**
 * Same wallet, market, and side inside the window collapse into one signal.
 * The id stays on the cluster that started after a gap, so a sliding window
 * does not mint a second signal. Size is the sum still inside the window.
 */
export function detectSignals(
  flows: FlowEvent[],
  settings: Pick<Settings, "mode" | "minContracts" | "minNotional" | "windowMs">,
): Draft[] {
  const groups = new Map<string, FlowEvent[]>();
  for (const flow of flows) {
    const key = `${flow.wallet}|${flow.symbol}|${flow.side}`;
    const list = groups.get(key);
    if (list) list.push(flow);
    else groups.set(key, [flow]);
  }

  const signals: Draft[] = [];
  for (const [key, events] of groups) {
    events.sort((a, b) => a.ts - b.ts || a.id.localeCompare(b.id));
    let bucket: FlowEvent[] = [];
    let originTs = 0;
    let open: Draft | null = null;

    const close = () => {
      if (open) signals.push(open);
      open = null;
      bucket = [];
      originTs = 0;
    };

    for (const event of events) {
      const prev = bucket[bucket.length - 1];
      if (prev && event.ts - prev.ts > settings.windowMs) close();
      if (!bucket.length) originTs = event.ts;
      bucket.push(event);
      const minTs = event.ts - settings.windowMs;
      while (bucket.length && bucket[0].ts < minTs) bucket.shift();
      if (!bucket.length) continue;
      const agg = aggregate(bucket);
      if (agg.notional < settings.minNotional) continue;
      const next = draftFrom(key, originTs, agg, settings.windowMs);
      open = open ? { ...next, id: open.id } : next;
    }
    close();
  }

  signals.sort((a, b) => b.lastTs - a.lastTs);
  return signals;
}

/**
 * Several wallets on the same market and side, each above a dollar floor,
 * inside one short window. Buys and sells are separate. One row per market.
 */
export function detectClusters(
  events: FlowEvent[],
  action: ClusterAction,
  settings: {
    windowMs: number;
    minWallets: number;
    minNotional: number;
    excluded: ReadonlySet<string>;
  },
): ClusterSignal[] {
  const groups = new Map<string, FlowEvent[]>();
  for (const event of events) {
    if (settings.excluded.has(event.wallet)) continue;
    const key = `${event.symbol}|${event.side}`;
    const list = groups.get(key);
    if (list) list.push(event);
    else groups.set(key, [event]);
  }

  const clusters: ClusterSignal[] = [];
  for (const [key, group] of groups) {
    group.sort((a, b) => a.ts - b.ts || a.id.localeCompare(b.id));
    let bucket: FlowEvent[] = [];
    let best: ClusterSignal | null = null;
    for (const event of group) {
      bucket.push(event);
      const minTs = event.ts - settings.windowMs;
      while (bucket.length && bucket[0].ts < minTs) bucket.shift();
      const byWallet = new Map<string, FlowEvent[]>();
      for (const item of bucket) {
        const list = byWallet.get(item.wallet);
        if (list) list.push(item);
        else byWallet.set(item.wallet, [item]);
      }
      const members: ClusterSignal["members"] = [];
      for (const [wallet, fills] of byWallet) {
        const agg = aggregate(fills);
        if (agg.notional < settings.minNotional) continue;
        members.push({
          wallet,
          username: null,
          contracts: agg.contracts,
          notional: agg.notional,
          avgPrice: agg.avgPrice,
          firstTs: agg.firstTs,
          lastTs: agg.lastTs,
        });
      }
      if (members.length < settings.minWallets) continue;
      members.sort((a, b) => b.notional - a.notional || a.wallet.localeCompare(b.wallet));
      const [symbol, side] = key.split("|");
      let contracts = 0;
      let notional = 0;
      let firstTs = members[0].firstTs;
      let lastTs = members[0].lastTs;
      for (const member of members) {
        contracts += member.contracts;
        notional += member.notional;
        if (member.firstTs < firstTs) firstTs = member.firstTs;
        if (member.lastTs > lastTs) lastTs = member.lastTs;
      }
      best = {
        id: `${action}|${symbol}|${side}`,
        symbol,
        side: side as Side,
        action,
        members,
        contracts,
        notional,
        windowMs: settings.windowMs,
        firstTs,
        lastTs,
      };
    }
    if (best) clusters.push(best);
  }

  clusters.sort((a, b) => b.lastTs - a.lastTs || b.notional - a.notional);
  return clusters;
}

export type MmVerdict = {
  score: number;
  reasons: string[];
  suppressed: boolean;
  downranked: boolean;
};

export function scoreMarketMaker(
  flows: FlowEvent[],
  lifetime: { maker: number; taker: number } | null,
  cutoff: number,
  suppressScore: number,
  blacklisted: boolean,
): MmVerdict {
  if (blacklisted) {
    return {
      score: 100,
      reasons: ["Manually blacklisted"],
      suppressed: true,
      downranked: false,
    };
  }

  const reasons: string[] = [];
  let score = 0;

  const makerLife = lifetime?.maker ?? 0;
  const takerLife = lifetime?.taker ?? 0;
  const lifeTotal = makerLife + takerLife;
  const lifeRatio = lifeTotal > 0 ? makerLife / lifeTotal : 0;
  const lifetimeMaker = lifeTotal >= 2_000 && lifeRatio >= cutoff;
  if (lifetimeMaker) {
    reasons.push(`Maker share ${Math.round(lifeRatio * 100)}% of lifetime volume`);
  }

  const bySymbol = new Map<string, { long: number; short: number }>();
  let longN = 0;
  let shortN = 0;
  let makerContracts = 0;
  let takerContracts = 0;
  let flips = 0;
  const lastSide = new Map<string, Side>();
  const ordered = flows.length > 1 ? [...flows].sort((a, b) => a.ts - b.ts) : flows;
  for (const flow of ordered) {
    const row = bySymbol.get(flow.symbol) ?? { long: 0, short: 0 };
    if (flow.side === "LONG") {
      row.long += flow.contracts;
      longN += flow.notional;
    } else {
      row.short += flow.contracts;
      shortN += flow.notional;
    }
    if (flow.role === "maker") makerContracts += flow.contracts;
    else takerContracts += flow.contracts;
    bySymbol.set(flow.symbol, row);
    const prevSide = lastSide.get(flow.symbol);
    if (prevSide && prevSide !== flow.side) flips += 1;
    lastSide.set(flow.symbol, flow.side);
  }

  let twoSidedSymbol = "";
  for (const [symbol, row] of bySymbol) {
    const hi = Math.max(row.long, row.short);
    const lo = Math.min(row.long, row.short);
    if (hi >= 15 && lo >= 15 && lo / hi >= 0.35) {
      twoSidedSymbol = symbol;
      break;
    }
  }
  const twoSided = twoSidedSymbol.length > 0;
  if (twoSided) reasons.push(`Two-sided in ${twoSidedSymbol}`);

  const gross = longN + shortN;
  const net = Math.abs(longN - shortN);
  const lowNet = gross >= 150 && net / gross < 0.22;
  if (lowNet) reasons.push("Low net directional exposure");

  const tapeTotal = makerContracts + takerContracts;
  const tapeRatio = tapeTotal > 0 ? makerContracts / tapeTotal : 0;
  const tapeMaker = flows.length >= 6 && tapeTotal >= 40 && tapeRatio >= cutoff;
  if (tapeMaker && !lifetimeMaker) {
    reasons.push(`Maker share ${Math.round(tapeRatio * 100)}% of recent prints`);
  }
  if (flips >= 4) reasons.push(`Flipped side ${flips} times`);

  if (twoSided) score += 70;
  if (lifetimeMaker && (lowNet || twoSided || lifeRatio >= 0.85)) score += 80;
  else if (lifetimeMaker || tapeMaker) score += 40;
  if (lowNet) score += 20;
  if (flips >= 4) score += 30;
  else if (flips >= 2 && twoSided) score += 15;

  score = Math.min(100, score);
  const suppressed = score >= suppressScore;
  const downranked = !suppressed && score >= 40;
  return { score, reasons, suppressed, downranked };
}

export function toSignal(
  draft: Draft,
  verdict: MmVerdict,
  username: string | null,
  holdingSize: number | null,
  holdingEntry: number | null,
): Signal {
  return {
    ...draft,
    mmScore: verdict.score,
    mmReasons: verdict.reasons,
    suppressed: verdict.suppressed,
    downranked: verdict.downranked,
    username,
    holdingSize,
    holdingEntry,
  };
}

export type PnlQuote = {
  entry: number;
  mark: number;
  usd: number;
  pct: number;
};

/** Cost of the open position. Longs pay the price; shorts pay one minus the price. */
function positionCost(size: number, entry: number): number {
  if (entry >= 0 && entry <= 1) {
    return Math.abs(size) * (size > 0 ? entry : 1 - entry);
  }
  return Math.abs(size) * Math.abs(entry);
}

/**
 * Pascal reports unrealized PnL as size × (mark − entry).
 * When the live mark still matches the account snapshot, the account figure is used.
 */
export function quotePnl(
  position: { size: number; entry: number; mark: number | null; upnl: number | null } | null,
  liveMark: number | null,
): PnlQuote | null {
  if (!position || !Number.isFinite(position.size) || position.size === 0) return null;
  if (!Number.isFinite(position.entry)) return null;
  const snap = position.mark != null && Number.isFinite(position.mark) ? position.mark : null;
  const mark = liveMark != null && Number.isFinite(liveMark) ? liveMark : snap;
  if (mark == null) {
    if (position.upnl == null || !Number.isFinite(position.upnl)) return null;
    const cost = positionCost(position.size, position.entry);
    return {
      entry: position.entry,
      mark: position.entry,
      usd: position.upnl,
      pct: cost > 1e-9 ? position.upnl / cost : 0,
    };
  }
  const sameSnap = snap != null && Math.abs(mark - snap) <= 1e-6;
  const usd =
    sameSnap && position.upnl != null && Number.isFinite(position.upnl)
      ? position.upnl
      : position.size * (mark - position.entry);
  const cost = positionCost(position.size, position.entry);
  return { entry: position.entry, mark, usd, pct: cost > 1e-9 ? usd / cost : 0 };
}

export function flowsForWallet(flows: FlowEvent[], wallet: string): FlowEvent[] {
  return flows.filter((flow) => flow.wallet === wallet);
}

export type PressureRow = {
  symbol: string;
  yes: number;
  no: number;
  notional: number;
};

export function buyPressure(
  flows: FlowEvent[],
  windowMs: number,
  now: number,
): PressureRow[] {
  const cutoff = now - windowMs;
  const map = new Map<string, PressureRow>();
  for (const flow of flows) {
    if (flow.ts < cutoff) continue;
    const row = map.get(flow.symbol) ?? {
      symbol: flow.symbol,
      yes: 0,
      no: 0,
      notional: 0,
    };
    if (flow.side === "LONG") row.yes += flow.contracts;
    else row.no += flow.contracts;
    row.notional += flow.notional;
    map.set(flow.symbol, row);
  }
  return [...map.values()].sort((a, b) => b.notional - a.notional).slice(0, 8);
}
