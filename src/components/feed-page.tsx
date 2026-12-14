import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { SignalCard } from "@/components/signal-card";
import { ClusterCard } from "@/components/cluster-card";
import { PrintExplorer } from "@/components/print-explorer";
import { pressureNow, useDesk } from "@/lib/pascal/desk-store";
import {
  formatContracts,
  formatUsd,
  marketTitle,
} from "@/lib/pascal/format";
import { cn } from "@/lib/cn";
import type { Side } from "@/lib/pascal/types";

type Tape = "signals" | "prints";

export function FeedPage() {
  const phase = useDesk((state) => state.phase);
  const banner = useDesk((state) => state.banner);
  const markets = useDesk((state) => state.markets);
  const signals = useDesk((state) => state.signals);
  const clusters = useDesk((state) => state.clusters) ?? [];
  const settings = useDesk((state) => state.settings);
  const revision = useDesk((state) => state.revision);
  const flowCount = useDesk((state) => state.flowCount);
  const watchSymbol = useDesk((state) => state.watchSymbol);

  const [tape, setTape] = useState<Tape>("signals");
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");
  const [side, setSide] = useState<"all" | Side>("all");
  const [symbol, setSymbol] = useState("all");
  const [watch, setWatch] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const bySymbol = useMemo(() => new Map(markets.map((market) => [market.symbol, market])), [markets]);
  const topics = useMemo(() => {
    const names = new Set(markets.map((market) => market.topic));
    return ["all", ...[...names].sort((a, b) => a.localeCompare(b))];
  }, [markets]);

  const covered = useMemo(() => {
    const set = new Set<string>();
    for (const cluster of clusters) {
      if (cluster.action !== "buy") continue;
      for (const member of cluster.members) {
        set.add(`${member.wallet}|${cluster.symbol}|${cluster.side}`);
      }
    }
    return set;
  }, [clusters]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return signals.filter((signal) => {
      if (settings.hideMakers && signal.suppressed) return false;
      if (covered.has(`${signal.wallet}|${signal.symbol}|${signal.side}`)) return false;
      if (side !== "all" && signal.side !== side) return false;
      if (symbol !== "all" && signal.symbol !== symbol) return false;
      const market = bySymbol.get(signal.symbol);
      if (topic !== "all" && (market?.topic ?? "Other") !== topic) return false;
      if (!q) return true;
      const hay = [
        signal.wallet,
        signal.username ?? "",
        signal.symbol,
        market?.event ?? "",
        market?.outcome ?? "",
        market?.topic ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [signals, settings.hideMakers, side, symbol, topic, query, bySymbol, covered]);

  const visibleClusters = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clusters.filter((cluster) => {
      if (cluster.action !== "buy") return false;
      if (now - cluster.lastTs > settings.windowMs) return false;
      if (side !== "all" && cluster.side !== side) return false;
      if (symbol !== "all" && cluster.symbol !== symbol) return false;
      const market = bySymbol.get(cluster.symbol);
      if (topic !== "all" && (market?.topic ?? "Other") !== topic) return false;
      if (!q) return true;
      const hay = [
        cluster.symbol,
        market?.event ?? "",
        market?.outcome ?? "",
        market?.topic ?? "",
        cluster.action,
        ...cluster.members.flatMap((member) => [member.wallet, member.username ?? ""]),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [clusters, now, settings.windowMs, side, symbol, topic, query, bySymbol]);

  const pressure = useMemo(() => pressureNow(), [revision, settings.windowMs]);
  const hidden = signals.filter((signal) => signal.suppressed).length;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Whale tape</h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          A signal is one wallet buying above the dollar floor, or several wallets each clearing that floor on the same side. Market makers stay off the tape.
        </p>
      </div>

      {banner ? (
        <p className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">{banner}</p>
      ) : null}

      <div className="flex flex-col gap-4 xl:grid xl:grid-cols-4">
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-3">
          <div className="flex flex-wrap items-center gap-2">
            <TapeButton active={tape === "signals"} onClick={() => setTape("signals")}>
              Signals
              <span className="font-mono text-xs text-subtle">{visible.length}</span>
            </TapeButton>
            <TapeButton active={tape === "prints"} onClick={() => setTape("prints")}>
              Prints
            </TapeButton>
            {tape === "signals" ? (
              <span className="ml-auto font-mono text-xs text-subtle">
                {phase === "scanning" ? "Reading markets…" : `${flowCount.toLocaleString("en-US")} directional fills`}
                {hidden && settings.hideMakers ? ` · ${hidden} maker signals hidden` : ""}
              </span>
            ) : null}
          </div>

          {tape === "signals" ? (
            <>
          <div className="grid min-w-0 gap-2 md:grid-cols-2">
            <label className="relative block min-w-0">
              <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-subtle" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Wallet, market, topic"
                className="h-11 w-full rounded-sm border border-line bg-surface pr-3 pl-9 text-sm outline-none focus-visible:border-line-strong"
              />
            </label>
            <div className="flex min-w-0 flex-wrap gap-2">
              {(
                [
                  ["all", "All"],
                  ["LONG", "YES"],
                  ["SHORT", "NO"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setSide(value)}
                  className={cn(
                    "h-11 rounded-sm px-3 text-sm",
                    side === value
                      ? "bg-accent text-accent-fg"
                      : "border border-line text-muted",
                  )}
                >
                  {label}
                </button>
              ))}
              <select
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                className="h-11 min-w-0 flex-1 rounded-sm border border-line bg-surface px-3 text-sm outline-none"
              >
                {topics.map((item) => (
                  <option key={item} value={item}>
                    {item === "all" ? "All topics" : item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {symbol !== "all" ? (
            <button
              type="button"
              onClick={() => setSymbol("all")}
              className="h-11 self-start rounded-sm border border-line px-3 text-sm text-muted"
            >
              Clear market filter
            </button>
          ) : null}

              {visibleClusters.length ? (
                <section className="flex flex-col gap-3">
                  <h2 className="text-sm font-medium">Multi-wallet</h2>
                  {visibleClusters.map((cluster) => (
                    <ClusterCard
                      key={cluster.id}
                      cluster={cluster}
                      market={bySymbol.get(cluster.symbol)}
                      now={now}
                    />
                  ))}
                </section>
              ) : null}
              {visible.length ? (
              <div className="flex flex-col gap-3">
                {visible.map((signal) => (
                  <SignalCard
                    key={signal.id}
                    signal={signal}
                    market={bySymbol.get(signal.symbol)}
                    settings={settings}
                    now={now}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-line bg-surface px-4 py-8">
                {phase === "scanning" || phase === "idle" ? (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <img src="/logo.png" alt="" width={36} height={36} className="size-9 rounded-md" />
                      <p className="text-base font-medium">Scanning Pascal prints</p>
                    </div>
                    <p className="max-w-md text-sm text-muted">
                      Recent directional buys are being rolled into signals. Large split clips show up as one row.
                    </p>
                    <div className="mt-2 h-16 animate-pulse rounded-md bg-surface-2" />
                    <div className="h-16 animate-pulse rounded-md bg-surface-2" />
                  </div>
                ) : (
                  <>
                    <p className="text-base font-medium">No signal clears this threshold.</p>
                    <p className="mt-2 max-w-md text-sm text-muted">
                      Lower the contract or dollar threshold in Settings, or widen the window. Prints still shows the raw tape.
                    </p>
                  </>
                )}
              </div>
            )}
            </>
          ) : (
            <PrintExplorer />
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="text-sm font-medium">Buy pressure</h2>
            <p className="mt-1 text-xs text-subtle">Directional premium inside the current window.</p>
            <ul className="mt-3 flex flex-col gap-2">
              {pressure.length ? (
                pressure.map((row) => {
                  const market = bySymbol.get(row.symbol);
                  const title = marketTitle(market, row.symbol);
                  return (
                    <li key={row.symbol}>
                      <button
                        type="button"
                        onClick={() => {
                          setSymbol(row.symbol);
                          setTape("signals");
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-sm px-1 py-2 text-left hover:bg-surface-2"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm">{title.outcome || title.event}</span>
                          <span className="font-mono text-xs text-subtle">
                            YES {formatContracts(row.yes)} · NO {formatContracts(row.no)}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-xs tabular-nums">{formatUsd(row.notional)}</span>
                      </button>
                    </li>
                  );
                })
              ) : (
                <li className="text-sm text-muted">Pressure builds as prints arrive.</li>
              )}
            </ul>
          </section>

          <form
            className="rounded-xl border border-line bg-surface p-4"
            onSubmit={(event) => {
              event.preventDefault();
              void watchSymbol(watch);
            }}
          >
            <h2 className="text-sm font-medium">Watch a symbol</h2>
            <p className="mt-1 text-xs text-subtle">Pulls the latest prints for one Pascal market.</p>
            <input
              value={watch}
              onChange={(event) => setWatch(event.target.value)}
              placeholder="IRAN_AIRSPACE_CLSD_BY.26DEC31"
              className="mt-3 h-11 w-full rounded-sm border border-line bg-bg px-3 font-mono text-xs outline-none focus-visible:border-line-strong"
            />
            <button
              type="submit"
              className="mt-2 h-11 w-full rounded-sm bg-accent text-sm font-medium text-accent-fg"
            >
              Add prints
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}

function TapeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-11 items-center gap-2 rounded-sm px-3 text-sm",
        active ? "bg-accent text-accent-fg" : "border border-line text-muted",
      )}
    >
      {children}
    </button>
  );
}
