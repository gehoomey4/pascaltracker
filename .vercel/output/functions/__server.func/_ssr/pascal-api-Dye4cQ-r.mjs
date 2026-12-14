import { t as createServerFn } from "./ssr.mjs";
import { t as createServerRpc } from "./createServerRpc-A6pJPYTF.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/pascal-api-Dye4cQ-r.js
var PASCAL = "https://data.pascal.trade";
var cache = null;
function n(value) {
	const parsed = Number(value ?? 0);
	return Number.isFinite(parsed) ? parsed : 0;
}
function rankOf(volume, trades, oi) {
	return volume * 1e3 + trades * 10 + Math.min(oi, 5e4);
}
async function loadMarkets() {
	const res = await fetch(`${PASCAL}/api/v1/markets`, { signal: AbortSignal.timeout(25e3) });
	if (!res.ok) throw new Error(`markets ${res.status}`);
	const body = await res.json();
	const slim = [];
	for (const market of body.data ?? []) {
		const stats = market.stats?.last_24h;
		const volume = n(stats?.taker_buy_volume_notional) + n(stats?.taker_sell_volume_notional);
		const trades = n(stats?.taker_buy_trade_count) + n(stats?.taker_sell_trade_count);
		const lifetime = n(market.stats?.all_time?.taker_buy_trade_count) + n(market.stats?.all_time?.taker_sell_trade_count);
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
			rank: rankOf(volume, trades, oi) + lifetime
		});
	}
	slim.sort((a, b) => b.rank - a.rank || b.volume24h - a.volume24h);
	return slim.slice(0, 400).map(({ rank: _rank, ...market }) => market);
}
async function batchTrades(symbols, limit) {
	const out = [];
	const chunks = [];
	for (let i = 0; i < symbols.length; i += 12) chunks.push(symbols.slice(i, i + 12));
	for (let i = 0; i < chunks.length; i += 3) {
		const group = chunks.slice(i, i + 3);
		const pages = await Promise.all(group.map((chunk) => fetchBatch(chunk, limit)));
		for (const trades of pages) out.push(...trades);
	}
	return out;
}
async function fetchBatch(symbols, limit) {
	const url = new URL(`${PASCAL}/api/v1/trades/batch`);
	url.searchParams.set("symbols", symbols.join(","));
	url.searchParams.set("limit", String(limit));
	for (let attempt = 0; attempt < 3; attempt += 1) {
		const res = await fetch(url, { signal: AbortSignal.timeout(12e3) });
		if (res.status === 429) {
			await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
			continue;
		}
		if (!res.ok) return [];
		return ((await res.json()).data?.items ?? []).flatMap((item) => item.trades ?? []);
	}
	return [];
}
async function pageTrades(symbol, windowMs) {
	const out = [];
	let cursor;
	const cutoff = Date.now() - windowMs;
	for (let page = 0; page < 12; page += 1) {
		const url = new URL(`${PASCAL}/api/v1/trades`);
		url.searchParams.set("symbols", symbol);
		url.searchParams.set("limit", "100");
		if (cursor) url.searchParams.set("before_cursor", cursor);
		const res = await fetch(url, { signal: AbortSignal.timeout(12e3) });
		if (res.status === 429 || !res.ok) break;
		const body = await res.json();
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
var getDeskSeed_createServerFn_handler = createServerRpc({
	id: "72e5b09690d6760ed5740474405308636ea3b5f5608c4681701ae749662c42ca",
	name: "getDeskSeed",
	filename: "src/lib/pascal/pascal-api.ts"
}, (opts) => getDeskSeed.__executeServer(opts));
var getDeskSeed = createServerFn({ method: "GET" }).validator((input) => {
	const windowMs = Number(input?.windowMs);
	if (!Number.isFinite(windowMs) || windowMs < 6e4 || windowMs > 2592e5) throw new Error("Invalid window");
	return { windowMs };
}).handler(getDeskSeed_createServerFn_handler, async ({ data }) => {
	if (cache && Date.now() - cache.at < 45e3 && cache.windowMs >= data.windowMs && cache) return {
		markets: cache.markets,
		trades: cache.trades,
		cached: true
	};
	const markets = await loadMarkets();
	const collected = await batchTrades(markets.map((market) => market.symbol), 50);
	const cutoff = Date.now() - data.windowMs;
	const oldest = /* @__PURE__ */ new Map();
	for (const trade of collected) {
		const ts = Number(trade.trade_ts_ms);
		const row = oldest.get(trade.symbol) ?? {
			ts: Number.POSITIVE_INFINITY,
			count: 0
		};
		row.count += 1;
		if (Number.isFinite(ts)) row.ts = Math.min(row.ts, ts);
		oldest.set(trade.symbol, row);
	}
	const deep = [...oldest.entries()].filter(([, row]) => row.count >= 50 && row.ts >= cutoff).map(([symbol]) => symbol);
	for (let i = 0; i < deep.length; i += 4) {
		const chunk = await Promise.all(deep.slice(i, i + 4).map((symbol) => pageTrades(symbol, data.windowMs).catch(() => [])));
		collected.push(...chunk.flat());
	}
	const seen = /* @__PURE__ */ new Set();
	const trades = [];
	const ranked = collected.filter((trade) => {
		const ts = Number(trade.trade_ts_ms);
		return trade?.trade_id && Number.isFinite(ts) && ts >= cutoff;
	}).sort((a, b) => Number(b.trade_ts_ms) - Number(a.trade_ts_ms));
	for (const trade of ranked) {
		if (seen.has(trade.trade_id)) continue;
		seen.add(trade.trade_id);
		trades.push(trade);
		if (trades.length >= 8e3) break;
	}
	cache = {
		at: Date.now(),
		markets,
		trades,
		windowMs: data.windowMs
	};
	return {
		markets,
		trades,
		cached: false
	};
});
//#endregion
export { getDeskSeed_createServerFn_handler };
