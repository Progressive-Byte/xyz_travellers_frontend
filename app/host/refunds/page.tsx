import { HostRouteGate } from "@/components/host/HostRouteGate";
import { HostShell } from "@/components/host/HostShell";
import { RefundRequestsWorkspace } from "@/components/refunds/RefundRequestsWorkspace";

export default function HostRefundsRoute() {
  return (
    <HostRouteGate mode="portal">
      <HostShell badge="Operations">
        <RefundRequestsWorkspace portal="host" />
      </HostShell>
    </HostRouteGate>
  );
}
