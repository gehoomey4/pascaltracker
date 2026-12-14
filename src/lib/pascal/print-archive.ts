const PASCAL = "https://data.pascal.trade";

export type PrintRow = {
  id: string;
  symbol: string;
  event: string;
  outcome: string;
  takerSide: "BID" | "ASK";
  price: number;
  size: number;
  maker: string;
  taker: string;
  ts: number;
};

type MarketJob = {
  symbol: string;
  event: string;
  outcome: string;
};

type ArchiveStatus = {
  running: boolean;
  complete: boolean;
  marketsDone: number;
  marketsTotal: number;
  loaded: number;
  updatedAt: number;
  error: string | null;
};

const byId = new Map<string, PrintRow>();
let order: PrintRow[] = [];
let dirty = false;
let names = new Map<string, { event: string; outcome: string }>();
const failed = new Set<string>();

const status: ArchiveStatus = {
  running: false,
  complete: false,
  marketsDone: 0,
  marketsTotal: 0,
  loaded: 0,
  updatedAt: 0,
  error: null,
};

let job: Promise<void> | null = null;
let refreshing = false;
let lastRefresh = 0;

function remember(row: PrintRow) {
  const prev = byId.get(row.id);
  if (prev) return;
  byId.set(row.id, row);
  dirty = true;
  status.loaded = byId.size;
}

function sorted(): PrintRow[] {
  if (dirty) {
    order = [...byId.values()].sort((a, b) => b.ts - a.ts || b.id.localeCompare(a.id));
    dirty = false;
  }
  return order;
}

async function fetchJson(url: string): Promise<unknown> {
  let last = "fetch failed";
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (res.status === 429) {
      last = "rate limited";
      await new Promise((resolve) => setTimeout(resolve, 1_200 * (attempt + 1)));
      continue;
    }
    if (!res.ok) throw new Error(`trades ${res.status}`);
    return res.json();
  }
  throw new Error(last);
}

async function loadJobs(): Promise<MarketJob[]> {
  const body = (await fetchJson(`${PASCAL}/api/v1/markets`)) as {
    data?: Array<{
      symbol?: string;
      display_attributes?: { event_description?: string; market_description?: string };
      stats?: {
        all_time?: { taker_buy_trade_count?: string; taker_sell_trade_count?: string };
        last_24h?: { taker_buy_trade_count?: string; taker_sell_trade_count?: string };
      };
    }>;
  };
  const jobs: MarketJob[] = [];
  names = new Map();
  for (const market of body.data ?? []) {
    if (!market.symbol) continue;
    const event = market.display_attributes?.event_description || market.symbol;
    const outcome = market.display_attributes?.market_description || "";
    names.set(market.symbol, { event, outcome });
    const all = market.stats?.all_time;
    const day = market.stats?.last_24h;
    const count =
      Number(all?.taker_buy_trade_count ?? 0) +
      Number(all?.taker_sell_trade_count ?? 0) +
      Number(day?.taker_buy_trade_count ?? 0) +
      Number(day?.taker_sell_trade_count ?? 0);
    if (count > 0) jobs.push({ symbol: market.symbol, event, outcome });
  }
  return jobs;
}

function pushTrades(
  symbol: string,
  event: string,
  outcome: string,
  items: Array<Record<string, string | boolean | undefined>>,
) {
  for (const trade of items) {
    const id = String(trade.trade_id ?? "");
    if (!id) continue;
    const size = Number(trade.size);
    const price = Number(trade.price);
    const ts = Number(trade.trade_ts_ms);
    const label = names.get(String(trade.symbol || symbol)) ?? { event, outcome };
    remember({
      id,
      symbol: String(trade.symbol || symbol),
      event: label.event,
      outcome: label.outcome,
      takerSide: trade.taker_side === "ASK" ? "ASK" : "BID",
      price: Number.isFinite(price) ? price : 0,
      size: Number.isFinite(size) ? size : 0,
      maker: String(trade.maker ?? ""),
      taker: String(trade.taker ?? ""),
      ts: Number.isFinite(ts) ? ts : 0,
    });
  }
}

