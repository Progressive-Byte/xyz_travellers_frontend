"use client";

import React, { useEffect, useState } from "react";
import { RefundStatusPill } from "@/components/refunds/RefundStatusPill";
import { ApiError } from "@/lib/api";
import {
  createGuestRefundRequest,
  getGuestRefundRequests,
  getRefundReasonLabel,
  refundReasons,
  type RefundRequest,
} from "@/lib/refunds";

type GuestRefundSectionProps = {
  token: string;
  bookingId: string;
  amount: number;
  currency: string;
};

const fieldClassName =
  "mt-2 w-full rounded-[18px] border border-border bg-card px-4 py-3 text-[14px] text-text-primary shadow-soft outline-none transition-all duration-200 placeholder:text-text-secondary/70 focus:border-text-primary/15 focus:shadow-medium";

const formatCurrency = (value: number, currency: string) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);

const statusCopy = {
  pending: "Your host will return the money and confirm it here.",
  host_returned: "Your host says the money was sent. Our team is verifying it before closing the refund.",
  refunded: "Your refund was verified and completed.",
  rejected: "This refund request was declined. You can send a new request if something changed.",
};

export const GuestRefundSection: React.FC<GuestRefundSectionProps> = ({
  token,
  bookingId,
  amount,
  currency,
}) => {
  const [request, setRequest] = useState<RefundRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [reasonCode, setReasonCode] = useState("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isActive = true;

    const loadRequest = async () => {
      setIsLoading(true);
      setLoadError("");

      try {
        const result = await getGuestRefundRequests(token, { bookingId });

        if (isActive) {
          setRequest(result.items[0] ?? null);
        }
      } catch {
        if (isActive) {
          setLoadError("We couldn't load the refund status right now.");
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void loadRequest();

    return () => {
      isActive = false;
    };
  }, [bookingId, retryKey, token]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!reasonCode) {
      setError("Choose a reason for the refund.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      setRequest(await createGuestRefundRequest(token, { bookingId, reasonCode, details }));
      setReasonCode("");
      setDetails("");
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Unable to send this refund request right now.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const canRequest = !request || request.status === "rejected";

  return (
    <section className="surface-card rounded-panel p-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-text-secondary">
        Refund
      </p>

      {isLoading ? (
        <div className="mt-4 h-24 animate-pulse rounded-[18px] bg-surface" />
      ) : loadError ? (
        <>
          <p className="mt-3 text-[13px] text-[var(--color-danger,#b42318)]">{loadError}</p>
          <button
            type="button"
            onClick={() => setRetryKey((current) => current + 1)}
            className="mt-3 inline-flex rounded-full border border-border bg-white px-4 py-2 text-[13px] font-semibold text-text-primary shadow-soft"
          >
            Retry
          </button>
        </>
      ) : (
        <>
          {request ? (
            <div className="mt-4 space-y-3">
              <RefundStatusPill status={request.status} />
              <p className="text-[14px] leading-6 text-text-secondary">{statusCopy[request.status]}</p>
              <dl className="space-y-2 rounded-[18px] border border-border bg-card px-4 py-3 text-[14px]">
                {[
                  ["Amount", formatCurrency(request.amount ?? amount, request.currency)],
                  ["Reason", getRefundReasonLabel(request.reasonCode)],
                  ["Host reference", request.hostReturnReference],
                  ["Admin note", request.reviewNotes],
                ]
                  .filter(([, value]) => value)
                  .map(([label, value]) => (
                    <div key={label} className="flex items-start justify-between gap-3">
                      <dt className="text-text-secondary">{label}</dt>
                      <dd className="min-w-0 break-words text-right font-semibold text-text-primary">
                        {value}
                      </dd>
                    </div>
                  ))}
              </dl>
            </div>
          ) : null}

          {canRequest ? (
            <form onSubmit={handleSubmit} className="mt-4">
              <h2 className="font-sora text-[22px] font-bold tracking-[-0.04em] text-text-primary">
                {request ? "Request again" : "Request a refund"}
              </h2>
              <p className="mt-2 text-[14px] leading-6 text-text-secondary">
                You are asking for the full {formatCurrency(amount, currency)} back. If it is approved,
                this booking ends.
              </p>

              <label className="mt-4 block text-[13px] font-semibold text-text-primary">
                Reason
                <select
                  value={reasonCode}
                  onChange={(event) => {
                    setReasonCode(event.target.value);
                    setError("");
                  }}
                  className={fieldClassName}
                >
                  <option value="">Choose a reason</option>
                  {refundReasons.map((reason) => (
                    <option key={reason.value} value={reason.value}>
                      {reason.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="mt-4 block text-[13px] font-semibold text-text-primary">
                Where should we send the money?
                <textarea
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="bKash or bank account number, plus anything the host should know"
                  className={fieldClassName}
                />
              </label>

              {error ? (
                <p role="alert" className="mt-3 text-[13px] text-[var(--color-danger,#b42318)]">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-primary px-4 py-3 text-[14px] font-semibold text-text-primary shadow-glow transition-all duration-200 hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? "Sending request..." : "Request refund"}
              </button>
            </form>
          ) : null}
        </>
      )}
    </section>
  );
};
