import { createFileRoute, Link } from "@tanstack/react-router";
import { Shell } from "@/components/shell";

export const Route = createFileRoute("/about")({
  component: function AboutRoute() {
    return (
      <Shell>
        <div className="mx-auto flex max-w-xl flex-col gap-6">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="" width={48} height={48} className="size-12 rounded-md" />
            <div>
              <h1 className="text-2xl font-medium tracking-tight">Pascal Tracker</h1>
              <p className="mt-1 text-sm text-muted">How it works, in short.</p>
            </div>
          </div>

          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="text-sm font-medium">What this is</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Pascal Tracker follows large, one-direction buys on Pascal. It looks for wallets that are taking a side, and it leaves out market makers who buy and sell both ways.
            </p>
          </section>

          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="text-sm font-medium">How to use it</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Watch the live tape. A signal is one wallet buying above the dollar floor, or several wallets each clearing that floor on the same side. Each row shows the holding and whether it is up or down. The full trade history is on Prints. Change the floor or the window in{" "}
              <Link to="/settings" className="text-fg underline">
                Settings
              </Link>
              .
            </p>
          </section>
        </div>
      </Shell>
    );
  },
});
