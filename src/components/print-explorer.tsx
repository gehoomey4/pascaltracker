import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { recentPrints, useDesk } from "@/lib/pascal/desk-store";
import { formatAge, formatContracts, formatPrice, pascalMarketUrl, shortWallet } from "@/lib/pascal/format";
import { listPrints, type PrintRow } from "@/lib/pascal/print-archive";
import { cn } from "@/lib/cn";

type SideFilter = "all" | "BID" | "ASK";

type Page = {
  items: PrintRow[];
  total: number;
  loaded: number;
  complete: boolean;
  running: boolean;
  marketsDone: number;
  marketsTotal: number;
  updatedAt: number;
  error: string | null;
};

export function PrintExplorer() {
  const revision = useDesk((state) => state.revision);
  const markets = useDesk((state) => state.markets);
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [side, setSide] = useState<SideFilter>("all");
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<Page | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(draft.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [draft]);

  useEffect(() => {
    setOffset(0);
  }, [query, side]);

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    let cancel = false;
    let timer = 0;
    const load = async () => {
      try {
        const next = await listPrints({ data: { query, side, offset } });
        if (cancel) return;
        setPage(next);
        timer = window.setTimeout(load, next.complete ? 60_000 : 4_000);
      } catch {
        if (!cancel) timer = window.setTimeout(load, 8_000);
      }
    };
    void load();
    return () => {
      cancel = true;
      window.clearTimeout(timer);
    };
  }, [query, side, offset]);

  const bySymbol = useMemo(() => new Map(markets.map((market) => [market.symbol, market])), [markets]);
  const live = useMemo(() => recentPrints(160), [revision]);

  const rows = useMemo(() => {
    const archived = page?.items ?? [];
    if (offset !== 0) return archived;
    const seen = new Set(archived.map((row) => row.id));
    const q = query.toLowerCase();
    const extra: PrintRow[] = [];
    for (const print of live) {
      if (seen.has(print.id)) continue;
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
      extra.push({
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
    return [...extra, ...archived].sort((a, b) => b.ts - a.ts || b.id.localeCompare(a.id)).slice(0, 40);
  }, [page, live, offset, query, side, bySymbol]);

  const total = page?.total ?? 0;
  const from = total === 0 ? 0 : offset + 1;
  const to = Math.min(offset + rows.length, total || offset + rows.length);

  return (
    <section className="flex w-full min-w-0 max-w-full flex-col gap-3">
      <div>
        <h2 className="text-base font-medium">Trade history</h2>
        <p className="mt-1 text-sm text-muted">
          Every public trade on Pascal, from the first print through the latest. The list refreshes every minute.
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
        {page == null
          ? "Reading Pascal's trade history…"
          : page.complete
            ? query || side !== "all"
              ? `${total.toLocaleString("en-US")} matches in ${page.loaded.toLocaleString("en-US")} trades · refreshes every minute`
              : `${page.loaded.toLocaleString("en-US")} trades · refreshes every minute`
            : page.marketsTotal
              ? `${page.loaded.toLocaleString("en-US")} trades · reading ${page.marketsDone} of ${page.marketsTotal} markets`
              : "Reading Pascal's trade history…"}
        {page?.error ? ` · ${page.error}` : ""}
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
            {page == null ? "Loading trades…" : query ? "No trades match that market or wallet." : "No trades yet."}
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
                  {page == null ? "Loading trades…" : query ? "No trades match that market or wallet." : "No trades yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-subtle">
          {total ? `${from.toLocaleString("en-US")}–${to.toLocaleString("en-US")} of ${total.toLocaleString("en-US")}` : ""}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={offset === 0}
            onClick={() => setOffset((value) => Math.max(0, value - 40))}
            className="h-11 rounded-sm border border-line px-3 text-sm text-muted disabled:opacity-40"
          >
            Newer
          </button>
          <button
            type="button"
            disabled={!page || offset + 40 >= page.total}
            onClick={() => setOffset((value) => value + 40)}
            className="h-11 rounded-sm border border-line px-3 text-sm text-muted disabled:opacity-40"
          >
            Older
          </button>
        </div>
      </div>
    </section>
  );
}

function WalletLink({ wallet }: { wallet: string }) {
  if (!wallet) return <span className="text-subtle">—</span>;
  return (
    <Link to="/wallet/$owner" params={{ owner: wallet }} title={wallet} className="hover:underline">
      {shortWallet(wallet)}
    </Link>
  );
}
