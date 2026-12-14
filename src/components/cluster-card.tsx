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
  windowLabel,
} from "@/lib/pascal/format";
import { quotePnl } from "@/lib/pascal/engine";
import { useDesk } from "@/lib/pascal/desk-store";
import type { ClusterSignal, MarketSlim } from "@/lib/pascal/types";
import { cn } from "@/lib/cn";

export function ClusterCard({
  cluster,
  market,
  now,
}: {
  cluster: ClusterSignal;
  market: MarketSlim | undefined;
  now: number;
}) {
  const settings = useDesk((state) => state.settings);
  const title = marketTitle(market, cluster.symbol);
  const yes = cluster.side === "LONG";
  const name = title.outcome || title.event;
  const live = now - cluster.lastTs < settings.windowMs;

  return (
    <article className="signal-in min-w-0 rounded-lg border border-accent/40 bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <span className={cn("rounded-sm px-2 py-1 font-mono text-xs", yes ? "bg-bid-dim text-bid" : "bg-ask-dim text-ask")}>
          {cluster.members.length} wallets
        </span>
        <time className="shrink-0 font-mono text-xs text-subtle">
          {live ? formatAge(cluster.lastTs, now) : "Aged out"}
        </time>
      </div>

      <p className="mt-3 text-base font-medium leading-snug">
        In the last {windowLabel(settings.windowId)}, {cluster.members.length} wallets bought{" "}
        <a href={pascalMarketUrl(cluster.symbol)} target="_blank" rel="noreferrer" className="hover:underline">
          {yes ? name : `NO on ${name}`}
        </a>
        , each above {formatUsd(settings.minNotional)}.
      </p>

      <ul className="mt-4 flex flex-col gap-3 border-t border-line pt-3">
        {cluster.members.slice(0, 8).map((member) => (
          <MemberRow key={member.wallet} wallet={member.wallet} username={member.username} symbol={cluster.symbol} notional={member.notional} marketMark={market?.mark ?? null} />
        ))}
      </ul>
      {cluster.members.length > 8 ? (
        <p className="mt-2 text-xs text-subtle">+{cluster.members.length - 8} more wallets</p>
      ) : null}
      <div className="mt-3 flex justify-end">
        <a
          href={pascalMarketUrl(cluster.symbol)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-11 items-center gap-2 rounded-sm border border-line px-3 text-sm text-muted hover:text-fg"
        >
          Market
          <ExternalLink size={14} strokeWidth={1.75} />
        </a>
      </div>
    </article>
  );
}

function MemberRow({
  wallet,
  username,
  symbol,
  notional,
  marketMark,
}: {
  wallet: string;
  username: string | null;
  symbol: string;
  notional: number;
  marketMark: number | null;
}) {
  const position = useDesk((state) => state.profiles[wallet]?.positions.find((item) => item.symbol === symbol));
  const liveMark = useDesk((state) => state.marks[symbol] ?? marketMark);
  const size = position?.size ?? null;
  const pnl = quotePnl(
    position ? { size: position.size, entry: position.entry, mark: position.mark, upnl: position.upnl } : null,
    liveMark,
  );
  const flat = size === 0;

  return (
    <li className="min-w-0">
      <div className="flex min-w-0 items-center justify-between gap-3 text-sm">
        <Link to="/wallet/$owner" params={{ owner: wallet }} className="min-w-0 truncate font-mono hover:underline">
          {username ? `${username} · ` : ""}
          {shortWallet(wallet)}
        </Link>
        <span className="shrink-0 font-mono text-xs text-muted">{formatUsd(notional)}</span>
      </div>
      <p className="mt-1 text-sm text-muted">
        {size == null ? "Holding …" : flat ? "Flat in this market" : <>Holding <span className="font-mono">{formatHolding(size)}</span></>}
        {pnl && !flat ? (
          <span className={cn("font-mono", pnl.usd >= 0 ? "text-bid" : "text-ask")}>
            {" "}
            · {formatSignedUsd(pnl.usd)} · {formatPct(pnl.pct)}
          </span>
        ) : null}
        {pnl ? <span className="font-mono text-xs text-subtle"> · entry {formatPrice(pnl.entry)}</span> : null}
      </p>
    </li>
  );
}