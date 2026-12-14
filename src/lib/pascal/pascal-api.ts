import { createServerFn } from "@tanstack/react-start";
import type { MarketSlim, PublicTrade } from "./types";

const PASCAL = "https://data.pascal.trade";

type RawMarket = {
  symbol: string;
  mark_price?: string;
  open_interest?: string;
  display_attributes?: {
    event_description?: string;
    market_description?: string;
    tags?: string[];
    topic?: { id?: string; description?: string };
  };
  stats?: {
    last_24h?: {
      taker_buy_volume_notional?: string;
      taker_sell_volume_notional?: string;
      taker_buy_trade_count?: string;
      taker_sell_trade_count?: string;
    };
    all_time?: {
      taker_buy_trade_count?: string;
      taker_sell_trade_count?: string;
    };
  };
};

type Cache = {
  at: number;
  markets: MarketSlim[];
  trades: PublicTrade[];
  windowMs: number;
};

let cache: Cache | null = null;

function n(value: string | undefined): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function rankOf(volume: number, trades: number, oi: number): number {
  return volume * 1_000 + trades * 10 + Math.min(oi, 50_000);
}

type RankedMarket = MarketSlim & { rank: number };

async function loadMarkets(): Promise<MarketSlim[]> {
  const res = await fetch(`${PASCAL}/api/v1/markets`, { signal: AbortSignal.timeout(25_000) });
  if (!res.ok) throw new Error(`markets ${res.status}`);
  const body = (await res.json()) as { data?: RawMarket[] };
  const slim: RankedMarket[] = [];
  for (const market of body.data ?? []) {
    const stats = market.stats?.last_24h;
    const volume =
      n(stats?.taker_buy_volume_notional) + n(stats?.taker_sell_volume_notional);
    const trades = n(stats?.taker_buy_trade_count) + n(stats?.taker_sell_trade_count);
    const lifetime =
      n(market.stats?.all_time?.taker_buy_trade_count) +
      n(market.stats?.all_time?.taker_sell_trade_count);
    const oi = n(market.open_interest);
    if (volume <= 0 && trades <= 0 && lifetime <= 0 && oi < 50) continue;
    const display = market.display_attributes ?? {};
    slim.push({
      symbol: market.symbol,
      event: display.event_description || market.symbol,
      outcome: display.market_description || "",
      topic: display.topic?.description || "Other",
      topicId: display.topic?.id || "other",
      tags: Array.isArray(display.tags) ? display.tags.slice(0, 6) : [],
      mark: market.mark_price ? n(market.mark_price) : null,
      volume24h: volume,
      trades24h: trades,
      rank: rankOf(volume, trades, oi) + lifetime,
    });
  }
  slim.sort((a, b) => b.rank - a.rank || b.volume24h - a.volume24h);
  return slim.slice(0, 400).map(({ rank: _rank, ...market }) => market);
}

async function batchTrades(symbols: string[], limit: number): Promise<PublicTrade[]> {
  const out: PublicTrade[] = [];
  const chunks: string[][] = [];
  for (let i = 0; i < symbols.length; i += 12) chunks.push(symbols.slice(i, i + 12));
  for (let i = 0; i < chunks.length; i += 3) {
    const group = chunks.slice(i, i + 3);
    const pages = await Promise.all(group.map((chunk) => fetchBatch(chunk, limit)));
    for (const trades of pages) out.push(...trades);
  }
  return out;
}

async function fetchBatch(symbols: string[], limit: number): Promise<PublicTrade[]> {
  const url = new URL(`${PASCAL}/api/v1/trades/batch`);
  url.searchParams.set("symbols", symbols.join(","));
  url.searchParams.set("limit", String(limit));
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const res = await fetch(url, { signal: AbortSignal.timeout(12_000) });
    if (res.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
      continue;
    }
    if (!res.ok) return [];
    const body = (await res.json()) as { data?: { items?: { trades?: PublicTrade[] }[] } };
    return (body.data?.items ?? []).flatMap((item) => item.trades ?? []);
  }
  return [];
}

async function pageTrades(symbol: string, windowMs: number): Promise<PublicTrade[]> {
  const out: PublicTrade[] = [];
  let cursor: string | undefined;
  const cutoff = Date.now() - windowMs;
  for (let page = 0; page < 12; page += 1) {
    const url = new URL(`${PASCAL}/api/v1/trades`);
    url.searchParams.set("symbols", symbol);
    url.searchParams.set("limit", "100");
    if (cursor) url.searchParams.set("before_cursor", cursor);
    const res = await fetch(url, { signal: AbortSignal.timeout(12_000) });
    if (res.status === 429 || !res.ok) break;
    const body = (await res.json()) as {
      data?: { items?: PublicTrade[]; next_cursor?: string };
    };
    const items = body.data?.items ?? [];
    if (!items.length) break;
    out.push(...items);
    const minTs = items.reduce((min, trade) => {
      const ts = Number(trade.trade_ts_ms);
      return Number.isFinite(ts) ? Math.min(min, ts) : min;
    }, Number.POSITIVE_INFINITY);
    cursor = body.data?.next_cursor;
    if (!cursor || minTs < cutoff) break;
  }
  return out;
}

export const getDeskSeed = createServerFn({ method: "GET" })
  .validator((input: { windowMs: number }) => {
    const windowMs = Number(input?.windowMs);
    if (!Number.isFinite(windowMs) || windowMs < 60_000 || windowMs > 3 * 24 * 60 * 60 * 1000) {
      throw new Error("Invalid window");
    }
    return { windowMs };
  })
  .handler(async ({ data }) => {
    const fresh =
      cache &&
      Date.now() - cache.at < 45_000 &&
      cache.windowMs >= data.windowMs;
    if (fresh && cache) {
      return { markets: cache.markets, trades: cache.trades, cached: true };
    }

    const markets = await loadMarkets();
    const symbols = markets.slice(0, 80).map((market) => market.symbol);
    const collected = await batchTrades(symbols, 50);
    const cutoff = Date.now() - data.windowMs;
    const oldest = new Map<string, { ts: number; count: number }>();
    for (const trade of collected) {
      const ts = Number(trade.trade_ts_ms);
      const row = oldest.get(trade.symbol) ?? { ts: Number.POSITIVE_INFINITY, count: 0 };
      row.count += 1;
      if (Number.isFinite(ts)) row.ts = Math.min(row.ts, ts);
      oldest.set(trade.symbol, row);
    }
    const deep = [...oldest.entries()]
      .filter(([, row]) => row.count >= 50 && row.ts >= cutoff)
      .map(([symbol]) => symbol);
    for (let i = 0; i < deep.length; i += 4) {
      const chunk = await Promise.all(
        deep.slice(i, i + 4).map((symbol) => pageTrades(symbol, data.windowMs).catch(() => [] as PublicTrade[])),
      );
      collected.push(...chunk.flat());
    }
    const seen = new Set<string>();
    const trades: PublicTrade[] = [];
    const ranked = collected
      .filter((trade) => {
        const ts = Number(trade.trade_ts_ms);
        return trade?.trade_id && Number.isFinite(ts) && ts >= cutoff;
      })
      .sort((a, b) => Number(b.trade_ts_ms) - Number(a.trade_ts_ms));
    for (const trade of ranked) {
      if (seen.has(trade.trade_id)) continue;
      seen.add(trade.trade_id);
      trades.push(trade);
      if (trades.length >= 8_000) break;
    }
    cache = { at: Date.now(), markets, trades, windowMs: data.windowMs };
    return { markets, trades, cached: false };
  });
