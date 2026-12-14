import { t as createServerFn } from "./ssr.mjs";
import { s as isWallet } from "./engine-Cnw_zjXV.mjs";
import { t as createServerRpc } from "./createServerRpc-A6pJPYTF.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/persist-DaCnpfxI.js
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
var listSignals_createServerFn_handler = createServerRpc({
	id: "34291b5a14a175adc98f5801c96cdad31c06de09d4aaefa503e0b615947346af",
	name: "listSignals",
	filename: "src/lib/pascal/persist.ts"
}, (opts) => listSignals.__executeServer(opts));
var listSignals = createServerFn({ method: "GET" }).handler(listSignals_createServerFn_handler, async () => {
	const { getSql } = await import("./db-BKPRZKbL.mjs");
	return (await (await getSql())`
    select id, wallet, symbol, side, contracts, notional_usd, avg_price, fill_count,
           window_ms, first_ts_ms, last_ts_ms, taker_contracts, maker_contracts,
           holding_size, holding_entry, username, mm_score, mm_reasons, suppressed
    from signals
    where last_ts_ms > ${Date.now() - 1728e5}
    order by last_ts_ms desc
    limit 200
  `).map((row) => ({
		id: row.id,
		wallet: row.wallet,
		symbol: row.symbol,
		side: row.side,
		contracts: Number(row.contracts),
		notional: Number(row.notional_usd),
		avgPrice: Number(row.avg_price),
		fillCount: Number(row.fill_count),
		windowMs: Number(row.window_ms),
		firstTs: Number(row.first_ts_ms),
		lastTs: Number(row.last_ts_ms),
		takerContracts: Number(row.taker_contracts ?? 0),
		makerContracts: Number(row.maker_contracts ?? 0),
		holdingSize: row.holding_size == null ? null : Number(row.holding_size),
		holdingEntry: row.holding_entry == null ? null : Number(row.holding_entry),
		username: row.username,
		mmScore: Number(row.mm_score ?? 0),
		mmReasons: row.mm_reasons ? row.mm_reasons.split("|").filter(Boolean) : [],
		suppressed: row.suppressed === true,
		downranked: Number(row.mm_score ?? 0) >= 40 && Number(row.mm_score ?? 0) < 70 && row.suppressed !== true
	}));
});
var upsertSignals_createServerFn_handler = createServerRpc({
	id: "843f52d953d656dc678fa90709b49cfcec6588f23f174d0ff439ab9e06daf09f",
	name: "upsertSignals",
	filename: "src/lib/pascal/persist.ts"
}, (opts) => upsertSignals.__executeServer(opts));
var upsertSignals = createServerFn({ method: "POST" }).validator((input) => {
	if (!input || !Array.isArray(input.signals) || input.signals.length > 40) throw new Error("Invalid batch");
	return { signals: input.signals.map(cleanSignal) };
}).handler(upsertSignals_createServerFn_handler, async ({ data }) => {
	const { getSql } = await import("./db-BKPRZKbL.mjs");
	const sql = await getSql();
	for (const signal of data.signals) {
		const reasons = signal.mmReasons.join("|");
		await sql`
        insert into signals (
          id, wallet, symbol, side, contracts, notional_usd, avg_price, fill_count,
          window_ms, first_ts_ms, last_ts_ms, taker_contracts, maker_contracts,
          holding_size, holding_entry, username, mm_score, mm_reasons, suppressed, updated_at
        ) values (
          ${signal.id}, ${signal.wallet}, ${signal.symbol}, ${signal.side},
          ${signal.contracts}, ${signal.notional}, ${signal.avgPrice}, ${signal.fillCount},
          ${signal.windowMs}, ${signal.firstTs}, ${signal.lastTs},
          ${signal.takerContracts}, ${signal.makerContracts},
          ${signal.holdingSize}, ${signal.holdingEntry}, ${signal.username},
          ${signal.mmScore}, ${reasons}, ${signal.suppressed}, now()
        )
        on conflict (id) do update set
          contracts = excluded.contracts,
          notional_usd = excluded.notional_usd,
          avg_price = excluded.avg_price,
          fill_count = excluded.fill_count,
          last_ts_ms = excluded.last_ts_ms,
          taker_contracts = excluded.taker_contracts,
          maker_contracts = excluded.maker_contracts,
          holding_size = excluded.holding_size,
          holding_entry = excluded.holding_entry,
          username = excluded.username,
          mm_score = excluded.mm_score,
          mm_reasons = excluded.mm_reasons,
          suppressed = excluded.suppressed,
          updated_at = now()
      `;
	}
	await sql`delete from signals where last_ts_ms < ${Date.now() - 2592e5}`;
	return {
		ok: true,
		count: data.signals.length
	};
});
var upsertProfile_createServerFn_handler = createServerRpc({
	id: "2b240647a3af76160962e4485b23b79742febe2923d1b82a1c7e3a08cd7d6811",
	name: "upsertProfile",
	filename: "src/lib/pascal/persist.ts"
}, (opts) => upsertProfile.__executeServer(opts));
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
}).handler(upsertProfile_createServerFn_handler, async ({ data }) => {
	const { getSql } = await import("./db-BKPRZKbL.mjs");
	const sql = await getSql();
	const reasons = data.mmReasons.join("|");
	await sql`
      insert into wallet_profiles (
        wallet, username, collateral_usd, maker_notional, taker_notional, maker_ratio,
        position_count, mm_score, mm_reasons, updated_at
      ) values (
        ${data.wallet}, ${data.username}, ${data.collateral}, ${data.makerNotional},
        ${data.takerNotional}, ${data.makerRatio}, ${data.positionCount},
        ${data.mmScore}, ${reasons}, now()
      )
      on conflict (wallet) do update set
        username = excluded.username,
        collateral_usd = excluded.collateral_usd,
        maker_notional = excluded.maker_notional,
        taker_notional = excluded.taker_notional,
        maker_ratio = excluded.maker_ratio,
        position_count = excluded.position_count,
        mm_score = excluded.mm_score,
        mm_reasons = excluded.mm_reasons,
        updated_at = now()
    `;
	return { ok: true };
});
var getProfile_createServerFn_handler = createServerRpc({
	id: "b066f691b12854a3e9fb62f7972e218087b99389ba113306fe5c5abb0f1261d1",
	name: "getProfile",
	filename: "src/lib/pascal/persist.ts"
}, (opts) => getProfile.__executeServer(opts));
var getProfile = createServerFn({ method: "GET" }).validator((input) => {
	if (!isWallet(input?.wallet)) throw new Error("Invalid wallet");
	return { wallet: input.wallet };
}).handler(getProfile_createServerFn_handler, async ({ data }) => {
	const { getSql } = await import("./db-BKPRZKbL.mjs");
	const row = (await (await getSql())`
      select wallet, username, collateral_usd, maker_notional, taker_notional, maker_ratio,
             position_count, mm_score, mm_reasons
      from wallet_profiles
      where wallet = ${data.wallet}
      limit 1
    `)[0];
	if (!row) return null;
	return {
		wallet: row.wallet,
		username: row.username,
		collateral: row.collateral_usd == null ? null : Number(row.collateral_usd),
		makerNotional: Number(row.maker_notional),
		takerNotional: Number(row.taker_notional),
		makerRatio: Number(row.maker_ratio),
		positionCount: Number(row.position_count),
		mmScore: Number(row.mm_score),
		mmReasons: row.mm_reasons ? row.mm_reasons.split("|").filter(Boolean) : []
	};
});
var sendTelegram_createServerFn_handler = createServerRpc({
	id: "33ab6a25040e57aef3e3ae573ae739b3d90e6f0fbf1f6df0b5d8ec20e53b1865",
	name: "sendTelegram",
	filename: "src/lib/pascal/persist.ts"
}, (opts) => sendTelegram.__executeServer(opts));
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
}).handler(sendTelegram_createServerFn_handler, async ({ data }) => {
	const res = await fetch(`https://api.telegram.org/bot${data.token}/sendMessage`, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({
			chat_id: data.chatId,
			text: data.text,
			disable_web_page_preview: true
		}),
		signal: AbortSignal.timeout(12e3)
	});
	if (!res.ok) return {
		ok: false,
		error: (await res.text()).slice(0, 180)
	};
	return { ok: true };
});
//#endregion
export { getProfile_createServerFn_handler, listSignals_createServerFn_handler, sendTelegram_createServerFn_handler, upsertProfile_createServerFn_handler, upsertSignals_createServerFn_handler };
