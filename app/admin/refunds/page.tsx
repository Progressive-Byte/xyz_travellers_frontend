import { AdminRouteGate } from "@/components/admin/AdminRouteGate";
import { AdminShell } from "@/components/admin/AdminShell";
import { RefundRequestsWorkspace } from "@/components/refunds/RefundRequestsWorkspace";

export default function AdminRefundsRoute() {
  return (
    <AdminRouteGate>
      <AdminShell badge="Admin Operations">
        <RefundRequestsWorkspace portal="admin" />
      </AdminShell>
    </AdminRouteGate>
  );
}
