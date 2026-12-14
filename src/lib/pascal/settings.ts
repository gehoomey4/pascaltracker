import type { Settings, WindowId } from "./types";
import { isWallet } from "./engine";

export const WINDOWS: { id: WindowId; ms: number; label: string }[] = [
  { id: "5m", ms: 5 * 60 * 1000, label: "5 minutes" },
  { id: "15m", ms: 15 * 60 * 1000, label: "15 minutes" },
  { id: "1h", ms: 60 * 60 * 1000, label: "1 hour" },
  { id: "4h", ms: 4 * 60 * 60 * 1000, label: "4 hours" },
  { id: "12h", ms: 12 * 60 * 60 * 1000, label: "12 hours" },
  { id: "1d", ms: 24 * 60 * 60 * 1000, label: "1 day" },
  { id: "2d", ms: 2 * 24 * 60 * 60 * 1000, label: "2 days" },
];

export const CLUSTER_WINDOWS = WINDOWS.filter((item) =>
  item.id === "5m" || item.id === "15m" || item.id === "1h" || item.id === "4h",
);

export const DEFAULT_SETTINGS: Settings = {
  windowId: "2d",
  windowMs: 2 * 24 * 60 * 60 * 1000,
  mode: "notional",
  minContracts: 500,
  minNotional: 500,
  makerRatioCutoff: 0.75,
  mmSuppressScore: 70,
  hideMakers: true,
  blacklist: [],
  telegramEnabled: false,
  telegramToken: "",
  telegramChatId: "",
  clusterWindowId: "2d",
  clusterWindowMs: 2 * 24 * 60 * 60 * 1000,
  clusterMinWallets: 2,
  clusterMinNotional: 500,
};

const KEY = "sounding.settings.v2";
const LEGACY_KEY = "sounding.settings.v1";

export function windowMsFor(id: WindowId): number {
  return WINDOWS.find((item) => item.id === id)?.ms ?? DEFAULT_SETTINGS.windowMs;
}

export function loadSettings(): Settings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const stored = readRaw(KEY);
    const legacy = stored ? null : readRaw(LEGACY_KEY);
    const parsed = (stored ?? {}) as Partial<Settings>;
    const carry = (stored ?? legacy ?? {}) as Partial<Settings>;
    const windowId =
      stored && WINDOWS.some((item) => item.id === parsed.windowId)
        ? (parsed.windowId as WindowId)
        : DEFAULT_SETTINGS.windowId;
    const minNotional = stored
      ? clampNum(parsed.minNotional, 50, 5_000_000, DEFAULT_SETTINGS.minNotional)
      : DEFAULT_SETTINGS.minNotional;
    const makerRatioCutoff = clampNum(carry.makerRatioCutoff, 0.5, 0.95, DEFAULT_SETTINGS.makerRatioCutoff);
    const mmSuppressScore = clampNum(carry.mmSuppressScore, 40, 100, DEFAULT_SETTINGS.mmSuppressScore);
    const blacklist = Array.isArray(carry.blacklist)
      ? carry.blacklist.filter((item) => typeof item === "string" && isWallet(item))
      : [];
    const clusterMinWallets = stored
      ? Math.round(clampNum(parsed.clusterMinWallets, 2, 6, DEFAULT_SETTINGS.clusterMinWallets))
      : DEFAULT_SETTINGS.clusterMinWallets;
    return {
      windowId,
      windowMs: windowMsFor(windowId),
      mode: "notional",
      minContracts: DEFAULT_SETTINGS.minContracts,
      minNotional,
      makerRatioCutoff,
      mmSuppressScore,
      hideMakers: carry.hideMakers !== false,
      blacklist,
      telegramEnabled: carry.telegramEnabled === true,
      telegramToken: typeof carry.telegramToken === "string" ? carry.telegramToken.slice(0, 120) : "",
      telegramChatId: typeof carry.telegramChatId === "string" ? carry.telegramChatId.slice(0, 64) : "",
      clusterWindowId: windowId,
      clusterWindowMs: windowMsFor(windowId),
      clusterMinWallets,
      clusterMinNotional: minNotional,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Settings) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(settings));
}

function readRaw(key: string): Partial<Settings> | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  const parsed = JSON.parse(raw) as Partial<Settings>;
  return parsed && typeof parsed === "object" ? parsed : null;
}

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}
