import { o as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, X as require_react, m as useRouterState, x as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { a as extractReductions, c as meetsThreshold, d as toSignal, i as extractFlows, n as detectClusters, o as flowsForWallet, r as detectSignals, s as isWallet, t as buyPressure, u as scoreMarketMaker } from "./engine-Cnw_zjXV.mjs";
import { i as Settings, l as CircleHelp, o as Radio, r as Sun, s as Moon, t as Waves } from "../_libs/lucide-react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { r as toggleTheme } from "./router-CAMTFk2s.mjs";
import { t as clsx } from "../_libs/clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
import { t as create } from "../_libs/zustand.mjs";
import { t as formatDistanceToNowStrict } from "../_libs/date-fns.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/shell-DMxYXgPy.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var contractsFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
var usdFmt = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	maximumFractionDigits: 0
});
var usdExactFmt = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	minimumFractionDigits: 2,
	maximumFractionDigits: 2
});
function formatContracts(value) {
	return contractsFmt.format(Math.round(value));
}
function formatUsd(value, exact = false) {
	if (!Number.isFinite(value)) return "—";
	if (exact || Math.abs(value) < 100) return usdExactFmt.format(value);
	return usdFmt.format(value);
}
function formatSignedUsd(value) {
	if (!Number.isFinite(value)) return "—";
	const body = usdExactFmt.format(Math.abs(value));
	if (value > 0) return `+${body}`;
	if (value < 0) return `-${body}`;
	return body;
}
function formatPct(value) {
	if (!Number.isFinite(value)) return "—";
	const body = `${Math.abs(value * 100).toFixed(1)}%`;
	if (value > 0) return `+${body}`;
	if (value < 0) return `-${body}`;
	return body;
}
function formatPrice(value) {
	if (!Number.isFinite(value)) return "—";
	return value.toFixed(3);
}
function formatAge(ts, now = Date.now()) {
	if (!ts) return "—";
	if (Math.max(0, now - ts) < 6e4) return "just now";
	return formatDistanceToNowStrict(ts, { addSuffix: true });
}
function shortWallet(wallet) {
	if (wallet.length <= 12) return wallet;
	return `${wallet.slice(0, 4)}…${wallet.slice(-4)}`;
}
function sideLabel(side) {
	return side === "LONG" ? "YES" : "NO";
}
function windowLabel(id) {
	switch (id) {
		case "5m": return "5 min";
		case "15m": return "15 min";
		case "1h": return "1 hour";
		case "4h": return "4 hours";
		case "12h": return "12 hours";
		case "1d": return "1 day";
		case "2d": return "2 days";
	}
}
function marketTitle(market, symbol) {
	if (!market) return {
		event: symbol,
		outcome: ""
	};
	return {
		event: market.event,
		outcome: market.outcome
	};
}
function pascalMarketUrl(symbol) {
	const dot = symbol.lastIndexOf(".");
	const eventId = dot > 0 ? symbol.slice(0, dot) : symbol;
	return `https://app.pascal.trade/trade/${encodeURIComponent(eventId)}?marketSymbol=${encodeURIComponent(symbol)}`;
}
function solscanUrl(wallet) {
	return `https://solscan.io/account/${wallet}`;
}
function formatHolding(size) {
	if (size == null) return "…";
	if (size === 0) return "Flat";
	const side = size > 0 ? "YES" : "NO";
	return `${formatContracts(Math.abs(size))} ${side}`;
}
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var getDeskSeed = createServerFn({ method: "GET" }).validator((input) => {
	const windowMs = Number(input?.windowMs);
	if (!Number.isFinite(windowMs) || windowMs < 6e4 || windowMs > 2592e5) throw new Error("Invalid window");
	return { windowMs };
}).handler(createSsrRpc("72e5b09690d6760ed5740474405308636ea3b5f5608c4681701ae749662c42ca"));
var WINDOWS = [
	{
		id: "5m",
		ms: 3e5,
		label: "5 minutes"
	},
	{
		id: "15m",
		ms: 9e5,
		label: "15 minutes"
	},
	{
		id: "1h",
		ms: 36e5,
		label: "1 hour"
	},
	{
		id: "4h",
		ms: 144e5,
		label: "4 hours"
	},
	{
		id: "12h",
		ms: 432e5,
		label: "12 hours"
	},
	{
		id: "1d",
		ms: 864e5,
		label: "1 day"
	},
	{
		id: "2d",
		ms: 1728e5,
		label: "2 days"
	}
];
WINDOWS.filter((item) => item.id === "5m" || item.id === "15m" || item.id === "1h" || item.id === "4h");
var DEFAULT_SETTINGS = {
	windowId: "2d",
	windowMs: 1728e5,
	mode: "notional",
	minContracts: 500,
	minNotional: 500,
	makerRatioCutoff: .75,
	mmSuppressScore: 70,
	hideMakers: true,
	blacklist: [],
	telegramEnabled: false,
	telegramToken: "",
	telegramChatId: "",
	clusterWindowId: "2d",
	clusterWindowMs: 1728e5,
	clusterMinWallets: 2,
	clusterMinNotional: 500
};
var KEY = "sounding.settings.v2";
var LEGACY_KEY = "sounding.settings.v1";
function windowMsFor(id) {
	return WINDOWS.find((item) => item.id === id)?.ms ?? DEFAULT_SETTINGS.windowMs;
}
function loadSettings() {
	if (typeof window === "undefined") return DEFAULT_SETTINGS;
	try {
		const stored = readRaw(KEY);
		const legacy = stored ? null : readRaw(LEGACY_KEY);
		const parsed = stored ?? {};
		const carry = stored ?? legacy ?? {};
		const windowId = stored && WINDOWS.some((item) => item.id === parsed.windowId) ? parsed.windowId : DEFAULT_SETTINGS.windowId;
		const minNotional = stored ? clampNum(parsed.minNotional, 50, 5e6, DEFAULT_SETTINGS.minNotional) : DEFAULT_SETTINGS.minNotional;
		const makerRatioCutoff = clampNum(carry.makerRatioCutoff, .5, .95, DEFAULT_SETTINGS.makerRatioCutoff);
		const mmSuppressScore = clampNum(carry.mmSuppressScore, 40, 100, DEFAULT_SETTINGS.mmSuppressScore);
		const blacklist = Array.isArray(carry.blacklist) ? carry.blacklist.filter((item) => typeof item === "string" && isWallet(item)) : [];
		const clusterMinWallets = stored ? Math.round(clampNum(parsed.clusterMinWallets, 2, 6, DEFAULT_SETTINGS.clusterMinWallets)) : DEFAULT_SETTINGS.clusterMinWallets;
		return {
			windowId,
			windowMs: windowMsFor(windowId),
			mode: "notional",
			minContracts: DEFAULT_SETTINGS.minContracts,
			minNotional,
			makerRatioCutoff,
			mmSuppressScore,
			hideMakers: carry.hideMakers !== false,
			blacklist,
			telegramEnabled: carry.telegramEnabled === true,
			telegramToken: typeof carry.telegramToken === "string" ? carry.telegramToken.slice(0, 120) : "",
			telegramChatId: typeof carry.telegramChatId === "string" ? carry.telegramChatId.slice(0, 64) : "",
			clusterWindowId: windowId,
			clusterWindowMs: windowMsFor(windowId),
			clusterMinWallets,
			clusterMinNotional: minNotional
		};
	} catch {
		return DEFAULT_SETTINGS;
	}
}
function saveSettings(settings) {
	if (typeof window === "undefined") return;
	localStorage.setItem(KEY, JSON.stringify(settings));
}
function readRaw(key) {
	const raw = localStorage.getItem(key);
	if (!raw) return null;
	const parsed = JSON.parse(raw);
	return parsed && typeof parsed === "object" ? parsed : null;
}
function clampNum(value, min, max, fallback) {
	const n = typeof value === "number" ? value : Number(value);
	if (!Number.isFinite(n)) return fallback;
	return Math.min(max, Math.max(min, n));
}
var SYMBOL_RE = /^[A-Za-z0-9._:-]{1,96}$/;
function finite(value, min, max) {
	if (!Number.isFinite(value) || value < min || value > max) throw new Error("Invalid number");
	return value;
}
function cleanSignal(input) {
	if (!input || typeof input.id !== "string" || input.id.length > 220) throw new Error("Invalid id");
	if (!isWallet(input.wallet)) throw new Error("Invalid wallet");
	if (!SYMBOL_RE.test(input.symbol)) throw new Error("Invalid symbol");
	if (input.side !== "LONG" && input.side !== "SHORT") throw new Error("Invalid side");
	const now = Date.now();
	const lastTs = finite(input.lastTs, now - 6912e5, now + 3e5);
	const firstTs = finite(input.firstTs, lastTs - 6912e5, lastTs);
	return {
		id: input.id,
		wallet: input.wallet,
		symbol: input.symbol,
		side: input.side,
		contracts: finite(input.contracts, 0, 0xe8d4a51000),
		notional: finite(input.notional, 0, 0xe8d4a51000),
		avgPrice: finite(input.avgPrice, 0, 1),
		fillCount: Math.round(finite(input.fillCount, 1, 1e5)),
		windowMs: finite(input.windowMs, 6e4, 2592e5),
		firstTs,
		lastTs,
		takerContracts: finite(input.takerContracts ?? 0, 0, 0xe8d4a51000),
		makerContracts: finite(input.makerContracts ?? 0, 0, 0xe8d4a51000),
		holdingSize: input.holdingSize == null || !Number.isFinite(input.holdingSize) ? null : finite(input.holdingSize, -0xe8d4a51000, 0xe8d4a51000),
		holdingEntry: input.holdingEntry == null || !Number.isFinite(input.holdingEntry) ? null : finite(input.holdingEntry, 0, 1),
		username: input.username ? String(input.username).slice(0, 40) : null,
		mmScore: finite(input.mmScore ?? 0, 0, 100),
		mmReasons: Array.isArray(input.mmReasons) ? input.mmReasons.map((reason) => String(reason).slice(0, 80)).slice(0, 6) : [],
		suppressed: input.suppressed === true
	};
}
var listSignals = createServerFn({ method: "GET" }).handler(createSsrRpc("34291b5a14a175adc98f5801c96cdad31c06de09d4aaefa503e0b615947346af"));
var upsertSignals = createServerFn({ method: "POST" }).validator((input) => {
	if (!input || !Array.isArray(input.signals) || input.signals.length > 40) throw new Error("Invalid batch");
	return { signals: input.signals.map(cleanSignal) };
}).handler(createSsrRpc("843f52d953d656dc678fa90709b49cfcec6588f23f174d0ff439ab9e06daf09f"));
var upsertProfile = createServerFn({ method: "POST" }).validator((input) => {
	if (!isWallet(input?.wallet)) throw new Error("Invalid wallet");
	return {
		wallet: input.wallet,
		username: input.username ? String(input.username).slice(0, 40) : null,
		collateral: input.collateral == null || !Number.isFinite(input.collateral) ? null : finite(input.collateral, -0xe8d4a51000, 0xe8d4a51000),
		makerNotional: finite(input.makerNotional ?? 0, 0, 0x5af3107a4000),
		takerNotional: finite(input.takerNotional ?? 0, 0, 0x5af3107a4000),
		makerRatio: finite(input.makerRatio ?? 0, 0, 1),
		positionCount: Math.round(finite(input.positionCount ?? 0, 0, 1e5)),
		mmScore: finite(input.mmScore ?? 0, 0, 100),
		mmReasons: Array.isArray(input.mmReasons) ? input.mmReasons.map((reason) => String(reason).slice(0, 80)).slice(0, 6) : []
	};
}).handler(createSsrRpc("2b240647a3af76160962e4485b23b79742febe2923d1b82a1c7e3a08cd7d6811"));
createServerFn({ method: "GET" }).validator((input) => {
	if (!isWallet(input?.wallet)) throw new Error("Invalid wallet");
	return { wallet: input.wallet };
}).handler(createSsrRpc("b066f691b12854a3e9fb62f7972e218087b99389ba113306fe5c5abb0f1261d1"));
var sendTelegram = createServerFn({ method: "POST" }).validator((input) => {
	const token = String(input?.token ?? "");
	const chatId = String(input?.chatId ?? "").trim();
	const text = String(input?.text ?? "");
	if (!/^\d{6,12}:[A-Za-z0-9_-]{20,}$/.test(token)) throw new Error("Invalid bot token");
	if (!/^-?\d{5,20}$/.test(chatId)) throw new Error("Invalid chat id");
	if (!text || text.length > 900) throw new Error("Invalid message");
	return {
		token,
		chatId,
		text
	};
}).handler(createSsrRpc("33ab6a25040e57aef3e3ae573ae739b3d90e6f0fbf1f6df0b5d8ec20e53b1865"));
var flows = [];
var exits = [];
var rawPrints = [];
var seenTrades = /* @__PURE__ */ new Set();
var seenOrder = [];
var accountAt = /* @__PURE__ */ new Map();
var ws = null;
var pingTimer = null;
var reconnectTimer = null;
var started = false;
var wsOpen = false;
var announcedSize = /* @__PURE__ */ new Map();
var announcedClusters = /* @__PURE__ */ new Map();
var upsertTimer = null;
var pendingUpserts = /* @__PURE__ */ new Map();
var accountQueue = [];
var pumping = false;
var reconnectDelay = 2500;
var watchdog = null;
var recomputeTimer = null;
function marketMap() {
	return new Map(useDesk.getState().markets.map((market) => [market.symbol, market]));
}
function walletFlows(wallet) {
	return flowsForWallet(flows, wallet).sort((a, b) => b.ts - a.ts);
}
function pressureNow() {
	const { settings } = useDesk.getState();
	return buyPressure(flows, settings.windowMs, Date.now());
}
var useDesk = create((set, get) => ({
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
		set({
			settings,
			phase: "scanning"
		});
		hydrateArchived();
		seed(Math.max(settings.windowMs, settings.clusterWindowMs));
		connect();
		startPoll();
		startMarkPoll();
		startWatchdog();
	},
	updateSettings: (patch) => {
		const prev = get().settings;
		const windowId = patch.windowId ?? prev.windowId;
		const minNotional = Math.min(5e6, Math.max(50, patch.minNotional ?? prev.minNotional));
		const next = {
			...prev,
			...patch,
			windowId,
			windowMs: windowMsFor(windowId),
			mode: "notional",
			minNotional,
			clusterWindowId: windowId,
			clusterWindowMs: windowMsFor(windowId),
			clusterMinWallets: Math.min(6, Math.max(2, Math.round(patch.clusterMinWallets ?? prev.clusterMinWallets))),
			clusterMinNotional: minNotional
		};
		saveSettings(next);
		set({ settings: next });
		recompute();
		const horizon = Math.max(next.windowMs, next.clusterWindowMs);
		if (horizon > get().seededWindowMs) seed(horizon);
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
			const items = (await res.json()).data?.items ?? [];
			ingestTrades(items);
			if (!items.length) toast.message("No recent prints for that symbol.");
			else toast.message(`Added ${items.length} prints from ${cleaned}.`);
		} catch {
			toast.error("Couldn't load that market.");
		}
	},
	refreshWallet: async (wallet) => {
		await pullAccount(wallet, true);
	}
}));
async function hydrateArchived() {
	try {
		const archived = await listSignals();
		if (!archived.length) return;
		const settings = useDesk.getState().settings;
		const cutoff = Date.now() - settings.windowMs;
		const fresh = archived.filter((signal) => signal.notional >= settings.minNotional && signal.lastTs >= cutoff && !(settings.hideMakers && signal.suppressed));
		if (!fresh.length) return;
		if (useDesk.getState().signals.length) return;
		useDesk.setState({ signals: fresh });
	} catch {}
}
async function seed(windowMs) {
	try {
		const result = await getDeskSeed({ data: { windowMs } });
		useDesk.setState((state) => ({
			markets: result.markets,
			marks: mergeMarks(state.marks, result.markets),
			seededWindowMs: Math.max(state.seededWindowMs, windowMs),
			banner: null
		}));
		ingestTrades(result.trades);
		if (wsOpen) useDesk.setState({ phase: "live" });
	} catch {
		useDesk.setState({
			banner: "Historical scan didn't finish. Live prints will still appear.",
			phase: wsOpen ? "live" : "offline"
		});
	}
}
var pollTimer = null;
var markTimer = null;
var marking = false;
function mergeMarks(current, markets) {
	const next = { ...current };
	for (const market of markets) if (market.mark != null && Number.isFinite(market.mark)) next[market.symbol] = market.mark;
	return next;
}
function applyMarks(incoming) {
	if (!incoming.size) return;
	useDesk.setState((state) => {
		const marks = { ...state.marks };
		let changed = false;
		for (const [symbol, mark] of incoming) if (marks[symbol] !== mark) {
			marks[symbol] = mark;
			changed = true;
		}
		if (!changed) return state;
		return {
			marks,
			markets: state.markets.map((market) => {
				const mark = incoming.get(market.symbol);
				if (mark == null || mark === market.mark) return market;
				return {
					...market,
					mark
				};
			})
		};
	});
}
function startMarkPoll() {
	if (markTimer != null || typeof window === "undefined") return;
	refreshMarks();
	markTimer = window.setInterval(() => {
		refreshMarks();
	}, 8e3);
}
async function refreshMarks() {
	if (marking) return;
	const symbols = [.../* @__PURE__ */ new Set([...useDesk.getState().signals.map((signal) => signal.symbol), ...(useDesk.getState().clusters ?? []).map((cluster) => cluster.symbol)])].slice(0, 40);
	if (!symbols.length) return;
	marking = true;
	try {
		const res = await fetch("https://data.pascal.trade/api/v1/markets/search", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				symbols,
				events: [],
				games: []
			})
		});
		if (!res.ok) return;
		const body = await res.json();
		const incoming = /* @__PURE__ */ new Map();
		for (const market of body.data ?? []) {
			if (!market.symbol) continue;
			const mark = Number(market.mark_price);
			if (Number.isFinite(mark)) incoming.set(market.symbol, mark);
		}
		applyMarks(incoming);
	} catch {} finally {
		marking = false;
	}
}
function startPoll() {
	if (pollTimer != null || typeof window === "undefined") return;
	pollTimer = window.setInterval(() => {
		pollTopMarkets();
	}, 2e4);
}
async function pollTopMarkets() {
	const markets = useDesk.getState().markets.filter((market) => market.volume24h > 0 || market.trades24h > 0).slice(0, 16);
	if (!markets.length) return;
	const url = new URL("https://data.pascal.trade/api/v1/trades/batch");
	url.searchParams.set("symbols", markets.map((market) => market.symbol).join(","));
	url.searchParams.set("limit", "15");
	try {
		const res = await fetch(url);
		if (!res.ok) return;
		ingestTrades(((await res.json()).data?.items ?? []).flatMap((item) => item.trades ?? []));
	} catch {}
}
function connect() {
	if (typeof window === "undefined") return;
	const previous = ws;
	ws = null;
	try {
		previous?.close();
	} catch {}
	const socket = new WebSocket("wss://data.pascal.trade/ws");
	ws = socket;
	socket.onopen = () => {
		if (ws !== socket) return;
		wsOpen = true;
		reconnectDelay = 2500;
		socket.send(JSON.stringify({
			type: "subscribe",
			channels: [{ channel: "all_trades" }]
		}));
		useDesk.setState({
			phase: "live",
			lastBeat: Date.now(),
			banner: null
		});
		if (pingTimer) window.clearInterval(pingTimer);
		pingTimer = window.setInterval(() => {
			if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "ping" }));
		}, 25e3);
	};
	socket.onmessage = (event) => {
		if (ws !== socket) return;
		let message;
		try {
			message = JSON.parse(String(event.data));
		} catch {
			return;
		}
		if (message.type === "pong" || message.type === "ping") {
			useDesk.setState({ lastBeat: Date.now() });
			return;
		}
		const trades = readSocketTrades(message);
		if (!trades) return;
		useDesk.setState({
			lastBeat: Date.now(),
			phase: "live"
		});
		ingestTrades(trades);
	};
	socket.onclose = () => {
		if (ws !== socket) return;
		wsOpen = false;
		if (pingTimer) window.clearInterval(pingTimer);
		useDesk.setState({ phase: "reconnecting" });
		if (reconnectTimer) window.clearTimeout(reconnectTimer);
		const wait = reconnectDelay;
		reconnectDelay = Math.min(3e4, Math.round(reconnectDelay * 1.6));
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
		if (beat && Date.now() - beat > 75e3) {
			useDesk.setState({ phase: "reconnecting" });
			connect();
		}
	}, 15e3);
}
function readSocketTrades(message) {
	if (message.channel !== "all_trades" && message.channel !== "trades") return null;
	if (Array.isArray(message.data)) return message.data;
	if (message.data && typeof message.data === "object" && message.data.trade_id) return [message.data];
	return [];
}
function rememberTrade(id) {
	if (seenTrades.has(id)) return false;
	seenTrades.add(id);
	seenOrder.push(id);
	if (seenOrder.length > 2e5) {
		const dropped = seenOrder.splice(0, seenOrder.length - 2e5);
		for (const old of dropped) seenTrades.delete(old);
	}
	return true;
}
function retentionCutoff() {
	const settings = useDesk.getState().settings;
	const horizon = Math.max(settings.windowMs, settings.clusterWindowMs);
	return Date.now() - horizon;
}
function dropOlder(list, cutoff) {
	const kept = list.filter((item) => item.ts >= cutoff);
	if (kept.length !== list.length) list.splice(0, list.length, ...kept);
}
function trimStreams() {
	const cutoff = retentionCutoff();
	dropOlder(flows, cutoff);
	dropOlder(exits, cutoff);
	dropOlder(rawPrints, cutoff);
}
function ingestTrades(trades) {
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
		revision: state.revision + 1
	}));
	scheduleRecompute();
}
function toTapePrint(trade) {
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
		ts: Number.isFinite(ts) ? ts : Date.now()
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
	const byWallet = /* @__PURE__ */ new Map();
	for (const flow of flows) {
		const list = byWallet.get(flow.wallet);
		if (list) list.push(flow);
		else byWallet.set(flow.wallet, [flow]);
	}
	const blacklist = new Set(state.settings.blacklist);
	const verdicts = /* @__PURE__ */ new Map();
	const verdictFor = (wallet) => {
		const cached = verdicts.get(wallet);
		if (cached) return cached;
		const profile = state.profiles[wallet];
		const verdict = scoreMarketMaker(byWallet.get(wallet) ?? [], profile ? {
			maker: profile.makerNotional,
			taker: profile.takerNotional
		} : null, state.settings.makerRatioCutoff, state.settings.mmSuppressScore, blacklist.has(wallet));
		verdicts.set(wallet, verdict);
		return verdict;
	};
	const previous = new Map(state.signals.map((signal) => [signal.id, signal]));
	const signals = drafts.map((draft) => {
		const profile = state.profiles[draft.wallet];
		const prior = previous.get(draft.id);
		const holding = holdingFor(profile, draft.symbol, prior);
		return toSignal(draft, verdictFor(draft.wallet), profile?.username ?? prior?.username ?? null, holding.size, holding.entry);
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
		excluded: clusterExcluded(state.settings, verdictFor)
	};
	const clusters = detectClusters(flows, "buy", clusterSettings).map((cluster) => ({
		...cluster,
		members: cluster.members.map((member) => ({
			...member,
			username: state.profiles[member.wallet]?.username ?? member.username
		}))
	})).sort((a, b) => b.lastTs - a.lastTs || b.notional - a.notional);
	const covered = /* @__PURE__ */ new Set();
	for (const cluster of clusters) for (const member of cluster.members) covered.add(`${member.wallet}|${cluster.symbol}|${cluster.side}`);
	const tape = signals.filter((signal) => !covered.has(`${signal.wallet}|${signal.symbol}|${signal.side}`));
	useDesk.setState({
		signals,
		clusters,
		revision: state.revision + 1
	});
	notifyFresh(tape);
	notifyClusters(clusters);
	queuePersist(signals);
	scheduleAccounts(signals);
	for (const cluster of clusters) scheduleAccounts(cluster.members.map((member) => ({
		wallet: member.wallet,
		suppressed: false
	})));
}
function clusterExcluded(settings, verdictFor) {
	const excluded = new Set(settings.blacklist);
	const cutoff = Date.now() - settings.windowMs;
	const recent = /* @__PURE__ */ new Map();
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
function holdingFor(profile, symbol, prior) {
	if (profile) {
		const position = profile.positions.find((item) => item.symbol === symbol);
		if (position) return {
			size: position.size,
			entry: position.entry
		};
		return {
			size: 0,
			entry: null
		};
	}
	return {
		size: prior?.holdingSize ?? null,
		entry: prior?.holdingEntry ?? null
	};
}
function notifyClusters(clusters) {
	const liveIds = new Set(clusters.map((cluster) => cluster.id));
	if (announcedClusters.size > 200) {
		for (const id of announcedClusters.keys()) if (!liveIds.has(id)) announcedClusters.delete(id);
	}
	const fresh = clusters.filter((cluster) => {
		if (Date.now() - cluster.lastTs > 12e4) return false;
		return cluster.members.length > (announcedClusters.get(cluster.id) ?? 0);
	});
	for (const cluster of fresh.slice(0, 2)) {
		announcedClusters.set(cluster.id, cluster.members.length);
		const name = marketTitle(marketMap().get(cluster.symbol), cluster.symbol);
		const bought = cluster.side === "LONG" ? name.outcome || name.event : `NO on ${name.outcome || name.event}`;
		const settings = useDesk.getState().settings;
		toast.message(`In the last ${windowLabel(settings.windowId)}, ${cluster.members.length} wallets bought ${bought}`, { description: `Each above ${formatUsd(settings.minNotional)}` });
	}
}
function notifyFresh(signals) {
	const liveIds = new Set(signals.map((signal) => signal.id));
	if (announcedSize.size > 800) {
		for (const id of announcedSize.keys()) if (!liveIds.has(id)) announcedSize.delete(id);
	}
	const fresh = signals.filter((signal) => {
		if (signal.suppressed) return false;
		if (Date.now() - signal.lastTs > 12e4) return false;
		const seen = announcedSize.get(signal.id) ?? 0;
		return seen === 0 || signal.contracts >= seen + Math.max(40, seen * .25);
	});
	for (const signal of fresh.slice(0, 3)) {
		announcedSize.set(signal.id, signal.contracts);
		const name = marketTitle(marketMap().get(signal.symbol), signal.symbol);
		const bought = signal.side === "LONG" ? name.outcome || name.event : `NO on ${name.outcome || name.event}`;
		const settings = useDesk.getState().settings;
		toast.message(`Wallet ${shortWallet(signal.wallet)} bought ${formatUsd(signal.notional)}`, { description: `${bought} in the last ${windowLabel(settings.windowId)}` });
		maybeTelegram(signal, name.event, name.outcome);
	}
}
async function maybeTelegram(signal, event, outcome) {
	const settings = useDesk.getState().settings;
	if (!settings.telegramEnabled || !settings.telegramToken || !settings.telegramChatId) return;
	const bought = signal.side === "LONG" ? event : `NO on ${outcome || event}`;
	const text = [`Wallet ${shortWallet(signal.wallet)} bought ${formatUsd(signal.notional)} of ${bought} in the last ${windowLabel(settings.windowId)}.`, signal.holdingSize == null ? "" : `Holding ${formatHolding(signal.holdingSize)}`].filter(Boolean).join("\n");
	try {
		if (!(await sendTelegram({ data: {
			token: settings.telegramToken,
			chatId: settings.telegramChatId,
			text
		} })).ok) toast.error("Telegram didn't accept that alert.");
	} catch {
		toast.error("Telegram alert failed.");
	}
}
function queuePersist(signals) {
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
		upsertSignals({ data: { signals: batch } }).catch(() => {});
	}, 1500);
}
function scheduleAccounts(signals) {
	let considered = 0;
	for (const signal of signals) {
		if (signal.suppressed) continue;
		considered += 1;
		if (considered > 20) break;
		const at = accountAt.get(signal.wallet) ?? 0;
		if (Date.now() - at < 6e4) continue;
		if (accountQueue.includes(signal.wallet)) continue;
		accountQueue.push(signal.wallet);
	}
	pumpAccounts();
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
async function pullAccount(wallet, force) {
	const at = accountAt.get(wallet) ?? 0;
	if (!force && Date.now() - at < 45e3) return;
	accountAt.set(wallet, Date.now());
	try {
		const res = await fetch(`https://data.pascal.trade/api/v1/accounts/${wallet}`);
		if (!res.ok) {
			await fillFromHolders(wallet);
			return;
		}
		const data = (await res.json()).data;
		if (!data) return;
		const positions = (data.positions ?? []).map((position) => ({
			symbol: position.symbol,
			size: Number(position.size),
			entry: Number(position.average_entry_price ?? 0),
			mark: position.mark_price != null ? Number(position.mark_price) : null,
			upnl: position.unrealized_pnl_usd != null ? Number(position.unrealized_pnl_usd) : null
		}));
		const makerNotional = Number(data.lifetime_stats?.maker?.volume_notional_usd ?? 0);
		const takerNotional = Number(data.lifetime_stats?.taker?.volume_notional_usd ?? 0);
		const total = makerNotional + takerNotional;
		const profile = {
			wallet,
			username: data.username ?? null,
			collateral: data.collateral_usd != null ? Number(data.collateral_usd) : null,
			makerNotional,
			takerNotional,
			makerRatio: total > 0 ? makerNotional / total : 0,
			positions,
			mmScore: 0,
			mmReasons: [],
			updatedAt: Date.now()
		};
		const verdict = scoreMarketMaker(flowsForWallet(flows, wallet), {
			maker: makerNotional,
			taker: takerNotional
		}, useDesk.getState().settings.makerRatioCutoff, useDesk.getState().settings.mmSuppressScore, useDesk.getState().settings.blacklist.includes(wallet));
		profile.mmScore = verdict.score;
		profile.mmReasons = verdict.reasons;
		useDesk.setState((state) => ({ profiles: {
			...state.profiles,
			[wallet]: profile
		} }));
		scheduleRecompute();
		upsertProfile({ data: {
			wallet,
			username: profile.username,
			collateral: profile.collateral,
			makerNotional,
			takerNotional,
			makerRatio: profile.makerRatio,
			positionCount: positions.length,
			mmScore: profile.mmScore,
			mmReasons: profile.mmReasons
		} }).catch(() => void 0);
	} catch {
		await fillFromHolders(wallet);
	}
}
async function fillFromHolders(wallet) {
	const symbols = [...new Set(useDesk.getState().signals.filter((signal) => signal.wallet === wallet).slice(0, 4).map((signal) => signal.symbol))];
	if (!symbols.length) return;
	try {
		const url = new URL("https://data.pascal.trade/api/v1/top-holders");
		url.searchParams.set("symbols", symbols.join(","));
		url.searchParams.set("limit", "50");
		const res = await fetch(url);
		if (!res.ok) return;
		const holders = (await res.json()).data?.holders ?? {};
		const positions = [];
		for (const symbol of symbols) {
			const book = holders[symbol];
			const match = [...book?.longs ?? [], ...book?.shorts ?? []].find((row) => row.owner === wallet && row.position);
			if (!match?.position) continue;
			positions.push({
				symbol: match.position.symbol || symbol,
				size: Number(match.position.size ?? 0),
				entry: Number(match.position.average_entry_price ?? 0),
				mark: match.position.mark_price != null ? Number(match.position.mark_price) : null,
				upnl: match.position.unrealized_pnl_usd != null ? Number(match.position.unrealized_pnl_usd) : null
			});
		}
		if (!positions.length) return;
		const profile = useDesk.getState().profiles[wallet] ?? {
			wallet,
			username: null,
			collateral: null,
			makerNotional: 0,
			takerNotional: 0,
			makerRatio: 0,
			positions: [],
			mmScore: 0,
			mmReasons: [],
			updatedAt: Date.now()
		};
		const bySymbol = new Map(profile.positions.map((position) => [position.symbol, position]));
		for (const position of positions) bySymbol.set(position.symbol, position);
		useDesk.setState((state) => ({ profiles: {
			...state.profiles,
			[wallet]: {
				...profile,
				positions: [...bySymbol.values()],
				updatedAt: Date.now()
			}
		} }));
		scheduleRecompute();
	} catch {}
}
function recentPrints(limit = 80) {
	const start = Math.max(0, rawPrints.length - Math.max(limit * 4, limit));
	return rawPrints.slice(start).sort((a, b) => b.ts - a.ts || b.id.localeCompare(a.id)).slice(0, limit);
}
var NAV = [
	{
		to: "/",
		label: "Tape",
		icon: Waves
	},
	{
		to: "/about",
		label: "About",
		icon: CircleHelp
	},
	{
		to: "/settings",
		label: "Settings",
		icon: Settings
	}
];
function phaseCopy(phase) {
	switch (phase) {
		case "live": return "Live";
		case "scanning": return "Scanning";
		case "reconnecting": return "Reconnecting";
		case "offline": return "Offline";
		default: return "Starting";
	}
}
function Mark() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 32 32",
		className: "size-8 shrink-0",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
			width: "32",
			height: "32",
			rx: "8",
			fill: "var(--color-surface)"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M6.5 22 12 9.5l3.8 7.4L20.2 8 25.5 22",
			fill: "none",
			stroke: "var(--color-accent)",
			strokeWidth: "2.3",
			strokeLinejoin: "round",
			strokeLinecap: "round"
		})]
	});
}
function Shell({ children }) {
	const boot = useDesk((state) => state.boot);
	const phase = useDesk((state) => state.phase);
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	(0, import_react.useEffect)(() => {
		boot();
	}, [boot]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-dvh bg-bg text-fg",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "border-b border-line bg-surface",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: "/team-banner.jpg",
					alt: "The Pascal team",
					width: 1600,
					height: 535,
					className: "h-32 w-full object-cover object-center sm:h-40 md:h-52"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "sticky top-0 z-30 border-b border-line bg-bg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex h-14 max-w-6xl items-center gap-3 px-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/",
							className: "flex min-w-0 items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block text-sm font-semibold leading-none tracking-tight",
									children: "Pascal"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mt-1 block font-mono text-xs leading-none text-subtle",
									children: "Sounding"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
							className: "ml-4 hidden items-center gap-1 md:flex",
							children: NAV.map((item) => {
								const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: item.to,
									className: cn("inline-flex h-14 items-center border-b-2 px-3 text-sm", active ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg"),
									children: item.label
								}, item.to);
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ml-auto flex items-center gap-2 sm:gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: toggleTheme,
								className: "grid size-11 place-items-center rounded-sm text-muted hover:bg-surface hover:text-fg",
								"aria-label": "Toggle light and dark mode",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
									size: 16,
									strokeWidth: 1.75,
									className: "theme-sun"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
									size: 16,
									strokeWidth: 1.75,
									className: "theme-moon"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 rounded-sm bg-surface px-2.5 py-1.5 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, {
									size: 14,
									className: phase === "live" ? "text-bid" : phase === "reconnecting" ? "text-warn" : "text-subtle",
									strokeWidth: 1.75
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: phaseCopy(phase) })]
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "mx-auto max-w-6xl px-4 py-5 pb-24 md:pb-10",
				children
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				className: "safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg md:hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-3",
					children: NAV.map((item) => {
						const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
						const Icon = item.icon;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: item.to,
							className: cn("flex h-14 flex-col items-center justify-center gap-1 text-xs", active ? "text-accent" : "text-subtle"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
								size: 16,
								strokeWidth: 1.75
							}), item.label]
						}, item.to);
					})
				})
			})
		]
	});
}
//#endregion
export { windowLabel as S, shortWallet as _, formatAge as a, useDesk as b, formatPct as c, formatUsd as d, marketTitle as f, sendTelegram as g, recentPrints as h, createSsrRpc as i, formatPrice as l, pressureNow as m, WINDOWS as n, formatContracts as o, pascalMarketUrl as p, cn as r, formatHolding as s, Shell as t, formatSignedUsd as u, sideLabel as v, walletFlows as x, solscanUrl as y };
