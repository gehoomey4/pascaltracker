import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import {
  formatAge,
  formatHolding,
  formatPct,
  formatPrice,
  formatSignedUsd,
  formatUsd,
  marketTitle,
  pascalMarketUrl,
  shortWallet,
  sideLabel,
  windowLabel,
} from "@/lib/pascal/format";
import { quotePnl } from "@/lib/pascal/engine";
import { useDesk } from "@/lib/pascal/desk-store";
import type { MarketSlim, Settings, Signal } from "@/lib/pascal/types";
import { cn } from "@/lib/cn";

export function SignalCard({
  signal,
  market,
  settings,
  now,
}: {
  signal: Signal;
  market: MarketSlim | undefined;
  settings: Settings;
  now: number;
}) {
  const title = marketTitle(market, signal.symbol);
  const yes = signal.side === "LONG";
  const live = now - signal.lastTs < settings.windowMs;
  const position = useDesk((state) =>
    state.profiles[signal.wallet]?.positions.find((item) => item.symbol === signal.symbol),
  );
  const liveMark = useDesk((state) => state.marks[signal.symbol] ?? market?.mark ?? null);
  const size = position?.size ?? signal.holdingSize;
  const entry = position?.entry ?? signal.holdingEntry;
  const snap =
    size != null && entry != null
      ? {
          size,
          entry,
          mark: position?.mark ?? null,
          upnl: position?.upnl ?? null,
        }
      : null;
  const pnl = quotePnl(snap, liveMark);
  const flat = size === 0;

  return (
    <article
      className={cn(
        "signal-in min-w-0 rounded-lg border border-line bg-surface p-4",
        signal.downranked && "opacity-80",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-sm px-2 py-1 font-mono text-xs",
              yes ? "bg-bid-dim text-bid" : "bg-ask-dim text-ask",
            )}
          >
            {sideLabel(signal.side)} buy
          </span>
          {live ? (
            <span className="font-mono text-xs text-bid">In window</span>
          ) : (
            <span className="font-mono text-xs text-subtle">Aged out</span>
          )}
          {signal.downranked ? (
            <span className="rounded-sm bg-warn-dim px-2 py-1 font-mono text-xs text-warn">
              Maker-heavy
            </span>
          ) : null}
        </div>
        <time className="shrink-0 font-mono text-xs text-subtle">{formatAge(signal.lastTs, now)}</time>
      </div>

      <p className="mt-3 text-base font-medium leading-snug">
        Wallet{" "}
        <Link to="/wallet/$owner" params={{ owner: signal.wallet }} className="font-mono hover:underline">
          {shortWallet(signal.wallet)}
        </Link>{" "}
        bought {formatUsd(signal.notional)} of{" "}
        <a href={pascalMarketUrl(signal.symbol)} target="_blank" rel="noreferrer" className="hover:underline">
          {yes ? boughtName(title) : `NO on ${boughtName(title)}`}
        </a>{" "}
        in the last {windowLabel(settings.windowId)}.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Entry" value={pnl ? formatPrice(pnl.entry) : entry != null ? formatPrice(entry) : "…"} />
        <Stat label="Mark" value={liveMark != null ? formatPrice(liveMark) : "…"} />
        <Stat
          label="uPnL"
          value={flat ? "—" : pnl ? formatSignedUsd(pnl.usd) : "…"}
          tone={pnl && !flat ? (pnl.usd >= 0 ? "up" : "down") : undefined}
        />
        <Stat
          label="Return"
          value={flat ? "—" : pnl ? formatPct(pnl.pct) : "…"}
          tone={pnl && !flat ? (pnl.usd >= 0 ? "up" : "down") : undefined}
        />
      </div>

      <p className="mt-3 text-sm text-muted">
        {market?.topic ?? "Market"}
        {signal.username ? ` · ${signal.username}` : ""}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <div className="min-w-0">
          <Link
            to="/wallet/$owner"
            params={{ owner: signal.wallet }}
            className="font-mono text-sm text-fg hover:underline"
          >
            {signal.username ? `${signal.username} · ` : ""}
            {shortWallet(signal.wallet)}
          </Link>
          <p className="mt-1 text-sm">
            {signal.holdingSize == null
              ? "Holding …"
              : signal.holdingSize === 0
                ? "Flat in this market"
                : (
                  <>
                    Holding <span className="font-mono">{formatHolding(signal.holdingSize)}</span>
                  </>
                )}
          </p>
        </div>
        <a
          href={pascalMarketUrl(signal.symbol)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-11 items-center gap-2 rounded-sm border border-line px-3 text-sm text-muted hover:text-fg"
        >
          Market
          <ExternalLink size={14} strokeWidth={1.75} />
        </a>
      </div>
      {signal.mmReasons.length ? (
        <p className="mt-3 text-xs text-subtle">{signal.mmReasons[0]}</p>
      ) : null}
    </article>
  );
}

function boughtName(title: { event: string; outcome: string }): string {
  return title.outcome || title.event;
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "up" | "down";
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-subtle">{label}</p>
      <p
        className={cn(
          "mt-1 truncate font-mono text-sm tabular-nums",
          tone === "up" && "text-bid",
          tone === "down" && "text-ask",
        )}
      >
        {value}
      </p>
    </div>
  );
}
