import { C as require_jsx_runtime, x as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { l as quotePnl } from "./engine-Cnw_zjXV.mjs";
import { c as ExternalLink } from "../_libs/lucide-react.mjs";
import { S as windowLabel, _ as shortWallet, a as formatAge, b as useDesk, c as formatPct, d as formatUsd, f as marketTitle, l as formatPrice, p as pascalMarketUrl, r as cn, s as formatHolding, u as formatSignedUsd, v as sideLabel } from "./shell-DMxYXgPy.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/signal-card-CgtlCZ7S.js
var import_jsx_runtime = require_jsx_runtime();
function SignalCard({ signal, market, settings, now }) {
	const title = marketTitle(market, signal.symbol);
	const yes = signal.side === "LONG";
	const live = now - signal.lastTs < settings.windowMs;
	const position = useDesk((state) => state.profiles[signal.wallet]?.positions.find((item) => item.symbol === signal.symbol));
	const liveMark = useDesk((state) => state.marks[signal.symbol] ?? market?.mark ?? null);
	const size = position?.size ?? signal.holdingSize;
	const entry = position?.entry ?? signal.holdingEntry;
	const snap = size != null && entry != null ? {
		size,
		entry,
		mark: position?.mark ?? null,
		upnl: position?.upnl ?? null
	} : null;
	const pnl = quotePnl(snap, liveMark);
	const flat = size === 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: cn("signal-in min-w-0 rounded-lg border border-line bg-surface p-4", signal.downranked && "opacity-80"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: cn("rounded-sm px-2 py-1 font-mono text-xs", yes ? "bg-bid-dim text-bid" : "bg-ask-dim text-ask"),
							children: [sideLabel(signal.side), " buy"]
						}),
						live ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-xs text-bid",
							children: "In window"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-xs text-subtle",
							children: "Aged out"
						}),
						signal.downranked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "rounded-sm bg-warn-dim px-2 py-1 font-mono text-xs text-warn",
							children: "Maker-heavy"
						}) : null
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("time", {
					className: "shrink-0 font-mono text-xs text-subtle",
					children: formatAge(signal.lastTs, now)
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-3 text-base font-medium leading-snug",
				children: [
					"Wallet",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/wallet/$owner",
						params: { owner: signal.wallet },
						className: "font-mono hover:underline",
						children: shortWallet(signal.wallet)
					}),
					" ",
					"bought ",
					formatUsd(signal.notional),
					" of",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: pascalMarketUrl(signal.symbol),
						target: "_blank",
						rel: "noreferrer",
						className: "hover:underline",
						children: yes ? boughtName(title) : `NO on ${boughtName(title)}`
					}),
					" ",
					"in the last ",
					windowLabel(settings.windowId),
					"."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Entry",
						value: pnl ? formatPrice(pnl.entry) : entry != null ? formatPrice(entry) : "…"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Mark",
						value: liveMark != null ? formatPrice(liveMark) : "…"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "uPnL",
						value: flat ? "—" : pnl ? formatSignedUsd(pnl.usd) : "…",
						tone: pnl && !flat ? pnl.usd >= 0 ? "up" : "down" : void 0
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Return",
						value: flat ? "—" : pnl ? formatPct(pnl.pct) : "…",
						tone: pnl && !flat ? pnl.usd >= 0 ? "up" : "down" : void 0
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-3 text-sm text-muted",
				children: [market?.topic ?? "Market", signal.username ? ` · ${signal.username}` : ""]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/wallet/$owner",
						params: { owner: signal.wallet },
						className: "font-mono text-sm text-fg hover:underline",
						children: [signal.username ? `${signal.username} · ` : "", shortWallet(signal.wallet)]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm",
						children: signal.holdingSize == null ? "Holding …" : signal.holdingSize === 0 ? "Flat in this market" : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: ["Holding ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono",
							children: formatHolding(signal.holdingSize)
						})] })
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					href: pascalMarketUrl(signal.symbol),
					target: "_blank",
					rel: "noreferrer",
					className: "inline-flex h-11 items-center gap-2 rounded-sm border border-line px-3 text-sm text-muted hover:text-fg",
					children: ["Market", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
						size: 14,
						strokeWidth: 1.75
					})]
				})]
			}),
			signal.mmReasons.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-xs text-subtle",
				children: signal.mmReasons[0]
			}) : null
		]
	});
}
function boughtName(title) {
	return title.outcome || title.event;
}
function Stat({ label, value, tone }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-w-0",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-subtle",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: cn("mt-1 truncate font-mono text-sm tabular-nums", tone === "up" && "text-bid", tone === "down" && "text-ask"),
			children: value
		})]
	});
}
//#endregion
export { SignalCard as t };
