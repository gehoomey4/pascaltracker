import { formatDistanceToNowStrict } from "date-fns";
import type { MarketSlim, Side, WindowId } from "./types";

const contractsFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const usdFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const usdExactFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatContracts(value: number): string {
  return contractsFmt.format(Math.round(value));
}

export function formatUsd(value: number, exact = false): string {
  if (!Number.isFinite(value)) return "—";
  if (exact || Math.abs(value) < 100) return usdExactFmt.format(value);
  return usdFmt.format(value);
}

export function formatSignedUsd(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const body = usdExactFmt.format(Math.abs(value));
  if (value > 0) return `+${body}`;
  if (value < 0) return `-${body}`;
  return body;
}

export function formatPct(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const body = `${Math.abs(value * 100).toFixed(1)}%`;
  if (value > 0) return `+${body}`;
  if (value < 0) return `-${body}`;
  return body;
}

export function formatPrice(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return value.toFixed(3);
}

export function formatAge(ts: number, now = Date.now()): string {
  if (!ts) return "—";
  const delta = Math.max(0, now - ts);
  if (delta < 60_000) return "just now";
  return formatDistanceToNowStrict(ts, { addSuffix: true });
}

export function shortWallet(wallet: string): string {
  if (wallet.length <= 12) return wallet;
  return `${wallet.slice(0, 4)}…${wallet.slice(-4)}`;
}

export function sideLabel(side: Side): "YES" | "NO" {
  return side === "LONG" ? "YES" : "NO";
}

export function windowLabel(id: WindowId): string {
  switch (id) {
    case "5m":
      return "5 min";
    case "15m":
      return "15 min";
    case "1h":
      return "1 hour";
    case "4h":
      return "4 hours";
    case "12h":
      return "12 hours";
    case "1d":
      return "1 day";
    case "2d":
      return "2 days";
  }
}

export function marketTitle(market: MarketSlim | undefined, symbol: string): {
  event: string;
  outcome: string;
} {
  if (!market) return { event: symbol, outcome: "" };
  return { event: market.event, outcome: market.outcome };
}

export function pascalMarketUrl(symbol: string): string {
  const dot = symbol.lastIndexOf(".");
  const eventId = dot > 0 ? symbol.slice(0, dot) : symbol;
  return `https://app.pascal.trade/trade/${encodeURIComponent(eventId)}?marketSymbol=${encodeURIComponent(symbol)}`;
}

export function solscanUrl(wallet: string): string {
  return `https://solscan.io/account/${wallet}`;
}

export function formatHolding(size: number | null): string {
  if (size == null) return "…";
  if (size === 0) return "Flat";
  const side = size > 0 ? "YES" : "NO";
  return `${formatContracts(Math.abs(size))} ${side}`;
}
