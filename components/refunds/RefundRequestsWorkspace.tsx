"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { RefundStatusPill } from "@/components/refunds/RefundStatusPill";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import {
  confirmHostRefundReturn,
  getAdminRefundRequests,
  getHostRefundRequests,
  getRefundReasonLabel,
  reviewAdminRefundRequest,
  type RefundContact,
  type RefundRequest,
  type RefundRequestPage,
  type RefundRequestStatus,
} from "@/lib/refunds";

type RefundPortal = "host" | "admin";

const filters: Array<{ label: string; value: RefundRequestStatus | "all" }> = [
  { label: "All", value: "all" },
  { label: "Requested", value: "pending" },
  { label: "Returned by host", value: "host_returned" },
  { label: "Refunded", value: "refunded" },
  { label: "Declined", value: "rejected" },
];

const secondaryButton =
  "inline-flex items-center justify-center rounded-[18px] border border-border bg-white px-4 py-3 text-[14px] font-semibold text-text-primary shadow-soft transition-all duration-200 hover:border-text-primary/20 hover:shadow-medium disabled:cursor-not-allowed disabled:opacity-60";
const primaryButton =
  "inline-flex items-center justify-center rounded-[18px] bg-primary px-4 py-3 text-[14px] font-semibold text-text-primary shadow-glow transition-all duration-200 hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70";

const formatDate = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-BD", { day: "numeric", month: "short", year: "numeric" })
    : "Not available";

const formatCurrency = (value: number | null, currency: string) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value ?? 0);

const Detail: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="min-w-0">
    <dt className="text-[11px] font-semibold uppercase tracking-[0.18em] text-text-secondary">{label}</dt>
    <dd className="mt-1 whitespace-pre-line break-words text-[14px] leading-6 text-text-primary">
      {children}
    </dd>
  </div>
);

const contactText = (contact: RefundContact) =>
  [contact.fullName || "Name unavailable", contact.phone || contact.email].filter(Boolean).join("\n");

const RefundRequestCard: React.FC<{
  portal: RefundPortal;
  token: string;
  request: RefundRequest;
  onUpdated: () => void;
}> = ({ portal, token, request, onUpdated }) => {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canConfirmReturn = portal === "host" && request.status === "pending";
  const canReject = portal === "admin" && request.status === "pending";
  const canComplete = portal === "admin" && request.status === "host_returned";

  const submit = async (action: () => Promise<unknown>, missingNoteMessage?: string) => {
    if (missingNoteMessage && !note.trim()) {
      setError(missingNoteMessage);
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      await action();
      onUpdated();
    } catch (requestError) {
      setError(
        requestError instanceof ApiError ? requestError.message : "We couldn't update this refund right now.",
      );
      setIsSubmitting(false);
    }
  };

  return (
    <article className="rounded-[24px] border border-border-light bg-card p-5 shadow-soft">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-[16px] font-semibold text-text-primary">
            {request.propertyName || "Property unavailable"}
          </h3>
          <p className="mt-1 text-[13px] text-text-secondary">
            {[request.unitName, `${formatDate(request.checkInDate)} to ${formatDate(request.checkOutDate)}`]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-sora text-[20px] font-bold text-text-primary">
            {formatCurrency(request.amount, request.currency)}
          </p>
          <RefundStatusPill status={request.status} />
        </div>
      </div>

      <dl className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Detail label="Guest">{contactText(request.guest)}</Detail>
        {portal === "admin" ? <Detail label="Host">{contactText(request.host)}</Detail> : null}
        <Detail label="Reason">{getRefundReasonLabel(request.reasonCode)}</Detail>
        <Detail label="Requested">{formatDate(request.createdAt)}</Detail>
        {request.details ? <Detail label="Guest note">{request.details}</Detail> : null}
        {request.hostReturnReference ? (
          <Detail label="Return reference">
            {`${request.hostReturnReference}\n${formatDate(request.hostReturnedAt)}`}
          </Detail>
        ) : null}
        {request.reviewNotes ? <Detail label="Admin note">{request.reviewNotes}</Detail> : null}
      </dl>

      {canConfirmReturn || canReject || canComplete ? (
        <div className="mt-5 border-t border-border-light pt-5">
          <p className="text-[14px] leading-6 text-text-secondary">
            {canConfirmReturn
              ? "Send the money to the guest first, then add the payment reference. Confirming lowers your earnings and cannot be undone."
              : canReject
                ? "Waiting for the host to return the money. You can decline the request instead."
                : "Check with the guest that the money arrived. Completing this ends the booking and releases its dates."}
          </p>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                setError("");
              }}
              maxLength={canConfirmReturn ? 200 : 1000}
              aria-label={canConfirmReturn ? "Payment reference" : "Note"}
              placeholder={
                canConfirmReturn
                  ? "bKash or bank transaction ID"
                  : canReject
                    ? "Reason for declining"
                    : "Optional note"
              }
              className="w-full rounded-[18px] border border-border bg-white px-4 py-3 text-[14px] text-text-primary shadow-soft outline-none transition-all duration-200 placeholder:text-text-secondary/70 focus:border-text-primary/15 focus:shadow-medium"
            />

            {canConfirmReturn ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() =>
                  void submit(
                    () => confirmHostRefundReturn(token, request.id, note),
                    "Add the payment reference first.",
                  )
                }
                className={`${primaryButton} shrink-0`}
              >
                {isSubmitting ? "Saving..." : "Confirm money returned"}
              </button>
            ) : null}
            {canReject ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() =>
                  void submit(
                    () => reviewAdminRefundRequest(token, request.id, { status: "rejected", reason: note }),
                    "Add a reason before declining.",
                  )
                }
                className={`${secondaryButton} shrink-0`}
              >
                {isSubmitting ? "Saving..." : "Decline request"}
              </button>
            ) : null}
            {canComplete ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() =>
                  void submit(() =>
                    reviewAdminRefundRequest(token, request.id, { status: "refunded", reason: note }),
                  )
                }
                className={`${primaryButton} shrink-0`}
              >
                {isSubmitting ? "Saving..." : "Mark refunded"}
              </button>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="mt-3 text-[13px] text-[var(--color-danger,#b42318)]">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}

      <Link
        href={
          portal === "admin"
            ? `/admin/bookings/${request.reservationId}`
            : `/host/reservations/${request.reservationId}`
        }
        className="mt-5 inline-flex text-[13px] font-semibold text-text-primary underline underline-offset-4"
      >
        {portal === "admin" ? "Open booking" : "Open reservation"}
      </Link>
    </article>
  );
};

