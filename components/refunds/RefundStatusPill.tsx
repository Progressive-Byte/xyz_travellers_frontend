import type { RefundRequestStatus } from "@/lib/refunds";

const statusMeta: Record<RefundRequestStatus, { label: string; className: string }> = {
  pending: {
    label: "Refund requested",
    className: "border-[rgba(214,167,44,0.24)] bg-[rgba(214,167,44,0.12)] text-[rgb(120,91,41)]",
  },
  host_returned: {
    label: "Returned by host",
    className: "border-[rgba(57,115,230,0.24)] bg-[rgba(57,115,230,0.1)] text-[rgba(44,79,152,1)]",
  },
  refunded: {
    label: "Refunded",
    className: "border-[rgba(35,181,128,0.24)] bg-[rgba(35,181,128,0.12)] text-[rgb(35,92,69)]",
  },
  rejected: {
    label: "Declined",
    className:
      "border-[rgba(180,35,24,0.22)] bg-[rgba(180,35,24,0.1)] text-[var(--color-danger,#b42318)]",
  },
};

export const RefundStatusPill: React.FC<{ status: RefundRequestStatus }> = ({ status }) => (
  <span
    className={`inline-flex w-fit rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${statusMeta[status].className}`}
  >
    {statusMeta[status].label}
  </span>
);
