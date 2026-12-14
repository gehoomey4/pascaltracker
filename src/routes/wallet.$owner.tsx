import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/shell";
import { WalletPage } from "@/components/wallet-page";

export const Route = createFileRoute("/wallet/$owner")({
  component: function WalletRoute() {
    const { owner } = Route.useParams();
    return (
      <Shell>
        <WalletPage owner={owner} />
      </Shell>
    );
  },
});
