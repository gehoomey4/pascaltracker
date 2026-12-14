import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/components/settings-page";
import { Shell } from "@/components/shell";

export const Route = createFileRoute("/settings")({
  component: function SettingsRoute() {
    return (
      <Shell>
        <SettingsPage />
      </Shell>
    );
  },
});
