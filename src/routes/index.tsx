import { createFileRoute } from "@tanstack/react-router";
import { FeedPage } from "@/components/feed-page";
import { Shell } from "@/components/shell";

export const Route = createFileRoute("/")({
  component: function Home() {
    return (
      <Shell>
        <FeedPage />
      </Shell>
    );
  },
});