export const RefundRequestsWorkspace: React.FC<{ portal: RefundPortal }> = ({ portal }) => {
  const { token } = useAuth();
  const [filter, setFilter] = useState<RefundRequestStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<RefundRequestPage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!token) {
      return;
    }

    let isActive = true;

    const loadRequests = async () => {
      setIsLoading(true);
      setError("");

      try {
        const load = portal === "admin" ? getAdminRefundRequests : getHostRefundRequests;
        const result = await load(token, { status: filter === "all" ? undefined : filter, page });

        if (!isActive) {
          return;
        }

        // The last item of a page can leave the current filter after an action.
        if (!result.items.length && page > 1) {
          setPage(page - 1);
          return;
        }

        setData(result);
      } catch (requestError) {
        if (isActive) {
          setError(
            requestError instanceof ApiError
              ? requestError.message
              : "We couldn't load refund requests right now.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void loadRequests();

    return () => {
      isActive = false;
    };
  }, [filter, page, portal, reloadKey, token]);

  const reload = () => setReloadKey((current) => current + 1);

  return (
    <section className="surface-card rounded-[28px] p-5 sm:p-6">
      <div className="flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={filter === item.value}
            onClick={() => {
              setFilter(item.value);
              setPage(1);
            }}
            className={`rounded-full px-4 py-2 text-[13px] font-semibold transition-all duration-200 ${
              filter === item.value
                ? "bg-primary text-text-primary shadow-glow"
                : "border border-border bg-card text-text-secondary shadow-soft hover:border-text-primary/15 hover:text-text-primary"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="mt-6">
          <p role="alert" className="text-[14px] text-[var(--color-danger,#b42318)]">{error}</p>
          <button type="button" onClick={reload} className={`${secondaryButton} mt-4`}>
            Retry
          </button>
        </div>
      ) : isLoading && !data ? (
        <div className="mt-6 h-56 animate-pulse rounded-[24px] bg-surface" />
      ) : data?.items.length && token ? (
        <div className={`mt-6 space-y-4 transition-opacity ${isLoading ? "opacity-60" : ""}`}>
          {data.items.map((request) => (
            <RefundRequestCard
              key={`${request.id}-${request.status}`}
              portal={portal}
              token={token}
              request={request}
              onUpdated={reload}
            />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-[24px] border border-dashed border-border bg-card px-5 py-8 text-center">
          <p className="text-[15px] font-semibold text-text-primary">No refund requests here</p>
          <p className="mt-2 text-[14px] leading-6 text-text-secondary">
            Requests appear when a guest asks for a refund on a paid booking.
          </p>
        </div>
      )}

      {data && !error && (page > 1 || data.hasNextPage) ? (
        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={page === 1 || isLoading}
            onClick={() => setPage(page - 1)}
            className={secondaryButton}
          >
            Previous
          </button>
          <span className="text-[13px] text-text-secondary">
            Page {data.page} · {data.total} requests
          </span>
          <button
            type="button"
            disabled={!data.hasNextPage || isLoading}
            onClick={() => setPage(page + 1)}
            className={secondaryButton}
          >
            Next
          </button>
        </div>
      ) : null}
    </section>
  );
};
