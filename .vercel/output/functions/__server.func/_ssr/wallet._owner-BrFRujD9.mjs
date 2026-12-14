import { o as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, X as require_react, x as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { l as quotePnl, s as isWallet } from "./engine-Cnw_zjXV.mjs";
import { c as ExternalLink } from "../_libs/lucide-react.mjs";
import { n as Route } from "./router-CAMTFk2s.mjs";
import { _ as shortWallet, a as formatAge, b as useDesk, c as formatPct, d as formatUsd, f as marketTitle, l as formatPrice, o as formatContracts, p as pascalMarketUrl, r as cn, s as formatHolding, t as Shell, u as formatSignedUsd, v as sideLabel, x as walletFlows, y as solscanUrl } from "./shell-DMxYXgPy.mjs";
import { t as SignalCard } from "./signal-card-CgtlCZ7S.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/wallet._owner-BrFRujD9.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function WalletPage({ owner }) {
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
	const [now, setNow] = (0, import_react.useState)(() => Date.now());
	(0, import_react.useEffect)(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 15e3);
		return () => window.clearInterval(timer);
	}, []);
	(0, import_react.useEffect)(() => {
		if (valid) refreshWallet(owner);
	}, [
		owner,
		valid,
		refreshWallet
	]);
	const bySymbol = (0, import_react.useMemo)(() => new Map(markets.map((market) => [market.symbol, market])), [markets]);
	const activity = (0, import_react.useMemo)(() => valid ? walletFlows(owner).slice(0, 30) : [], [
		owner,
		revision,
		valid
	]);
	const mine = signals.filter((signal) => signal.wallet === owner && !(settings.hideMakers && signal.suppressed));
	const positions = [...profile?.positions ?? []].sort((a, b) => Math.abs(b.size) - Math.abs(a.size));
	if (!valid) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-xl border border-line bg-surface p-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-base font-medium",
			children: "That address is not a Solana wallet."
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
			to: "/",
			className: "mt-3 inline-flex h-11 items-center text-sm text-muted",
			children: "Back to the feed"
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-xs text-subtle",
							children: "Wallet"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "mt-1 text-2xl font-medium tracking-tight",
							children: profile?.username || shortWallet(owner)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 break-all font-mono text-xs text-muted",
							children: owner
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "h-11 rounded-sm border border-line px-3 text-sm",
						onClick: () => {
							const next = blocked ? settings.blacklist.filter((item) => item !== owner) : [owner, ...settings.blacklist];
							updateSettings({ blacklist: next });
						},
						children: blocked ? "Unblock" : "Blacklist"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
						href: solscanUrl(owner),
						target: "_blank",
						rel: "noreferrer",
						className: "inline-flex h-11 items-center gap-2 rounded-sm border border-line px-3 text-sm text-muted",
						children: ["Solscan", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { size: 14 })]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "grid gap-3 sm:grid-cols-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
						label: "Collateral",
						value: profile ? formatUsd(profile.collateral ?? 0, true) : "…"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
						label: "Maker share",
						value: profile ? `${Math.round(profile.makerRatio * 100)}%` : "…"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
						label: "Desk score",
						value: profile ? String(profile.mmScore) : "…",
						hint: profile?.mmReasons[0]
					})
				]
			}),
			profile && profile.makerNotional + profile.takerNotional > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-line bg-surface p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-between text-xs text-subtle",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Maker ", formatUsd(profile.makerNotional)] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Taker ", formatUsd(profile.takerNotional)] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex h-2 overflow-hidden rounded-sm bg-surface-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-full bg-warn",
						style: { width: `${Math.round(profile.makerRatio * 100)}%` }
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-full flex-1 bg-bid" })]
				})]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-sm font-medium",
				children: "Open positions"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3 overflow-x-auto rounded-xl border border-line",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-left text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
						className: "bg-surface text-xs text-subtle",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-3 font-medium",
								children: "Market"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-3 font-medium",
								children: "Holding"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "hidden px-3 py-3 font-medium sm:table-cell",
								children: "Entry"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "hidden px-3 py-3 font-medium md:table-cell",
								children: "uPnL"
							})
						] })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: positions.length ? positions.slice(0, 40).map((position) => {
						const market = bySymbol.get(position.symbol);
						const quote = quotePnl(position, marks[position.symbol] ?? market?.mark ?? null);
						const pnl = quote?.usd ?? position.upnl;
						const title = marketTitle(market, position.symbol);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-t border-line",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "max-w-40 truncate px-3 py-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
										href: pascalMarketUrl(position.symbol),
										target: "_blank",
										rel: "noreferrer",
										className: "hover:underline",
										children: title.outcome || title.event
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: cn("px-3 py-3 font-mono text-xs", position.size >= 0 ? "text-bid" : "text-ask"),
									children: formatHolding(position.size)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "hidden px-3 py-3 font-mono text-xs sm:table-cell",
									children: formatPrice(position.entry)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: cn("hidden px-3 py-3 font-mono text-xs md:table-cell", pnl != null && pnl > 0 && "text-bid", pnl != null && pnl < 0 && "text-ask"),
									children: pnl == null ? "—" : `${formatSignedUsd(pnl)}${quote ? ` ${formatPct(quote.pct)}` : ""}`
								})
							]
						}, position.symbol);
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						colSpan: 4,
						className: "px-3 py-6 text-sm text-muted",
						children: profile ? "No open positions." : "Loading the account…"
					}) }) })]
				})
			})] }),
			mine.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "flex flex-col gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-sm font-medium",
					children: "Signals"
				}), mine.map((signal) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SignalCard, {
					signal,
					market: bySymbol.get(signal.symbol),
					settings,
					now
				}, signal.id))]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-sm font-medium",
				children: "Recent directional fills"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-3 flex flex-col divide-y divide-line rounded-xl border border-line",
				children: activity.length ? activity.map((flow) => {
					const market = bySymbol.get(flow.symbol);
					const title = marketTitle(market, flow.symbol);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex items-center justify-between gap-3 px-3 py-3 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: cn("font-mono text-xs", flow.side === "LONG" ? "text-bid" : "text-ask"),
									children: sideLabel(flow.side)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: pascalMarketUrl(flow.symbol),
									target: "_blank",
									rel: "noreferrer",
									className: "ml-2 truncate hover:underline",
									children: title.outcome || title.event
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "mt-1 block font-mono text-xs text-subtle",
									children: [
										flow.role,
										" · ",
										formatAge(flow.ts, now),
										" · px ",
										formatPrice(flow.price)
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex shrink-0 items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-right font-mono text-xs tabular-nums",
								children: [formatContracts(flow.contracts), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block text-subtle",
									children: formatUsd(flow.notional, true)
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: pascalMarketUrl(flow.symbol),
								target: "_blank",
								rel: "noreferrer",
								"aria-label": `Open ${title.outcome || title.event} on Pascal`,
								className: "inline-flex size-11 items-center justify-center text-muted hover:text-fg",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
									size: 14,
									strokeWidth: 1.75
								})
							})]
						})]
					}, flow.id);
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "px-3 py-6 text-sm text-muted",
					children: "No fills for this wallet in the loaded window yet."
				})
			})] })
		]
	});
}
function Metric({ label, value, hint }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-xl border border-line bg-surface p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-subtle",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 font-mono text-lg tabular-nums",
				children: value
			}),
			hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-xs text-muted",
				children: hint
			}) : null
		]
	});
}
var SplitComponent = function WalletRoute() {
	const { owner } = Route.useParams();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WalletPage, { owner }) });
};
//#endregion
export { SplitComponent as component };
