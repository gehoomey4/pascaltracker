import { useState } from "react";
import { toast } from "sonner";
import { useDesk } from "@/lib/pascal/desk-store";
import { isWallet } from "@/lib/pascal/engine";
import { shortWallet } from "@/lib/pascal/format";
import { WINDOWS } from "@/lib/pascal/settings";
import { sendTelegram } from "@/lib/pascal/persist";
import type { WindowId } from "@/lib/pascal/types";

export function SettingsPage() {
  const settings = useDesk((state) => state.settings);
  const updateSettings = useDesk((state) => state.updateSettings);
  const [draftWallet, setDraftWallet] = useState("");
  const [testing, setTesting] = useState(false);

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-medium tracking-tight">Settings</h1>
        <p className="mt-2 text-sm text-muted">
          Thresholds and the blacklist stay in this browser. Signals themselves are shared so a refresh still has the recent tape.
        </p>
      </div>

      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="text-sm font-medium">Time window</h2>
        <p className="mt-1 text-xs text-subtle">
          Signals only count buys inside this window. The default is the last 2 days.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {WINDOWS.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.label}
              onClick={() => updateSettings({ windowId: item.id as WindowId })}
              className={
                settings.windowId === item.id
                  ? "h-11 rounded-sm bg-accent text-sm font-medium text-accent-fg"
                  : "h-11 rounded-sm border border-line text-sm text-muted"
              }
            >
              {item.id}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="text-sm font-medium">Minimum buy</h2>
        <p className="mt-1 text-xs text-subtle">
          A wallet counts only when its buys in one market clear this dollar amount. $500 and $1,000 are the usual floors.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[500, 1000].map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => updateSettings({ minNotional: amount })}
              className={
                settings.minNotional === amount
                  ? "h-11 rounded-sm bg-accent text-sm font-medium text-accent-fg"
                  : "h-11 rounded-sm border border-line text-sm text-muted"
              }
            >
              ${amount.toLocaleString("en-US")}
            </button>
          ))}
        </div>
        <div className="mt-3">
          <Field
            label="Minimum dollars per wallet"
            value={settings.minNotional}
            onChange={(minNotional) => updateSettings({ minNotional })}
          />
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="text-sm font-medium">Multi-wallet signals</h2>
        <p className="mt-1 text-xs text-subtle">
          When at least this many wallets each clear the same dollar floor on one side of a market, they show as one signal. Same window. Market makers stay out.
        </p>
        <p className="mt-3 text-xs text-subtle">Wallets</p>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {[2, 3, 4, 5].map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => updateSettings({ clusterMinWallets: count })}
              className={
                settings.clusterMinWallets === count
                  ? "h-11 rounded-sm bg-accent text-sm font-medium text-accent-fg"
                  : "h-11 rounded-sm border border-line text-sm text-muted"
              }
            >
              {count}+
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="text-sm font-medium">Market makers</h2>
        <p className="mt-1 text-xs text-subtle">
          Wallets with a high maker share plus low net exposure, or two-sided trading in the same market, are hidden.
          One-sided maker-heavy wallets stay visible, marked down.
        </p>
        <label className="mt-4 flex items-center justify-between gap-3 text-sm">
          Hide market makers
          <input
            type="checkbox"
            checked={settings.hideMakers}
            onChange={(event) => updateSettings({ hideMakers: event.target.checked })}
            className="size-4 accent-bid"
          />
        </label>
        <label className="mt-4 block text-sm">
          Maker-share cutoff
          <span className="mt-1 block font-mono text-xs text-subtle">
            {Math.round(settings.makerRatioCutoff * 100)}% of volume as maker
          </span>
          <input
            type="range"
            min={50}
            max={95}
            value={Math.round(settings.makerRatioCutoff * 100)}
            onChange={(event) => updateSettings({ makerRatioCutoff: Number(event.target.value) / 100 })}
            className="mt-2 w-full"
          />
        </label>
        <label className="mt-4 block text-sm">
          Hide at score
          <span className="mt-1 block font-mono text-xs text-subtle">
            {settings.mmSuppressScore} and above is treated as a market maker
          </span>
          <input
            type="range"
            min={40}
            max={100}
            value={settings.mmSuppressScore}
            onChange={(event) => updateSettings({ mmSuppressScore: Number(event.target.value) })}
            className="mt-2 w-full"
          />
        </label>
      </section>

      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="text-sm font-medium">Manual blacklist</h2>
        <p className="mt-1 text-xs text-subtle">Known maker wallets. Stored only on this device.</p>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(event) => {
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
          }}
        >
          <input
            value={draftWallet}
            onChange={(event) => setDraftWallet(event.target.value)}
            placeholder="Wallet address"
            className="h-11 min-w-0 flex-1 rounded-sm border border-line bg-bg px-3 font-mono text-xs outline-none focus-visible:border-line-strong"
          />
          <button type="submit" className="h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg">
            Block
          </button>
        </form>
        <ul className="mt-3 flex flex-col gap-2">
          {settings.blacklist.length ? (
            settings.blacklist.map((wallet) => (
              <li key={wallet} className="flex items-center justify-between gap-3 text-sm">
                <span className="font-mono text-xs">{shortWallet(wallet)}</span>
                <button
                  type="button"
                  className="h-11 px-2 text-sm text-muted"
                  onClick={() =>
                    updateSettings({ blacklist: settings.blacklist.filter((item) => item !== wallet) })
                  }
                >
                  Remove
                </button>
              </li>
            ))
          ) : (
            <li className="text-sm text-subtle">No wallets blocked.</li>
          )}
        </ul>
      </section>

      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="text-sm font-medium">Telegram alerts</h2>
        <p className="mt-1 text-xs text-subtle">
          Optional. The bot token stays in this browser and is sent only when an alert fires. Use a numeric chat id.
        </p>
        <label className="mt-4 flex items-center justify-between gap-3 text-sm">
          Send alerts
          <input
            type="checkbox"
            checked={settings.telegramEnabled}
            onChange={(event) => updateSettings({ telegramEnabled: event.target.checked })}
            className="size-4"
          />
        </label>
        <label className="mt-3 block text-sm">
          Bot token
          <input
            value={settings.telegramToken}
            onChange={(event) => updateSettings({ telegramToken: event.target.value.trim() })}
            autoComplete="off"
            spellCheck={false}
            className="mt-1 h-11 w-full rounded-sm border border-line bg-bg px-3 font-mono text-xs outline-none"
          />
        </label>
        <label className="mt-3 block text-sm">
          Chat id
          <input
            value={settings.telegramChatId}
            onChange={(event) => updateSettings({ telegramChatId: event.target.value.trim() })}
            placeholder="123456789"
            className="mt-1 h-11 w-full rounded-sm border border-line bg-bg px-3 font-mono text-xs outline-none"
          />
        </label>
        <button
          type="button"
          disabled={testing}
          onClick={() => {
            setTesting(true);
            void sendTelegram({
              data: {
                token: settings.telegramToken,
                chatId: settings.telegramChatId,
                text: "Pascal Tracker test. Whale alerts will arrive here.",
              },
            })
              .then((result) => {
                if (result.ok) toast.message("Test message sent.");
                else toast.error(result.error || "Telegram rejected the message.");
              })
              .catch(() => toast.error("Check the bot token and chat id."))
              .finally(() => setTesting(false));
          }}
          className="mt-3 h-11 rounded-sm border border-line px-4 text-sm disabled:opacity-40"
        >
          {testing ? "Sending…" : "Send test"}
        </button>
      </section>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block text-sm">
      {label}
      <input
        type="number"
        min={1}
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next) && next > 0) onChange(next);
        }}
        className="mt-1 h-11 w-full rounded-sm border border-line bg-bg px-3 font-mono text-sm outline-none"
      />
    </label>
  );
}
