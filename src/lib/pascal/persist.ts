import { createServerFn } from "@tanstack/react-start";
import { isWallet } from "./engine";

type SignalInput = {
  id: string;
  wallet: string;
  symbol: string;
  side: "LONG" | "SHORT";
  contracts: number;
  notional: number;
  avgPrice: number;
  fillCount: number;
  windowMs: number;
  firstTs: number;
  lastTs: number;
  takerContracts: number;
  makerContracts: number;
  holdingSize: number | null;
  holdingEntry: number | null;
  username: string | null;
  mmScore: number;
  mmReasons: string[];
  suppressed: boolean;
};

type ProfileInput = {
  wallet: string;
  username: string | null;
  collateral: number | null;
  makerNotional: number;
  takerNotional: number;
  makerRatio: number;
  positionCount: number;
  mmScore: number;
  mmReasons: string[];
};

const SYMBOL_RE = /^[A-Za-z0-9._:-]{1,96}$/;

function finite(value: number, min: number, max: number): number {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error("Invalid number");
  }
  return value;
}

function cleanSignal(input: SignalInput): SignalInput {
  if (!input || typeof input.id !== "string" || input.id.length > 220) throw new Error("Invalid id");
  if (!isWallet(input.wallet)) throw new Error("Invalid wallet");
  if (!SYMBOL_RE.test(input.symbol)) throw new Error("Invalid symbol");
  if (input.side !== "LONG" && input.side !== "SHORT") throw new Error("Invalid side");
  const now = Date.now();
  const lastTs = finite(input.lastTs, now - 8 * 24 * 60 * 60 * 1000, now + 5 * 60 * 1000);
  const firstTs = finite(input.firstTs, lastTs - 8 * 24 * 60 * 60 * 1000, lastTs);
  return {
    id: input.id,
    wallet: input.wallet,
    symbol: input.symbol,
    side: input.side,
    contracts: finite(input.contracts, 0, 1e12),
    notional: finite(input.notional, 0, 1e12),
    avgPrice: finite(input.avgPrice, 0, 1),
    fillCount: Math.round(finite(input.fillCount, 1, 100_000)),
    windowMs: finite(input.windowMs, 60_000, 3 * 24 * 60 * 60 * 1000),
    firstTs,
    lastTs,
    takerContracts: finite(input.takerContracts ?? 0, 0, 1e12),
    makerContracts: finite(input.makerContracts ?? 0, 0, 1e12),
    holdingSize:
      input.holdingSize == null || !Number.isFinite(input.holdingSize)
        ? null
        : finite(input.holdingSize, -1e12, 1e12),
    holdingEntry:
      input.holdingEntry == null || !Number.isFinite(input.holdingEntry)
        ? null
        : finite(input.holdingEntry, 0, 1),
    username: input.username ? String(input.username).slice(0, 40) : null,
    mmScore: finite(input.mmScore ?? 0, 0, 100),
    mmReasons: Array.isArray(input.mmReasons)
      ? input.mmReasons.map((reason) => String(reason).slice(0, 80)).slice(0, 6)
      : [],
    suppressed: input.suppressed === true,
  };
}

export const listSignals = createServerFn({ method: "GET" }).handler(async () => {
  const { getSql } = await import("@/lib/db");
  const sql = await getSql();
  const cutoff = Date.now() - 2 * 24 * 60 * 60 * 1000;
  const rows = await sql<{
    id: string;
    wallet: string;
    symbol: string;
    side: "LONG" | "SHORT";
    contracts: number | string;
    notional_usd: number | string;
    avg_price: number | string;
    fill_count: number | string;
    window_ms: number | string;
    first_ts_ms: number | string;
    last_ts_ms: number | string;
    taker_contracts: number | string;
    maker_contracts: number | string;
    holding_size: number | string | null;
    holding_entry: number | string | null;
    username: string | null;
    mm_score: number | string;
    mm_reasons: string;
    suppressed: boolean;
  }>`
    select id, wallet, symbol, side, contracts, notional_usd, avg_price, fill_count,
           window_ms, first_ts_ms, last_ts_ms, taker_contracts, maker_contracts,
           holding_size, holding_entry, username, mm_score, mm_reasons, suppressed
    from signals
    where last_ts_ms > ${cutoff}
    order by last_ts_ms desc
    limit 200
  `;
  return rows.map((row) => ({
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
    downranked: Number(row.mm_score ?? 0) >= 40 && Number(row.mm_score ?? 0) < 70 && row.suppressed !== true,
  }));
});

