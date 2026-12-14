import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { CircleHelp, Radio, Settings, Sun, Moon, Waves } from "lucide-react";
import { cn } from "@/lib/cn";
import { useDesk } from "@/lib/pascal/desk-store";
import { toggleTheme } from "@/lib/theme";
import type { DeskPhase } from "@/lib/pascal/types";

const NAV = [
  { to: "/", label: "Tape", icon: Waves },
  { to: "/about", label: "About", icon: CircleHelp },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

function XMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117z"
      />
    </svg>
  );
}

function XProfileLink({ compact = false }: { compact?: boolean }) {
  return (
    <a
      href="https://x.com/Esi_EVM"
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-11 items-center gap-1.5 rounded-sm px-2 text-sm text-muted hover:bg-surface hover:text-fg"
      aria-label="@Esi_EVM on X"
    >
      <XMark />
      <span className={compact ? "hidden sm:inline" : undefined}>@Esi_EVM</span>
    </a>
  );
}
function phaseCopy(phase: DeskPhase): string {
  switch (phase) {
    case "live":
      return "Live";
    case "scanning":
      return "Scanning";
    case "reconnecting":
      return "Reconnecting";
    case "offline":
      return "Offline";
    default:
      return "Starting";
  }
}

export function Shell({ children }: { children: React.ReactNode }) {
  const boot = useDesk((state) => state.boot);
  const phase = useDesk((state) => state.phase);
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  useEffect(() => {
    boot();
  }, [boot]);

  return (
    <div className="min-h-dvh bg-bg text-fg">
      <div className="border-b border-line bg-surface">
        <img
          src="/team-banner.jpg"
          alt="The Pascal team"
          width={1600}
          height={535}
          className="h-32 w-full object-cover object-center sm:h-40 md:h-52"
        />
      </div>
      <header className="sticky top-0 z-30 border-b border-line bg-bg">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <Link to="/" className="brand flex min-w-0 items-center gap-2.5">
            <span className="logo-mark" aria-hidden="true">
              <img src="/logo-closed.png" alt="" width={36} height={36} className="logo-base" />
              <img src="/logo-face.png" alt="" width={36} height={36} className="logo-face" />
            </span>
            <span className="truncate text-sm font-semibold tracking-tight">Pascal Tracker</span>
          </Link>
          <nav className="ml-4 hidden items-center gap-1 md:flex">
            {NAV.map((item) => {
              const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "inline-flex h-14 items-center border-b-2 px-3 text-sm",
                    active ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <XProfileLink compact />
            <button
              type="button"
              onClick={toggleTheme}
              className="grid size-11 place-items-center rounded-sm text-muted hover:bg-surface hover:text-fg"
              aria-label="Toggle light and dark mode"
            >
              <Sun size={16} strokeWidth={1.75} className="theme-sun" />
              <Moon size={16} strokeWidth={1.75} className="theme-moon" />
            </button>
            <div className="flex items-center gap-2 rounded-sm bg-surface px-2.5 py-1.5 text-xs">
              <Radio
                size={14}
                className={phase === "live" ? "text-bid" : phase === "reconnecting" ? "text-warn" : "text-subtle"}
                strokeWidth={1.75}
              />
              <span>{phaseCopy(phase)}</span>
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-5">{children}</main>
      <footer className="mx-auto flex max-w-6xl px-4 pb-24 md:pb-8">
        <XProfileLink />
      </footer>
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg md:hidden">
        <div className="grid grid-cols-3">
          {NAV.map((item) => {
            const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex h-14 flex-col items-center justify-center gap-1 text-xs",
                  active ? "text-accent" : "text-subtle",
                )}
              >
                <Icon size={16} strokeWidth={1.75} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
