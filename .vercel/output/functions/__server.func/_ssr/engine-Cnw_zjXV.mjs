//#region node_modules/.nitro/vite/services/ssr/assets/engine-Cnw_zjXV.js
var WALLET_RE = /^[1-9A-HJ-NP-Za-km-z]{32,48}$/;
function isWallet(value) {
	return WALLET_RE.test(value);
}
function num(value) {
	if (value == null || value === "") return NaN;
	const n = typeof value === "number" ? value : Number(value);
	return Number.isFinite(n) ? n : NaN;
}
function increase(prev, delta) {
	if (!(Math.abs(delta) > 0)) return null;
	if (prev == null || !Number.isFinite(prev)) return delta > 0 ? {
		side: "LONG",
		contracts: delta
	} : {
		side: "SHORT",
		contracts: -delta
	};
	const next = prev + delta;
	if (delta > 0 && prev >= 0) return {
		side: "LONG",
		contracts: delta
	};
	if (delta < 0 && prev <= 0) return {
		side: "SHORT",
		contracts: -delta
	};
	if (delta < 0 && prev > 0) {
		if (next >= 0) return null;
		return {
			side: "SHORT",
			contracts: -next
		};
	}
	if (delta > 0 && prev < 0) {
		if (next <= 0) return null;
		return {
			side: "LONG",
			contracts: next
		};
	}
	return null;
}
function decrease(prev, delta, reduceOnly) {
	if (!(Math.abs(delta) > 0)) return null;
	if (prev != null && Number.isFinite(prev)) {
		if (delta < 0 && prev > 0) {
			const closed = Math.min(prev, -delta);
			return closed > 0 ? {
				side: "LONG",
				contracts: closed
			} : null;
		}
		if (delta > 0 && prev < 0) {
			const closed = Math.min(-prev, delta);
			return closed > 0 ? {
				side: "SHORT",
				contracts: closed
			} : null;
		}
		return null;
	}
	if (!reduceOnly) return null;
	return delta < 0 ? {
		side: "LONG",
		contracts: -delta
	} : {
		side: "SHORT",
		contracts: delta
	};
}
function notionOf(side, contracts, price) {
	if (price >= 0 && price <= 1) return side === "LONG" ? contracts * price : contracts * (1 - price);
	return contracts * price;
}
function toFlow(trade, role, wallet, inc, price, ts) {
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
		ts
	};
}
/** Directional increases only. Closes, covers, and reduce-only fills are dropped. */
function extractFlows(trade) {
	const size = num(trade.size);
	const price = num(trade.price);
	const ts = num(trade.trade_ts_ms);
	if (!(size > 0) || !(price >= 0) || !(ts > 0)) return [];
	if (!trade.maker || !trade.taker || !trade.symbol) return [];
	const takerDelta = trade.taker_side === "BID" ? size : -size;
	const makerDelta = -takerDelta;
	const out = [];
	if (!trade.taker_reduce_only) {
		const inc = increase(trade.taker_position_size_prev != null ? num(trade.taker_position_size_prev) : null, takerDelta);
		if (inc) out.push(toFlow(trade, "taker", trade.taker, inc, price, ts));
	}
	if (!trade.maker_reduce_only) {
		const inc = increase(trade.maker_position_size_prev != null ? num(trade.maker_position_size_prev) : null, makerDelta);
		if (inc) out.push(toFlow(trade, "maker", trade.maker, inc, price, ts));
	}
	return out;
}
/** Position reductions only. Opens stay in extractFlows so whale signals do not change. */
function extractReductions(trade) {
	const size = num(trade.size);
	const price = num(trade.price);
	const ts = num(trade.trade_ts_ms);
	if (!(size > 0) || !(price >= 0) || !(ts > 0)) return [];
	if (!trade.maker || !trade.taker || !trade.symbol) return [];
	const takerDelta = trade.taker_side === "BID" ? size : -size;
	const makerDelta = -takerDelta;
	const out = [];
	const takerCut = decrease(trade.taker_position_size_prev != null ? num(trade.taker_position_size_prev) : null, takerDelta, trade.taker_reduce_only === true);
	if (takerCut) out.push(toFlow(trade, "taker", trade.taker, takerCut, price, ts));
	const makerCut = decrease(trade.maker_position_size_prev != null ? num(trade.maker_position_size_prev) : null, makerDelta, trade.maker_reduce_only === true);
	if (makerCut) out.push(toFlow(trade, "maker", trade.maker, makerCut, price, ts));
	return out;
}
function aggregate(bucket) {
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
		lastTs: bucket[bucket.length - 1]?.ts ?? 0
	};
}
function meetsThreshold(contracts, notional, settings) {
	if (settings.mode === "contracts") return contracts >= settings.minContracts;
	if (settings.mode === "notional") return notional >= settings.minNotional;
	return contracts >= settings.minContracts || notional >= settings.minNotional;
}
function draftFrom(key, originTs, agg, windowMs) {
	const [wallet, symbol, side] = key.split("|");
	return {
		id: `${key}|${originTs}`,
		wallet,
		symbol,
		side,
		contracts: agg.contracts,
		notional: agg.notional,
		avgPrice: agg.avgPrice,
		fillCount: agg.fillCount,
		windowMs,
		firstTs: agg.firstTs,
		lastTs: agg.lastTs,
		takerContracts: agg.takerContracts,
		makerContracts: agg.makerContracts
	};
}
/**
* Same wallet, market, and side inside the window collapse into one signal.
* The id stays on the cluster that started after a gap, so a sliding window
* does not mint a second signal. Size is the sum still inside the window.
*/
function detectSignals(flows, settings) {
	const groups = /* @__PURE__ */ new Map();
	for (const flow of flows) {
		const key = `${flow.wallet}|${flow.symbol}|${flow.side}`;
		const list = groups.get(key);
		if (list) list.push(flow);
		else groups.set(key, [flow]);
	}
	const signals = [];
	for (const [key, events] of groups) {
		events.sort((a, b) => a.ts - b.ts || a.id.localeCompare(b.id));
		let bucket = [];
		let originTs = 0;
		let open = null;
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
			open = open ? {
				...next,
				id: open.id
			} : next;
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
function detectClusters(events, action, settings) {
	const groups = /* @__PURE__ */ new Map();
	for (const event of events) {
		if (settings.excluded.has(event.wallet)) continue;
		const key = `${event.symbol}|${event.side}`;
		const list = groups.get(key);
		if (list) list.push(event);
		else groups.set(key, [event]);
	}
	const clusters = [];
	for (const [key, group] of groups) {
		group.sort((a, b) => a.ts - b.ts || a.id.localeCompare(b.id));
		let bucket = [];
		let best = null;
		for (const event of group) {
			bucket.push(event);
			const minTs = event.ts - settings.windowMs;
			while (bucket.length && bucket[0].ts < minTs) bucket.shift();
			const byWallet = /* @__PURE__ */ new Map();
			for (const item of bucket) {
				const list = byWallet.get(item.wallet);
				if (list) list.push(item);
				else byWallet.set(item.wallet, [item]);
			}
			const members = [];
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
					lastTs: agg.lastTs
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
				side,
				action,
				members,
				contracts,
				notional,
				windowMs: settings.windowMs,
				firstTs,
				lastTs
			};
		}
		if (best) clusters.push(best);
	}
	clusters.sort((a, b) => b.lastTs - a.lastTs || b.notional - a.notional);
	return clusters;
}
function scoreMarketMaker(flows, lifetime, cutoff, suppressScore, blacklisted) {
	if (blacklisted) return {
		score: 100,
		reasons: ["Manually blacklisted"],
		suppressed: true,
		downranked: false
	};
	const reasons = [];
	let score = 0;
	const makerLife = lifetime?.maker ?? 0;
	const lifeTotal = makerLife + (lifetime?.taker ?? 0);
	const lifeRatio = lifeTotal > 0 ? makerLife / lifeTotal : 0;
	const lifetimeMaker = lifeTotal >= 2e3 && lifeRatio >= cutoff;
	if (lifetimeMaker) reasons.push(`Maker share ${Math.round(lifeRatio * 100)}% of lifetime volume`);
	const bySymbol = /* @__PURE__ */ new Map();
	let longN = 0;
	let shortN = 0;
	let makerContracts = 0;
	let takerContracts = 0;
	let flips = 0;
	const lastSide = /* @__PURE__ */ new Map();
	const ordered = flows.length > 1 ? [...flows].sort((a, b) => a.ts - b.ts) : flows;
	for (const flow of ordered) {
		const row = bySymbol.get(flow.symbol) ?? {
			long: 0,
			short: 0
		};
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
		if (hi >= 15 && lo >= 15 && lo / hi >= .35) {
			twoSidedSymbol = symbol;
			break;
		}
	}
	const twoSided = twoSidedSymbol.length > 0;
	if (twoSided) reasons.push(`Two-sided in ${twoSidedSymbol}`);
	const gross = longN + shortN;
	const net = Math.abs(longN - shortN);
	const lowNet = gross >= 150 && net / gross < .22;
	if (lowNet) reasons.push("Low net directional exposure");
	const tapeTotal = makerContracts + takerContracts;
	const tapeRatio = tapeTotal > 0 ? makerContracts / tapeTotal : 0;
	const tapeMaker = flows.length >= 6 && tapeTotal >= 40 && tapeRatio >= cutoff;
	if (tapeMaker && !lifetimeMaker) reasons.push(`Maker share ${Math.round(tapeRatio * 100)}% of recent prints`);
	if (flips >= 4) reasons.push(`Flipped side ${flips} times`);
	if (twoSided) score += 70;
	if (lifetimeMaker && (lowNet || twoSided || lifeRatio >= .85)) score += 80;
	else if (lifetimeMaker || tapeMaker) score += 40;
	if (lowNet) score += 20;
	if (flips >= 4) score += 30;
	else if (flips >= 2 && twoSided) score += 15;
	score = Math.min(100, score);
	const suppressed = score >= suppressScore;
	return {
		score,
		reasons,
		suppressed,
		downranked: !suppressed && score >= 40
	};
}
function toSignal(draft, verdict, username, holdingSize, holdingEntry) {
	return {
		...draft,
		mmScore: verdict.score,
		mmReasons: verdict.reasons,
		suppressed: verdict.suppressed,
		downranked: verdict.downranked,
		username,
		holdingSize,
		holdingEntry
	};
}
/** Cost of the open position. Longs pay the price; shorts pay one minus the price. */
function positionCost(size, entry) {
	if (entry >= 0 && entry <= 1) return Math.abs(size) * (size > 0 ? entry : 1 - entry);
	return Math.abs(size) * Math.abs(entry);
}
/**
* Pascal reports unrealized PnL as size × (mark − entry).
* When the live mark still matches the account snapshot, the account figure is used.
*/
function quotePnl(position, liveMark) {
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
			pct: cost > 1e-9 ? position.upnl / cost : 0
		};
	}
	const usd = snap != null && Math.abs(mark - snap) <= 1e-6 && position.upnl != null && Number.isFinite(position.upnl) ? position.upnl : position.size * (mark - position.entry);
	const cost = positionCost(position.size, position.entry);
	return {
		entry: position.entry,
		mark,
		usd,
		pct: cost > 1e-9 ? usd / cost : 0
	};
}
function flowsForWallet(flows, wallet) {
	return flows.filter((flow) => flow.wallet === wallet);
}
function buyPressure(flows, windowMs, now) {
	const cutoff = now - windowMs;
	const map = /* @__PURE__ */ new Map();
	for (const flow of flows) {
		if (flow.ts < cutoff) continue;
		const row = map.get(flow.symbol) ?? {
			symbol: flow.symbol,
			yes: 0,
			no: 0,
			notional: 0
		};
		if (flow.side === "LONG") row.yes += flow.contracts;
		else row.no += flow.contracts;
		row.notional += flow.notional;
		map.set(flow.symbol, row);
	}
	return [...map.values()].sort((a, b) => b.notional - a.notional).slice(0, 8);
}
//#endregion
export { extractReductions as a, meetsThreshold as c, toSignal as d, extractFlows as i, quotePnl as l, detectClusters as n, flowsForWallet as o, detectSignals as r, isWallet as s, buyPressure as t, scoreMarketMaker as u };
