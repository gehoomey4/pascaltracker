import { Link } from "@tanstack/react-router";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { recentPrints, useDesk } from "@/lib/pascal/desk-store";
import { formatAge, formatContracts, formatPrice, pascalMarketUrl, shortWallet } from "@/lib/pascal/format";
import { listPrints, type PrintRow } from "@/lib/pascal/print-archive";
import { cn } from "@/lib/cn";

type SideFilter = "all" | "BID" | "ASK";

type Meta = {
  total: number;
  loaded: number;
  complete: boolean;
  running: boolean;
  marketsDone: number;
  marketsTotal: number;
  hasMore: boolean;
  error: string | null;
};

function metaOf(page: {
  total: number;
  loaded: number;
  complete: boolean;
  running: boolean;
  marketsDone: number;
  marketsTotal: number;
  hasMore: boolean;
  error: string | null;
}): Meta {
  return {
    total: page.total,
    loaded: page.loaded,
    complete: page.complete,
    running: page.running,
    marketsDone: page.marketsDone,
    marketsTotal: page.marketsTotal,
    hasMore: page.hasMore,
    error: page.error,
  };
}

export const PrintExplorer = memo(function PrintExplorer() {
  const markets = useDesk((state) => state.markets);
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [side, setSide] = useState<SideFilter>("all");
  const [head, setHead] = useState<PrintRow[]>([]);
  const [older, setOlder] = useState<PrintRow[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [liveId, setLiveId] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const nextOffset = useRef(0);
  const loadingOlderRef = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(draft.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [draft]);

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    const clock = window.setInterval(() => {
      const newest = recentPrints(1)[0];
      setLiveId(newest?.id ?? "");
    }, 1_000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    let cancel = false;
    let timer = 0;
    nextOffset.current = 0;
    setCursor(0);
    setOlder([]);
    setHead([]);
    const load = async () => {
      try {
        const next = await listPrints({ data: { query, side, offset: 0 } });
        if (cancel) return;
        setHead(next.items);
        setMeta(metaOf(next));
        if (nextOffset.current < next.items.length) {
          nextOffset.current = next.items.length;
          setCursor(next.items.length);
        }
        timer = window.setTimeout(load, next.complete ? 30_000 : 2_000);
      } catch {
        if (!cancel) timer = window.setTimeout(load, 6_000);
      }
    };
    void load();
    return () => {
      cancel = true;
      window.clearTimeout(timer);
    };
  }, [query, side]);

  const loadOlder = async () => {
    if (loadingOlderRef.current) return;
    loadingOlderRef.current = true;
    setLoadingOlder(true);
    try {
      for (let attempt = 0; attempt < 8; attempt += 1) {
      const offset = nextOffset.current;
      const next = await listPrints({ data: { query, side, offset } });
      setMeta(metaOf(next));
      if (next.items.length) {
        setOlder((prev) => {
          const seen = new Set(prev.map((row) => row.id));
          const add = next.items.filter((row) => !seen.has(row.id));
          return add.length ? [...prev, ...add] : prev;
        });
        const advanced = offset + next.items.length;
        nextOffset.current = advanced;
        setCursor(advanced);
        return;
      }
      if (next.complete) return;
      await new Promise((resolve) => window.setTimeout(resolve, 700));
      }
    } catch {
      setMeta((current) =>
        current ? current : { total: 0, loaded: 0, complete: false, running: true, marketsDone: 0, marketsTotal: 0, hasMore: true, error: "Could not load older trades." },
      );
    } finally {
      loadingOlderRef.current = false;
      setLoadingOlder(false);
    }
  };

  const bySymbol = useMemo(() => new Map(markets.map((market) => [market.symbol, market])), [markets]);
  const live = useMemo(() => recentPrints(80), [liveId]);

  const rows = useMemo(() => {
    const seen = new Set<string>();
    const out: PrintRow[] = [];
    const push = (row: PrintRow) => {
      if (seen.has(row.id)) return;
      seen.add(row.id);
      out.push(row);
    };
    const q = query.toLowerCase();
    for (const print of live) {
      if (side !== "all" && print.takerSide !== side) continue;
      const market = bySymbol.get(print.symbol);
      const event = market?.event ?? print.symbol;
      const outcome = market?.outcome ?? "";
      if (
        q &&
        !print.symbol.toLowerCase().includes(q) &&
        !event.toLowerCase().includes(q) &&
        !outcome.toLowerCase().includes(q) &&
        !print.maker.toLowerCase().includes(q) &&
        !print.taker.toLowerCase().includes(q)
      ) {
        continue;
      }
      push({
        id: print.id,
        symbol: print.symbol,
        event,
        outcome,
        takerSide: print.takerSide,
        price: print.price,
        size: print.size,
        maker: print.maker,
        taker: print.taker,
        ts: print.ts,
      });
    }
    for (const row of head) push(row);
    for (const row of older) push(row);
    out.sort((a, b) => b.ts - a.ts || b.id.localeCompare(a.id));
    return out;
  }, [live, head, older, query, side, bySymbol]);

  const total = meta?.total ?? 0;
  const shown = rows.length;

  return (
    <section className="flex w-full min-w-0 max-w-full flex-col gap-3">
      <div>
        <h2 className="text-base font-medium">Trade history</h2>
        <p className="mt-1 text-sm text-muted">
          Every public trade on Pascal, from the first print through the latest. New trades appear on their own, and Older loads the history behind them.
        </p>
      </div>

      <div className="grid min-w-0 gap-2 md:grid-cols-[1fr_auto]">
        <label className="relative block min-w-0">
          <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-subtle" />
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Market or wallet"
            className="h-11 w-full rounded-sm border border-line bg-surface pr-3 pl-9 text-sm outline-none focus-visible:border-line-strong"
          />
        </label>
        <div className="flex gap-2">
          {(
            [
              ["all", "All"],
              ["BID", "BID"],
              ["ASK", "ASK"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setSide(value)}
              className={cn(
                "h-11 rounded-sm px-3 text-sm",
                side === value ? "bg-accent text-accent-fg" : "border border-line text-muted",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <p className="font-mono text-xs text-subtle">
        {meta == null
          ? "Reading Pascal's trade history…"
          : meta.complete
            ? query || side !== "all"
              ? `${total.toLocaleString("en-US")} matches in ${meta.loaded.toLocaleString("en-US")} trades`
              : `${meta.loaded.toLocaleString("en-US")} trades`
            : meta.marketsTotal
              ? `${meta.loaded.toLocaleString("en-US")} trades · reading ${meta.marketsDone} of ${meta.marketsTotal} markets`
              : "Reading Pascal's trade history…"}
        {meta?.error ? ` · ${meta.error}` : ""}
      </p>

      <ul className="flex flex-col divide-y divide-line rounded-xl border border-line md:hidden">
        {rows.length ? (
          rows.map((row) => {
            const when = row.ts ? formatAge(row.ts, now) : "—";
            return (
              <li key={row.id} className="flex items-start justify-between gap-3 px-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm">
                    <span className={cn("font-mono text-xs", row.takerSide === "BID" ? "text-bid" : "text-ask")}>
                      {row.takerSide}
                    </span>
                    <a
                      href={pascalMarketUrl(row.symbol)}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-2 hover:underline"
                    >
                      {row.outcome || row.event}
                    </a>
                  </p>
                  <p className="mt-1 font-mono text-xs text-subtle">
                    {when} · {formatContracts(row.size)} @ {formatPrice(row.price)}
                  </p>
                  <p className="mt-1 font-mono text-xs text-muted">
                    <WalletLink wallet={row.maker} /> → <WalletLink wallet={row.taker} />
                  </p>
                </div>
                <a
                  href={pascalMarketUrl(row.symbol)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open ${row.outcome || row.event} on Pascal`}
                  className="inline-flex size-11 shrink-0 items-center justify-center text-muted"
                >
                  <ExternalLink size={14} strokeWidth={1.75} />
                </a>
              </li>
            );
          })
        ) : (
          <li className="px-3 py-8 text-sm text-muted">
            {meta == null ? "Loading trades…" : query ? "No trades match that market or wallet." : "No trades yet."}
          </li>
        )}
      </ul>

      <div className="hidden w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-line md:block">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-surface text-xs text-subtle">
            <tr>
              <th className="px-3 py-3 font-medium">Time</th>
              <th className="px-3 py-3 font-medium">Market</th>
              <th className="px-3 py-3 font-medium">Side</th>
              <th className="px-3 py-3 font-medium">Size</th>
              <th className="px-3 py-3 font-medium">Price</th>
              <th className="px-3 py-3 font-medium">Maker</th>
              <th className="px-3 py-3 font-medium">Taker</th>
              <th className="px-3 py-3 font-medium">
                <span className="sr-only">Pascal</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((row) => {
                const when = row.ts ? formatAge(row.ts, now) : "—";
                const stamp = row.ts ? new Date(row.ts).toISOString() : "";
                return (
                  <tr key={row.id} className="border-t border-line">
                    <td className="px-3 py-3 font-mono text-xs whitespace-nowrap text-subtle" title={stamp}>
                      {when}
                    </td>
                    <td className="max-w-56 px-3 py-3">
                      <a
                        href={pascalMarketUrl(row.symbol)}
                        target="_blank"
                        rel="noreferrer"
                        className="block truncate hover:underline"
                      >
                        {row.outcome || row.event}
                      </a>
                      <span className="block truncate font-mono text-xs text-subtle">{row.symbol}</span>
                    </td>
                    <td className={cn("px-3 py-3 font-mono text-xs", row.takerSide === "BID" ? "text-bid" : "text-ask")}>
                      {row.takerSide}
                    </td>
                    <td className="px-3 py-3 font-mono text-xs tabular-nums">{formatContracts(row.size)}</td>
                    <td className="px-3 py-3 font-mono text-xs tabular-nums">{formatPrice(row.price)}</td>
                    <td className="px-3 py-3 font-mono text-xs">
                      <WalletLink wallet={row.maker} />
                    </td>
                    <td className="px-3 py-3 font-mono text-xs">
                      <WalletLink wallet={row.taker} />
                    </td>
                    <td className="px-1 py-1">
                      <a
                        href={pascalMarketUrl(row.symbol)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${row.outcome || row.event} on Pascal`}
                        className="inline-flex size-11 items-center justify-center text-muted hover:text-fg"
                      >
                        <ExternalLink size={14} strokeWidth={1.75} />
                      </a>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={8} className="px-3 py-8 text-sm text-muted">
                  {meta == null ? "Loading trades…" : query ? "No trades match that market or wallet." : "No trades yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-subtle">
          {shown ? `${shown.toLocaleString("en-US")} shown${total ? ` of ${total.toLocaleString("en-US")}` : ""}` : ""}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={older.length === 0}
            onClick={() => {
              setOlder([]);
              nextOffset.current = head.length;
            }}
            className="h-11 rounded-sm border border-line px-3 text-sm text-muted disabled:opacity-40"
          >
            Newest
          </button>
          <button
            type="button"
            disabled={meta == null || loadingOlder || rows.length === 0 || (meta.complete && cursor >= meta.total)}
            onClick={() => void loadOlder()}
            className="h-11 rounded-sm border border-line px-3 text-sm text-muted disabled:opacity-40"
          >
            {loadingOlder ? "Loading…" : "Older"}
          </button>
        </div>
      </div>
    </section>
  );
});

function WalletLink({ wallet }: { wallet: string }) {
  if (!wallet) return <span className="text-subtle">—</span>;
  return (
    <Link to="/wallet/$owner" params={{ owner: wallet }} title={wallet} className="hover:underline">
      {shortWallet(wallet)}
    </Link>
  );
}