export const upsertSignals = createServerFn({ method: "POST" })
  .validator((input: { signals: SignalInput[] }) => {
    if (!input || !Array.isArray(input.signals) || input.signals.length > 40) {
      throw new Error("Invalid batch");
    }
    return { signals: input.signals.map(cleanSignal) };
  })
  .handler(async ({ data }) => {
    const { getSql } = await import("@/lib/db");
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
    const cutoff = Date.now() - 3 * 24 * 60 * 60 * 1000;
    await sql`delete from signals where last_ts_ms < ${cutoff}`;
    return { ok: true, count: data.signals.length };
  });

export const upsertProfile = createServerFn({ method: "POST" })
  .validator((input: ProfileInput) => {
    if (!isWallet(input?.wallet)) throw new Error("Invalid wallet");
    return {
      wallet: input.wallet,
      username: input.username ? String(input.username).slice(0, 40) : null,
      collateral:
        input.collateral == null || !Number.isFinite(input.collateral)
          ? null
          : finite(input.collateral, -1e12, 1e12),
      makerNotional: finite(input.makerNotional ?? 0, 0, 1e14),
      takerNotional: finite(input.takerNotional ?? 0, 0, 1e14),
      makerRatio: finite(input.makerRatio ?? 0, 0, 1),
      positionCount: Math.round(finite(input.positionCount ?? 0, 0, 100_000)),
      mmScore: finite(input.mmScore ?? 0, 0, 100),
      mmReasons: Array.isArray(input.mmReasons)
        ? input.mmReasons.map((reason) => String(reason).slice(0, 80)).slice(0, 6)
        : [],
    };
  })
  .handler(async ({ data }) => {
    const { getSql } = await import("@/lib/db");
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

export const getProfile = createServerFn({ method: "GET" })
  .validator((input: { wallet: string }) => {
    if (!isWallet(input?.wallet)) throw new Error("Invalid wallet");
    return { wallet: input.wallet };
  })
  .handler(async ({ data }) => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    const rows = await sql<{
      wallet: string;
      username: string | null;
      collateral_usd: number | string | null;
      maker_notional: number | string;
      taker_notional: number | string;
      maker_ratio: number | string;
      position_count: number | string;
      mm_score: number | string;
      mm_reasons: string;
    }>`
      select wallet, username, collateral_usd, maker_notional, taker_notional, maker_ratio,
             position_count, mm_score, mm_reasons
      from wallet_profiles
      where wallet = ${data.wallet}
      limit 1
    `;
    const row = rows[0];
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
      mmReasons: row.mm_reasons ? row.mm_reasons.split("|").filter(Boolean) : [],
    };
  });

export const sendTelegram = createServerFn({ method: "POST" })
  .validator((input: { token: string; chatId: string; text: string }) => {
    const token = String(input?.token ?? "");
    const chatId = String(input?.chatId ?? "").trim();
    const text = String(input?.text ?? "");
    if (!/^\d{6,12}:[A-Za-z0-9_-]{20,}$/.test(token)) throw new Error("Invalid bot token");
    if (!/^-?\d{5,20}$/.test(chatId)) throw new Error("Invalid chat id");
    if (!text || text.length > 900) throw new Error("Invalid message");
    return { token, chatId, text };
  })
  .handler(async ({ data }) => {
    const res = await fetch(`https://api.telegram.org/bot${data.token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: data.chatId,
        text: data.text,
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      const body = await res.text();
      return { ok: false as const, error: body.slice(0, 180) };
    }
    return { ok: true as const };
  });
