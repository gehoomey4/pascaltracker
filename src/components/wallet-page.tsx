import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { SignalCard } from "@/components/signal-card";
import { useDesk, walletFlows } from "@/lib/pascal/desk-store";
import { isWallet } from "@/lib/pascal/engine";
import { quotePnl } from "@/lib/pascal/engine";
import {
  formatAge,
  formatContracts,
  formatHolding,
  formatPct,
  formatPrice,
  formatSignedUsd,
  formatUsd,
  marketTitle,
  pascalMarketUrl,
  shortWallet,
  sideLabel,
  solscanUrl,
} from "@/lib/pascal/format";
import { cn } from "@/lib/cn";

export function WalletPage({ owner }: { owner: string }) {
  const markets = useDesk((state) => state.markets);
  const signals = useDesk((state) => state.signals);
  const profile = useDesk((state) => state.profiles[owner]);
  const marks = useDesk((state) => state.marks);
  const settings = useDesk((state) => state.settings);
  const revision = useDesk((state) => state.revision);
  const refreshWallet = useDesk((state) => state.refreshWallet);
  const updateSettings = useDesk((state) => state.updateSettings);
  const valid = isWallet(owner);
  const blocked = settings.blacklist.includes(owner);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (valid) void refreshWallet(owner);
  }, [owner, valid, refreshWallet]);

  const bySymbol = useMemo(() => new Map(markets.map((market) => [market.symbol, market])), [markets]);
  const activity = useMemo(() => (valid ? walletFlows(owner).slice(0, 30) : []), [owner, revision, valid]);
  const mine = signals.filter((signal) => signal.wallet === owner && !(settings.hideMakers && signal.suppressed));
  const positions = [...(profile?.positions ?? [])].sort((a, b) => Math.abs(b.size) - Math.abs(a.size));

  if (!valid) {
    return (
      <div className="rounded-xl border border-line bg-surface p-4">
        <p className="text-base font-medium">That address is not a Solana wallet.</p>
        <Link to="/" className="mt-3 inline-flex h-11 items-center text-sm text-muted">
          Back to the feed
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-xs text-subtle">Wallet</p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight">
            {profile?.username || shortWallet(owner)}
          </h1>
          <p className="mt-1 break-all font-mono text-xs text-muted">{owner}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="h-11 rounded-sm border border-line px-3 text-sm"
            onClick={() => {
              const next = blocked
                ? settings.blacklist.filter((item) => item !== owner)
                : [owner, ...settings.blacklist];
              updateSettings({ blacklist: next });
            }}
          >
            {blocked ? "Unblock" : "Blacklist"}
          </button>
          <a
            href={solscanUrl(owner)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-sm border border-line px-3 text-sm text-muted"
          >
            Solscan
            <ExternalLink size={14} />
          </a>
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        <Metric label="Collateral" value={profile ? formatUsd(profile.collateral ?? 0, true) : "…"} />
        <Metric
          label="Maker share"
          value={profile ? `${Math.round(profile.makerRatio * 100)}%` : "…"}
        />
        <Metric
          label="Desk score"
          value={profile ? String(profile.mmScore) : "…"}
          hint={profile?.mmReasons[0]}
        />
      </section>

      {profile && profile.makerNotional + profile.takerNotional > 0 ? (
        <div className="rounded-xl border border-line bg-surface p-4">
          <div className="flex justify-between text-xs text-subtle">
            <span>Maker {formatUsd(profile.makerNotional)}</span>
            <span>Taker {formatUsd(profile.takerNotional)}</span>
          </div>
          <div className="mt-2 flex h-2 overflow-hidden rounded-sm bg-surface-2">
            <div className="h-full bg-warn" style={{ width: `${Math.round(profile.makerRatio * 100)}%` }} />
            <div className="h-full flex-1 bg-bid" />
          </div>
        </div>
      ) : null}

      <section>
        <h2 className="text-sm font-medium">Open positions</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface text-xs text-subtle">
              <tr>
                <th className="px-3 py-3 font-medium">Market</th>
                <th className="px-3 py-3 font-medium">Holding</th>
                <th className="hidden px-3 py-3 font-medium sm:table-cell">Entry</th>
                <th className="hidden px-3 py-3 font-medium md:table-cell">uPnL</th>
              </tr>
            </thead>
            <tbody>
              {positions.length ? (
                positions.slice(0, 40).map((position) => {
                  const market = bySymbol.get(position.symbol);
                  const quote = quotePnl(position, marks[position.symbol] ?? market?.mark ?? null);
                  const pnl = quote?.usd ?? position.upnl;
                  const title = marketTitle(market, position.symbol);
                  return (
                    <tr key={position.symbol} className="border-t border-line">
                      <td className="max-w-40 truncate px-3 py-3">
                        <a
                          href={pascalMarketUrl(position.symbol)}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:underline"
                        >
                          {title.outcome || title.event}
                        </a>
                      </td>
                      <td className={cn("px-3 py-3 font-mono text-xs", position.size >= 0 ? "text-bid" : "text-ask")}>
                        {formatHolding(position.size)}
                      </td>
                      <td className="hidden px-3 py-3 font-mono text-xs sm:table-cell">
                        {formatPrice(position.entry)}
                      </td>
                      <td
                        className={cn(
                          "hidden px-3 py-3 font-mono text-xs md:table-cell",
                          pnl != null && pnl > 0 && "text-bid",
                          pnl != null && pnl < 0 && "text-ask",
                        )}
                      >
                        {pnl == null ? "—" : `${formatSignedUsd(pnl)}${quote ? ` ${formatPct(quote.pct)}` : ""}`}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-sm text-muted">
                    {profile ? "No open positions." : "Loading the account…"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {mine.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">Signals</h2>
          {mine.map((signal) => (
            <SignalCard
              key={signal.id}
              signal={signal}
              market={bySymbol.get(signal.symbol)}
              settings={settings}
              now={now}
            />
          ))}
        </section>
      ) : null}

      <section>
        <h2 className="text-sm font-medium">Recent directional fills</h2>
        <ul className="mt-3 flex flex-col divide-y divide-line rounded-xl border border-line">
          {activity.length ? (
            activity.map((flow) => {
              const market = bySymbol.get(flow.symbol);
              const title = marketTitle(market, flow.symbol);
              return (
                <li key={flow.id} className="flex items-center justify-between gap-3 px-3 py-3 text-sm">
                  <span className="min-w-0">
                    <span className={cn("font-mono text-xs", flow.side === "LONG" ? "text-bid" : "text-ask")}>
                      {sideLabel(flow.side)}
                    </span>
                    <a
                      href={pascalMarketUrl(flow.symbol)}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-2 truncate hover:underline"
                    >
                      {title.outcome || title.event}
                    </a>
                    <span className="mt-1 block font-mono text-xs text-subtle">
                      {flow.role} · {formatAge(flow.ts, now)} · px {formatPrice(flow.price)}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="text-right font-mono text-xs tabular-nums">
                      {formatContracts(flow.contracts)}
                      <span className="block text-subtle">{formatUsd(flow.notional, true)}</span>
                    </span>
                    <a
                      href={pascalMarketUrl(flow.symbol)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${title.outcome || title.event} on Pascal`}
                      className="inline-flex size-11 items-center justify-center text-muted hover:text-fg"
                    >
                      <ExternalLink size={14} strokeWidth={1.75} />
                    </a>
                  </span>
                </li>
              );
            })
          ) : (
            <li className="px-3 py-6 text-sm text-muted">
              No fills for this wallet in the loaded window yet.
            </li>
          )}
        </ul>
      </section>
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-xs text-subtle">{label}</p>
      <p className="mt-2 font-mono text-lg tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
