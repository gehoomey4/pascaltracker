import { o as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, X as require_react, x as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as createServerFn } from "./ssr.mjs";
import { l as quotePnl } from "./engine-Cnw_zjXV.mjs";
import { a as Search, c as ExternalLink } from "../_libs/lucide-react.mjs";
import { S as windowLabel, _ as shortWallet, a as formatAge, b as useDesk, c as formatPct, d as formatUsd, f as marketTitle, h as recentPrints, i as createSsrRpc, l as formatPrice, m as pressureNow, o as formatContracts, p as pascalMarketUrl, r as cn, s as formatHolding, t as Shell, u as formatSignedUsd } from "./shell-DMxYXgPy.mjs";
import { t as SignalCard } from "./signal-card-CgtlCZ7S.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-D_fTUor9.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ClusterCard({ cluster, market, now }) {
	const settings = useDesk((state) => state.settings);
	const title = marketTitle(market, cluster.symbol);
	const yes = cluster.side === "LONG";
	const name = title.outcome || title.event;
	const live = now - cluster.lastTs < settings.windowMs;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: "signal-in min-w-0 rounded-lg border border-accent/40 bg-surface p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: cn("rounded-sm px-2 py-1 font-mono text-xs", yes ? "bg-bid-dim text-bid" : "bg-ask-dim text-ask"),
					children: [cluster.members.length, " wallets"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("time", {
					className: "shrink-0 font-mono text-xs text-subtle",
					children: live ? formatAge(cluster.lastTs, now) : "Aged out"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-3 text-base font-medium leading-snug",
				children: [
					"In the last ",
					windowLabel(settings.windowId),
					", ",
					cluster.members.length,
					" wallets bought",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: pascalMarketUrl(cluster.symbol),
						target: "_blank",
						rel: "noreferrer",
						className: "hover:underline",
						children: yes ? name : `NO on ${name}`
					}),
					", each above ",
					formatUsd(settings.minNotional),
					"."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-4 flex flex-col gap-3 border-t border-line pt-3",
				children: cluster.members.slice(0, 8).map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MemberRow, {
					wallet: member.wallet,
					username: member.username,
					symbol: cluster.symbol,
					notional: member.notional,
					marketMark: market?.mark ?? null
				}, member.wallet))
			}),
			cluster.members.length > 8 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-xs text-subtle",
				children: [
					"+",
					cluster.members.length - 8,
					" more wallets"
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3 flex justify-end",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					href: pascalMarketUrl(cluster.symbol),
					target: "_blank",
					rel: "noreferrer",
					className: "inline-flex h-11 items-center gap-2 rounded-sm border border-line px-3 text-sm text-muted hover:text-fg",
					children: ["Market", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
						size: 14,
						strokeWidth: 1.75
					})]
				})
			})
		]
	});
}
function MemberRow({ wallet, username, symbol, notional, marketMark }) {
	const position = useDesk((state) => state.profiles[wallet]?.positions.find((item) => item.symbol === symbol));
	const liveMark = useDesk((state) => state.marks[symbol] ?? marketMark);
	const size = position?.size ?? null;
	const pnl = quotePnl(position ? {
		size: position.size,
		entry: position.entry,
		mark: position.mark,
		upnl: position.upnl
	} : null, liveMark);
	const flat = size === 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
		className: "min-w-0",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex min-w-0 items-center justify-between gap-3 text-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/wallet/$owner",
				params: { owner: wallet },
				className: "min-w-0 truncate font-mono hover:underline",
				children: [username ? `${username} · ` : "", shortWallet(wallet)]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "shrink-0 font-mono text-xs text-muted",
				children: formatUsd(notional)
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "mt-1 text-sm text-muted",
			children: [
				size == null ? "Holding …" : flat ? "Flat in this market" : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: ["Holding ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-mono",
					children: formatHolding(size)
				})] }),
				pnl && !flat ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: cn("ml-2 font-mono", pnl.usd >= 0 ? "text-bid" : "text-ask"),
					children: [
						formatSignedUsd(pnl.usd),
						" · ",
						formatPct(pnl.pct)
					]
				}) : null,
				pnl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "ml-2 font-mono text-xs text-subtle",
					children: ["entry ", formatPrice(pnl.entry)]
				}) : null
			]
		})]
	});
}
var listPrints = createServerFn({ method: "GET" }).validator((input) => {
	return {
		query: String(input?.query ?? "").trim().slice(0, 80),
		side: input?.side === "BID" || input?.side === "ASK" ? input.side : "all",
		offset: Math.max(0, Math.min(1e5, Math.floor(Number(input?.offset) || 0)))
	};
}).handler(createSsrRpc("b663822931f43ffc692d63a336cdb49b375be35db0a60bfa0982209c3814f9b6"));
function PrintExplorer() {
	const revision = useDesk((state) => state.revision);
	const markets = useDesk((state) => state.markets);
	const [draft, setDraft] = (0, import_react.useState)("");
	const [query, setQuery] = (0, import_react.useState)("");
	const [side, setSide] = (0, import_react.useState)("all");
	const [offset, setOffset] = (0, import_react.useState)(0);
	const [page, setPage] = (0, import_react.useState)(null);
	const [now, setNow] = (0, import_react.useState)(() => Date.now());
	(0, import_react.useEffect)(() => {
		const timer = window.setTimeout(() => setQuery(draft.trim()), 250);
		return () => window.clearTimeout(timer);
	}, [draft]);
	(0, import_react.useEffect)(() => {
		setOffset(0);
	}, [query, side]);
	(0, import_react.useEffect)(() => {
		const clock = window.setInterval(() => setNow(Date.now()), 15e3);
		return () => window.clearInterval(clock);
	}, []);
	(0, import_react.useEffect)(() => {
		let cancel = false;
		let timer = 0;
		const load = async () => {
			try {
				const next = await listPrints({ data: {
					query,
					side,
					offset
				} });
				if (cancel) return;
				setPage(next);
				timer = window.setTimeout(load, next.complete ? 6e4 : 4e3);
			} catch {
				if (!cancel) timer = window.setTimeout(load, 8e3);
			}
		};
		load();
		return () => {
			cancel = true;
			window.clearTimeout(timer);
		};
	}, [
		query,
		side,
		offset
	]);
	const bySymbol = (0, import_react.useMemo)(() => new Map(markets.map((market) => [market.symbol, market])), [markets]);
	const live = (0, import_react.useMemo)(() => recentPrints(160), [revision]);
	const rows = (0, import_react.useMemo)(() => {
		const archived = page?.items ?? [];
		if (offset !== 0) return archived;
		const seen = new Set(archived.map((row) => row.id));
		const q = query.toLowerCase();
		const extra = [];
		for (const print of live) {
			if (seen.has(print.id)) continue;
			if (side !== "all" && print.takerSide !== side) continue;
			const market = bySymbol.get(print.symbol);
			const event = market?.event ?? print.symbol;
			const outcome = market?.outcome ?? "";
			if (q && !print.symbol.toLowerCase().includes(q) && !event.toLowerCase().includes(q) && !outcome.toLowerCase().includes(q) && !print.maker.toLowerCase().includes(q) && !print.taker.toLowerCase().includes(q)) continue;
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
				ts: print.ts
			});
		}
		return [...extra, ...archived].sort((a, b) => b.ts - a.ts || b.id.localeCompare(a.id)).slice(0, 40);
	}, [
		page,
		live,
		offset,
		query,
		side,
		bySymbol
	]);
	const total = page?.total ?? 0;
	const from = total === 0 ? 0 : offset + 1;
	const to = Math.min(offset + rows.length, total || offset + rows.length);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "flex min-w-0 flex-col gap-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-base font-medium",
				children: "Trade history"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: "Every public trade on Pascal, from the first print through the latest. The list refreshes every minute."
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid min-w-0 gap-2 md:grid-cols-[1fr_auto]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "relative block min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
						size: 14,
						className: "absolute top-1/2 left-3 -translate-y-1/2 text-subtle"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: draft,
						onChange: (event) => setDraft(event.target.value),
						placeholder: "Market or wallet",
						className: "h-11 w-full rounded-sm border border-line bg-surface pr-3 pl-9 text-sm outline-none focus-visible:border-line-strong"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-2",
					children: [
						["all", "All"],
						["BID", "BID"],
						["ASK", "ASK"]
					].map(([value, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setSide(value),
						className: cn("h-11 rounded-sm px-3 text-sm", side === value ? "bg-accent text-accent-fg" : "border border-line text-muted"),
						children: label
					}, value))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "font-mono text-xs text-subtle",
				children: [page == null ? "Reading Pascal's trade history…" : page.complete ? query || side !== "all" ? `${total.toLocaleString("en-US")} matches in ${page.loaded.toLocaleString("en-US")} trades · refreshes every minute` : `${page.loaded.toLocaleString("en-US")} trades · refreshes every minute` : `${page.loaded.toLocaleString("en-US")} trades · reading ${page.marketsDone} of ${page.marketsTotal || "…"} markets`, page?.error ? ` · ${page.error}` : ""]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-x-auto rounded-xl border border-line",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full min-w-[760px] text-left text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
						className: "bg-surface text-xs text-subtle",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-3 font-medium",
								children: "Time"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-3 font-medium",
								children: "Market"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-3 font-medium",
								children: "Side"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-3 font-medium",
								children: "Size"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-3 font-medium",
								children: "Price"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-3 font-medium",
								children: "Maker"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-3 font-medium",
								children: "Taker"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-3 font-medium",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "sr-only",
									children: "Pascal"
								})
							})
						] })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: rows.length ? rows.map((row) => {
						const when = row.ts ? formatAge(row.ts, now) : "—";
						const stamp = row.ts ? new Date(row.ts).toISOString() : "";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-t border-line",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-3 font-mono text-xs whitespace-nowrap text-subtle",
									title: stamp,
									children: when
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "max-w-56 px-3 py-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
										href: pascalMarketUrl(row.symbol),
										target: "_blank",
										rel: "noreferrer",
										className: "block truncate hover:underline",
										children: row.outcome || row.event
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block truncate font-mono text-xs text-subtle",
										children: row.symbol
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: cn("px-3 py-3 font-mono text-xs", row.takerSide === "BID" ? "text-bid" : "text-ask"),
									children: row.takerSide
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-3 font-mono text-xs tabular-nums",
									children: formatContracts(row.size)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-3 font-mono text-xs tabular-nums",
									children: formatPrice(row.price)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-3 font-mono text-xs",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WalletLink, { wallet: row.maker })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-3 font-mono text-xs",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WalletLink, { wallet: row.taker })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-1 py-1",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
										href: pascalMarketUrl(row.symbol),
										target: "_blank",
										rel: "noreferrer",
										"aria-label": `Open ${row.outcome || row.event} on Pascal`,
										className: "inline-flex size-11 items-center justify-center text-muted hover:text-fg",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
											size: 14,
											strokeWidth: 1.75
										})
									})
								})
							]
						}, row.id);
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						colSpan: 8,
						className: "px-3 py-8 text-sm text-muted",
						children: page == null ? "Loading trades…" : query ? "No trades match that market or wallet." : "No trades yet."
					}) }) })]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-mono text-xs text-subtle",
					children: total ? `${from.toLocaleString("en-US")}–${to.toLocaleString("en-US")} of ${total.toLocaleString("en-US")}` : ""
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: offset === 0,
						onClick: () => setOffset((value) => Math.max(0, value - 40)),
						className: "h-11 rounded-sm border border-line px-3 text-sm text-muted disabled:opacity-40",
						children: "Newer"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: !page || offset + 40 >= page.total,
						onClick: () => setOffset((value) => value + 40),
						className: "h-11 rounded-sm border border-line px-3 text-sm text-muted disabled:opacity-40",
						children: "Older"
					})]
				})]
			})
		]
	});
}
function WalletLink({ wallet }) {
	if (!wallet) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "text-subtle",
		children: "—"
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to: "/wallet/$owner",
		params: { owner: wallet },
		title: wallet,
		className: "hover:underline",
		children: shortWallet(wallet)
	});
}
function FeedPage() {
	const phase = useDesk((state) => state.phase);
	const banner = useDesk((state) => state.banner);
	const markets = useDesk((state) => state.markets);
	const signals = useDesk((state) => state.signals);
	const clusters = useDesk((state) => state.clusters) ?? [];
	const settings = useDesk((state) => state.settings);
	const revision = useDesk((state) => state.revision);
	const flowCount = useDesk((state) => state.flowCount);
	const watchSymbol = useDesk((state) => state.watchSymbol);
	const [tape, setTape] = (0, import_react.useState)("signals");
	const [query, setQuery] = (0, import_react.useState)("");
	const [topic, setTopic] = (0, import_react.useState)("all");
	const [side, setSide] = (0, import_react.useState)("all");
	const [symbol, setSymbol] = (0, import_react.useState)("all");
	const [watch, setWatch] = (0, import_react.useState)("");
	const [now, setNow] = (0, import_react.useState)(() => Date.now());
	(0, import_react.useEffect)(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 15e3);
		return () => window.clearInterval(timer);
	}, []);
	const bySymbol = (0, import_react.useMemo)(() => new Map(markets.map((market) => [market.symbol, market])), [markets]);
	const topics = (0, import_react.useMemo)(() => {
		return ["all", ...[...new Set(markets.map((market) => market.topic))].sort((a, b) => a.localeCompare(b))];
	}, [markets]);
	const covered = (0, import_react.useMemo)(() => {
		const set = /* @__PURE__ */ new Set();
		for (const cluster of clusters) {
			if (cluster.action !== "buy") continue;
			for (const member of cluster.members) set.add(`${member.wallet}|${cluster.symbol}|${cluster.side}`);
		}
		return set;
	}, [clusters]);
	const visible = (0, import_react.useMemo)(() => {
		const q = query.trim().toLowerCase();
		return signals.filter((signal) => {
			if (settings.hideMakers && signal.suppressed) return false;
			if (covered.has(`${signal.wallet}|${signal.symbol}|${signal.side}`)) return false;
			if (side !== "all" && signal.side !== side) return false;
			if (symbol !== "all" && signal.symbol !== symbol) return false;
			const market = bySymbol.get(signal.symbol);
			if (topic !== "all" && (market?.topic ?? "Other") !== topic) return false;
			if (!q) return true;
			return [
				signal.wallet,
				signal.username ?? "",
				signal.symbol,
				market?.event ?? "",
				market?.outcome ?? "",
				market?.topic ?? ""
			].join(" ").toLowerCase().includes(q);
		});
	}, [
		signals,
		settings.hideMakers,
		side,
		symbol,
		topic,
		query,
		bySymbol,
		covered
	]);
	const visibleClusters = (0, import_react.useMemo)(() => {
		const q = query.trim().toLowerCase();
		return clusters.filter((cluster) => {
			if (cluster.action !== "buy") return false;
			if (now - cluster.lastTs > settings.windowMs) return false;
			if (side !== "all" && cluster.side !== side) return false;
			if (symbol !== "all" && cluster.symbol !== symbol) return false;
			const market = bySymbol.get(cluster.symbol);
			if (topic !== "all" && (market?.topic ?? "Other") !== topic) return false;
			if (!q) return true;
			return [
				cluster.symbol,
				market?.event ?? "",
				market?.outcome ?? "",
				market?.topic ?? "",
				cluster.action,
				...cluster.members.flatMap((member) => [member.wallet, member.username ?? ""])
			].join(" ").toLowerCase().includes(q);
		});
	}, [
		clusters,
		now,
		settings.windowMs,
		side,
		symbol,
		topic,
		query,
		bySymbol
	]);
	const pressure = (0, import_react.useMemo)(() => pressureNow(), [revision, settings.windowMs]);
	const hidden = signals.filter((signal) => signal.suppressed).length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-2xl font-semibold tracking-tight",
				children: "Whale tape"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 max-w-xl text-sm text-muted",
				children: "A signal is one wallet buying above the dollar floor, or several wallets each clearing that floor on the same side. Market makers stay off the tape."
			})] }),
			banner ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted",
				children: banner
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-4 xl:grid xl:grid-cols-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-w-0 flex-col gap-4 xl:col-span-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TapeButton, {
								active: tape === "signals",
								onClick: () => setTape("signals"),
								children: ["Signals", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-xs text-subtle",
									children: visible.length
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TapeButton, {
								active: tape === "prints",
								onClick: () => setTape("prints"),
								children: "Prints"
							}),
							tape === "signals" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "ml-auto font-mono text-xs text-subtle",
								children: [phase === "scanning" ? "Reading markets…" : `${flowCount.toLocaleString("en-US")} directional fills`, hidden && settings.hideMakers ? ` · ${hidden} maker signals hidden` : ""]
							}) : null
						]
					}), tape === "signals" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid min-w-0 gap-2 md:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "relative block min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
									size: 14,
									className: "absolute top-1/2 left-3 -translate-y-1/2 text-subtle"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: query,
									onChange: (event) => setQuery(event.target.value),
									placeholder: "Wallet, market, topic",
									className: "h-11 w-full rounded-sm border border-line bg-surface pr-3 pl-9 text-sm outline-none focus-visible:border-line-strong"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex min-w-0 flex-wrap gap-2",
								children: [[
									["all", "All"],
									["LONG", "YES"],
									["SHORT", "NO"]
								].map(([value, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setSide(value),
									className: cn("h-11 rounded-sm px-3 text-sm", side === value ? "bg-accent text-accent-fg" : "border border-line text-muted"),
									children: label
								}, value)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: topic,
									onChange: (event) => setTopic(event.target.value),
									className: "h-11 min-w-0 flex-1 rounded-sm border border-line bg-surface px-3 text-sm outline-none",
									children: topics.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: item,
										children: item === "all" ? "All topics" : item
									}, item))
								})]
							})]
						}),
						symbol !== "all" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setSymbol("all"),
							className: "h-11 self-start rounded-sm border border-line px-3 text-sm text-muted",
							children: "Clear market filter"
						}) : null,
						visibleClusters.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "flex flex-col gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-medium",
								children: "Multi-wallet"
							}), visibleClusters.map((cluster) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClusterCard, {
								cluster,
								market: bySymbol.get(cluster.symbol),
								now
							}, cluster.id))]
						}) : null,
						visible.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-col gap-3",
							children: visible.map((signal) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SignalCard, {
								signal,
								market: bySymbol.get(signal.symbol),
								settings,
								now
							}, signal.id))
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-lg border border-line bg-surface px-4 py-8",
							children: phase === "scanning" || phase === "idle" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-base font-medium",
										children: "Scanning Pascal prints"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "max-w-md text-sm text-muted",
										children: "Recent directional buys are being rolled into signals. Large split clips show up as one row."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-2 h-16 animate-pulse rounded-md bg-surface-2" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-16 animate-pulse rounded-md bg-surface-2" })
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-base font-medium",
								children: "No signal clears this threshold."
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 max-w-md text-sm text-muted",
								children: "Lower the contract or dollar threshold in Settings, or widen the window. Prints still shows the raw tape."
							})] })
						})
					] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrintExplorer, {})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
					className: "flex flex-col gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-line bg-surface p-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-medium",
								children: "Buy pressure"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-xs text-subtle",
								children: "Directional premium inside the current window."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
								className: "mt-3 flex flex-col gap-2",
								children: pressure.length ? pressure.map((row) => {
									const market = bySymbol.get(row.symbol);
									const title = marketTitle(market, row.symbol);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setSymbol(row.symbol);
											setTape("signals");
										},
										className: "flex w-full items-center justify-between gap-3 rounded-sm px-1 py-2 text-left hover:bg-surface-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block truncate text-sm",
												children: title.outcome || title.event
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-xs text-subtle",
												children: [
													"YES ",
													formatContracts(row.yes),
													" · NO ",
													formatContracts(row.no)
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "shrink-0 font-mono text-xs tabular-nums",
											children: formatUsd(row.notional)
										})]
									}) }, row.symbol);
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
									className: "text-sm text-muted",
									children: "Pressure builds as prints arrive."
								})
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "rounded-xl border border-line bg-surface p-4",
						onSubmit: (event) => {
							event.preventDefault();
							watchSymbol(watch);
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-medium",
								children: "Watch a symbol"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-xs text-subtle",
								children: "Pulls the latest prints for one Pascal market."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: watch,
								onChange: (event) => setWatch(event.target.value),
								placeholder: "IRAN_AIRSPACE_CLSD_BY.26DEC31",
								className: "mt-3 h-11 w-full rounded-sm border border-line bg-bg px-3 font-mono text-xs outline-none focus-visible:border-line-strong"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								className: "mt-2 h-11 w-full rounded-sm bg-accent text-sm font-medium text-accent-fg",
								children: "Add prints"
							})
						]
					})]
				})]
			})
		]
	});
}
function TapeButton({ active, onClick, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		onClick,
		className: cn("inline-flex h-11 items-center gap-2 rounded-sm px-3 text-sm", active ? "bg-accent text-accent-fg" : "border border-line text-muted"),
		children
	});
}
var SplitComponent = function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedPage, {}) });
};
//#endregion
export { SplitComponent as component };
