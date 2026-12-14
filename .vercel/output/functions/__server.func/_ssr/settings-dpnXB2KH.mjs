import { o as __toESM } from "../_runtime.mjs";
import { C as require_jsx_runtime, X as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { s as isWallet } from "./engine-Cnw_zjXV.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { _ as shortWallet, b as useDesk, g as sendTelegram, n as WINDOWS, t as Shell } from "./shell-DMxYXgPy.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/settings-dpnXB2KH.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function SettingsPage() {
	const settings = useDesk((state) => state.settings);
	const updateSettings = useDesk((state) => state.updateSettings);
	const [draftWallet, setDraftWallet] = (0, import_react.useState)("");
	const [testing, setTesting] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto flex max-w-xl flex-col gap-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-2xl font-medium tracking-tight",
				children: "Settings"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted",
				children: "Thresholds and the blacklist stay in this browser. Signals themselves are shared so a refresh still has the recent tape."
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-line bg-surface p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-sm font-medium",
						children: "Time window"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-subtle",
						children: "Signals only count buys inside this window. The default is the last 2 days."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3",
						children: WINDOWS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							title: item.label,
							onClick: () => updateSettings({ windowId: item.id }),
							className: settings.windowId === item.id ? "h-11 rounded-sm bg-accent text-sm font-medium text-accent-fg" : "h-11 rounded-sm border border-line text-sm text-muted",
							children: item.id
						}, item.id))
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-line bg-surface p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-sm font-medium",
						children: "Minimum buy"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-subtle",
						children: "A wallet counts only when its buys in one market clear this dollar amount. $500 and $1,000 are the usual floors."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 grid grid-cols-2 gap-2",
						children: [500, 1e3].map((amount) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => updateSettings({ minNotional: amount }),
							className: settings.minNotional === amount ? "h-11 rounded-sm bg-accent text-sm font-medium text-accent-fg" : "h-11 rounded-sm border border-line text-sm text-muted",
							children: ["$", amount.toLocaleString("en-US")]
						}, amount))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Minimum dollars per wallet",
							value: settings.minNotional,
							onChange: (minNotional) => updateSettings({ minNotional })
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-line bg-surface p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-sm font-medium",
						children: "Multi-wallet signals"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-subtle",
						children: "When at least this many wallets each clear the same dollar floor on one side of a market, they show as one signal. Same window. Market makers stay out."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-xs text-subtle",
						children: "Wallets"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 grid grid-cols-4 gap-2",
						children: [
							2,
							3,
							4,
							5
						].map((count) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => updateSettings({ clusterMinWallets: count }),
							className: settings.clusterMinWallets === count ? "h-11 rounded-sm bg-accent text-sm font-medium text-accent-fg" : "h-11 rounded-sm border border-line text-sm text-muted",
							children: [count, "+"]
						}, count))
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-line bg-surface p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-sm font-medium",
						children: "Market makers"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-subtle",
						children: "Wallets with a high maker share plus low net exposure, or two-sided trading in the same market, are hidden. One-sided maker-heavy wallets stay visible, marked down."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "mt-4 flex items-center justify-between gap-3 text-sm",
						children: ["Hide market makers", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: settings.hideMakers,
							onChange: (event) => updateSettings({ hideMakers: event.target.checked }),
							className: "size-4 accent-bid"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "mt-4 block text-sm",
						children: [
							"Maker-share cutoff",
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "mt-1 block font-mono text-xs text-subtle",
								children: [Math.round(settings.makerRatioCutoff * 100), "% of volume as maker"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "range",
								min: 50,
								max: 95,
								value: Math.round(settings.makerRatioCutoff * 100),
								onChange: (event) => updateSettings({ makerRatioCutoff: Number(event.target.value) / 100 }),
								className: "mt-2 w-full"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "mt-4 block text-sm",
						children: [
							"Hide at score",
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "mt-1 block font-mono text-xs text-subtle",
								children: [settings.mmSuppressScore, " and above is treated as a market maker"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "range",
								min: 40,
								max: 100,
								value: settings.mmSuppressScore,
								onChange: (event) => updateSettings({ mmSuppressScore: Number(event.target.value) }),
								className: "mt-2 w-full"
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-line bg-surface p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-sm font-medium",
						children: "Manual blacklist"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-subtle",
						children: "Known maker wallets. Stored only on this device."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "mt-3 flex gap-2",
						onSubmit: (event) => {
							event.preventDefault();
							const wallet = draftWallet.trim();
							if (!isWallet(wallet)) {
								toast.error("Paste a full Solana address.");
								return;
							}
							if (settings.blacklist.includes(wallet)) {
								setDraftWallet("");
								return;
							}
							updateSettings({ blacklist: [wallet, ...settings.blacklist] });
							setDraftWallet("");
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: draftWallet,
							onChange: (event) => setDraftWallet(event.target.value),
							placeholder: "Wallet address",
							className: "h-11 min-w-0 flex-1 rounded-sm border border-line bg-bg px-3 font-mono text-xs outline-none focus-visible:border-line-strong"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							className: "h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg",
							children: "Block"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "mt-3 flex flex-col gap-2",
						children: settings.blacklist.length ? settings.blacklist.map((wallet) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-center justify-between gap-3 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-xs",
								children: shortWallet(wallet)
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "h-11 px-2 text-sm text-muted",
								onClick: () => updateSettings({ blacklist: settings.blacklist.filter((item) => item !== wallet) }),
								children: "Remove"
							})]
						}, wallet)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
							className: "text-sm text-subtle",
							children: "No wallets blocked."
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-line bg-surface p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-sm font-medium",
						children: "Telegram alerts"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-subtle",
						children: "Optional. The bot token stays in this browser and is sent only when an alert fires. Use a numeric chat id."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "mt-4 flex items-center justify-between gap-3 text-sm",
						children: ["Send alerts", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: settings.telegramEnabled,
							onChange: (event) => updateSettings({ telegramEnabled: event.target.checked }),
							className: "size-4"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "mt-3 block text-sm",
						children: ["Bot token", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: settings.telegramToken,
							onChange: (event) => updateSettings({ telegramToken: event.target.value.trim() }),
							autoComplete: "off",
							spellCheck: false,
							className: "mt-1 h-11 w-full rounded-sm border border-line bg-bg px-3 font-mono text-xs outline-none"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "mt-3 block text-sm",
						children: ["Chat id", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: settings.telegramChatId,
							onChange: (event) => updateSettings({ telegramChatId: event.target.value.trim() }),
							placeholder: "123456789",
							className: "mt-1 h-11 w-full rounded-sm border border-line bg-bg px-3 font-mono text-xs outline-none"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: testing,
						onClick: () => {
							setTesting(true);
							sendTelegram({ data: {
								token: settings.telegramToken,
								chatId: settings.telegramChatId,
								text: "Sounding test. Whale alerts will arrive here."
							} }).then((result) => {
								if (result.ok) toast.message("Test message sent.");
								else toast.error(result.error || "Telegram rejected the message.");
							}).catch(() => toast.error("Check the bot token and chat id.")).finally(() => setTesting(false));
						},
						className: "mt-3 h-11 rounded-sm border border-line px-4 text-sm disabled:opacity-40",
						children: testing ? "Sending…" : "Send test"
					})
				]
			})
		]
	});
}
function Field({ label, value, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "block text-sm",
		children: [label, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			type: "number",
			min: 1,
			value,
			onChange: (event) => {
				const next = Number(event.target.value);
				if (Number.isFinite(next) && next > 0) onChange(next);
			},
			className: "mt-1 h-11 w-full rounded-sm border border-line bg-bg px-3 font-mono text-sm outline-none"
		})]
	});
}
var SplitComponent = function SettingsRoute() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SettingsPage, {}) });
};
//#endregion
export { SplitComponent as component };