async function pageSymbol(job: MarketJob, full: boolean) {
  let cursor: string | undefined;
  const cap = full ? 400 : 1;
  for (let page = 0; page < cap; page += 1) {
    const url = new URL(`${PASCAL}/api/v1/trades`);
    url.searchParams.set("symbols", job.symbol);
    url.searchParams.set("limit", "100");
    if (cursor) url.searchParams.set("before_cursor", cursor);
    const body = (await fetchJson(url.toString())) as {
      data?: { items?: Array<Record<string, string>>; next_cursor?: string };
    };
    const items = body.data?.items ?? [];
    pushTrades(job.symbol, job.event, job.outcome, items);
    cursor = body.data?.next_cursor;
    if (!cursor || !items.length || !full) break;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

async function pool(jobs: MarketJob[], size: number, full: boolean, count: boolean) {
  let index = 0;
  async function next(): Promise<void> {
    const current = index;
    index += 1;
    if (current >= jobs.length) return;
    const job = jobs[current];
    try {
      await pageSymbol(job, full);
      failed.delete(job.symbol);
    } catch {
      failed.add(job.symbol);
    }
    if (count) status.marketsDone += 1;
    await next();
  }
  await Promise.all(Array.from({ length: Math.min(size, jobs.length) }, () => next()));
}

let knownJobs: MarketJob[] = [];

async function batchSweep(jobs: MarketJob[]): Promise<MarketJob[]> {
  const deep: MarketJob[] = [];
  for (let i = 0; i < jobs.length; i += 12) {
    const chunk = jobs.slice(i, i + 12);
    const url = new URL(`${PASCAL}/api/v1/trades/batch`);
    url.searchParams.set("symbols", chunk.map((entry) => entry.symbol).join(","));
    url.searchParams.set("limit", "50");
    try {
      const body = (await fetchJson(url.toString())) as {
        data?: { items?: { symbol?: string; trades?: Array<Record<string, string>> }[] };
      };
      const seen = new Set<string>();
      for (const item of body.data?.items ?? []) {
        const symbol = item.symbol || item.trades?.[0]?.symbol || "";
        const job = chunk.find((entry) => entry.symbol === symbol);
        if (!job) continue;
        const trades = item.trades ?? [];
        seen.add(symbol);
        pushTrades(job.symbol, job.event, job.outcome, trades);
        if (trades.length >= 50) deep.push(job);
        failed.delete(symbol);
      }
      for (const job of chunk) {
        if (!seen.has(job.symbol)) deep.push(job);
      }
    } catch {
      for (const job of chunk) {
        failed.add(job.symbol);
        deep.push(job);
      }
    }
    status.marketsDone = Math.min(jobs.length, i + chunk.length);
    status.loaded = byId.size;
    status.updatedAt = Date.now();
  }
  return deep;
}

async function backfill() {
  status.running = true;
  status.complete = false;
  status.error = null;
  try {
    const jobs = await loadJobs();
    knownJobs = jobs;
    status.marketsTotal = jobs.length;
    status.marketsDone = 0;
    const deep = await batchSweep(jobs);
    status.marketsDone = Math.max(0, jobs.length - deep.length);
    if (deep.length) await pool(deep, 3, true, true);
    status.complete = failed.size === 0;
    status.error = failed.size ? "A few markets still need another pass." : null;
    status.updatedAt = Date.now();
    lastRefresh = Date.now();
  } catch (error) {
    status.error = error instanceof Error ? error.message : "History read failed";
    job = null;
  } finally {
    status.running = false;
    status.loaded = byId.size;
  }
}

function ensureArchive() {
  if (typeof window === "undefined") return;
  if (!job) job = backfill();
}

async function refreshRecent(jobs: MarketJob[]) {
  if (refreshing) return;
  if (Date.now() - lastRefresh < 60_000 && failed.size === 0) return;
  refreshing = true;
  try {
    const retry = jobs.filter((job) => failed.has(job.symbol));
    if (retry.length) await pool(retry, 3, true, false);
    const symbols = jobs.map((job) => job.symbol);
    for (let i = 0; i < symbols.length; i += 12) {
      const chunk = symbols.slice(i, i + 12);
      const url = new URL(`${PASCAL}/api/v1/trades/batch`);
      url.searchParams.set("symbols", chunk.join(","));
      url.searchParams.set("limit", "50");
      const body = (await fetchJson(url.toString())) as {
        data?: { items?: { symbol?: string; trades?: Array<Record<string, string>> }[] };
      };
      for (const item of body.data?.items ?? []) {
        const symbol = item.symbol || item.trades?.[0]?.symbol || "";
        const label = names.get(symbol) ?? { event: symbol, outcome: "" };
        pushTrades(symbol, label.event, label.outcome, item.trades ?? []);
      }
    }
    status.complete = failed.size === 0;
    status.error = failed.size ? "A few markets still need another pass." : null;
    status.updatedAt = Date.now();
    status.loaded = byId.size;
    lastRefresh = Date.now();
  } catch (error) {
    status.error = error instanceof Error ? error.message : "Refresh failed";
  } finally {
    refreshing = false;
  }
}

export type PrintPage = {
  items: PrintRow[];
  total: number;
  hasMore: boolean;
  loaded: number;
  complete: boolean;
  running: boolean;
  marketsDone: number;
  marketsTotal: number;
  updatedAt: number;
  error: string | null;
};

export function loadPrintPage(input?: { query?: string; side?: string; offset?: number }): PrintPage {
  const query = String(input?.query ?? "").trim().slice(0, 80);
  const side = input?.side === "BID" || input?.side === "ASK" ? input.side : "all";
  const offset = Math.max(0, Math.min(100_000, Math.floor(Number(input?.offset) || 0)));
  ensureArchive();
  if (typeof window !== "undefined" && status.complete && knownJobs.length) void refreshRecent(knownJobs);
  const rows = sorted();
  const q = query.toLowerCase();
  const matched =
    !q && side === "all"
      ? rows
      : rows.filter((row) => {
          if (side !== "all" && row.takerSide !== side) return false;
          if (!q) return true;
          return (
            row.symbol.toLowerCase().includes(q) ||
            row.event.toLowerCase().includes(q) ||
            row.outcome.toLowerCase().includes(q) ||
            row.maker.toLowerCase().includes(q) ||
            row.taker.toLowerCase().includes(q)
          );
        });
  const items = matched.slice(offset, offset + 40);
  const hasMore = offset + items.length < matched.length || status.running || !status.complete;
  return {
    items,
    total: matched.length,
    hasMore,
    loaded: byId.size,
    complete: status.complete,
    running: status.running,
    marketsDone: status.marketsDone,
    marketsTotal: status.marketsTotal,
    updatedAt: status.updatedAt,
    error: status.error,
  };
}
