import { apiRequest } from "@/lib/api";

type UnknownRecord = Record<string, unknown>;

const asRecord = (value: unknown): UnknownRecord =>
  value && typeof value === "object" ? (value as UnknownRecord) : {};
const asString = (value: unknown) => (typeof value === "string" ? value : "");
const asOptionalString = (value: unknown) => (typeof value === "string" ? value : null);
const asNumber = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

export type RefundRequestStatus = "pending" | "host_returned" | "refunded" | "rejected";

export type RefundContact = {
  fullName: string;
  email: string;
  phone: string;
};

export type RefundRequest = {
  id: string;
  reservationId: string;
  reasonCode: string;
  details: string;
  amount: number | null;
  currency: string;
  status: RefundRequestStatus;
  hostReturnReference: string;
  hostReturnedAt: string | null;
  reviewNotes: string;
  reviewedAt: string | null;
  propertyName: string;
  unitName: string;
  checkInDate: string;
  checkOutDate: string;
  guest: RefundContact;
  host: RefundContact;
  createdAt: string | null;
};

export type RefundRequestPage = {
  items: RefundRequest[];
  page: number;
  total: number;
  hasNextPage: boolean;
};

export type RefundRequestFilters = {
  status?: RefundRequestStatus;
  bookingId?: string;
  page?: number;
};

export const refundReasons = [
  { value: "travel_plans_changed", label: "My travel plans changed" },
  { value: "property_not_as_described", label: "Property is not as described" },
  { value: "host_unavailable", label: "Host cannot provide the stay" },
  { value: "payment_mistake", label: "I paid by mistake" },
  { value: "other", label: "Other" },
];

export const getRefundReasonLabel = (reasonCode: string) =>
  refundReasons.find((reason) => reason.value === reasonCode)?.label ??
  (reasonCode.replace(/_/g, " ") || "Not provided");

const authHeaders = (token: string) => ({ Authorization: `Bearer ${token}` });

const normalizeStatus = (value: unknown): RefundRequestStatus => {
  switch (value) {
    case "host_returned":
    case "refunded":
    case "rejected":
      return value;
    default:
      return "pending";
  }
};

const normalizeContact = (payload: unknown): RefundContact => {
  const source = asRecord(payload);

  return {
    fullName: `${asString(source.firstName)} ${asString(source.lastName)}`.trim(),
    email: asString(source.email),
    phone: asString(source.phone),
  };
};

const normalizeRefundRequest = (payload: unknown): RefundRequest => {
  const source = asRecord(payload);
  const booking = asRecord(source.booking);

  return {
    id: asString(source.id),
    reservationId: asString(source.reservationId),
    reasonCode: asString(source.reasonCode),
    details: asString(source.details),
    amount: asNumber(source.requestedAmount),
    currency: asString(source.currency) || "BDT",
    status: normalizeStatus(source.status),
    hostReturnReference: asString(source.hostReturnReference),
    hostReturnedAt: asOptionalString(source.hostReturnedAt),
    reviewNotes: asString(source.reviewNotes),
    reviewedAt: asOptionalString(source.reviewedAt),
    propertyName: asString(booking.propertyName),
    unitName: asString(booking.unitName),
    checkInDate: asString(booking.checkInDate),
    checkOutDate: asString(booking.checkOutDate),
    guest: normalizeContact(source.guest),
    host: normalizeContact(source.host),
    createdAt: asOptionalString(source.createdAt),
  };
};

const listRefundRequests = async (
  path: string,
  token: string,
  { status, bookingId, page }: RefundRequestFilters,
): Promise<RefundRequestPage> => {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (bookingId) params.set("bookingId", bookingId);
  if (page) params.set("page", String(page));

  const query = params.toString();
  const response = asRecord(
    await apiRequest<unknown>(`${path}${query ? `?${query}` : ""}`, {
      method: "GET",
      headers: authHeaders(token),
      cache: "no-store",
    }),
  );

  return {
    items: (Array.isArray(response.items) ? response.items : []).map(normalizeRefundRequest),
    page: asNumber(response.page) ?? 1,
    total: asNumber(response.total) ?? 0,
    hasNextPage: response.hasNextPage === true,
  };
};

export const getGuestRefundRequests = (token: string, filters: RefundRequestFilters = {}) =>
  listRefundRequests("/api/v1/payments/my-refund-requests", token, filters);

export const getHostRefundRequests = (token: string, filters: RefundRequestFilters = {}) =>
  listRefundRequests("/api/v1/host/refund-requests", token, filters);

export const getAdminRefundRequests = (token: string, filters: RefundRequestFilters = {}) =>
  listRefundRequests("/api/v1/admin/refund-requests", token, filters);

export async function createGuestRefundRequest(
  token: string,
  payload: { bookingId: string; reasonCode: string; details: string },
): Promise<RefundRequest> {
  return normalizeRefundRequest(
    await apiRequest<unknown>("/api/v1/payments/refund-request", {
      method: "POST",
      headers: authHeaders(token),
      body: { ...payload, details: payload.details.trim() || undefined },
    }),
  );
}

export async function confirmHostRefundReturn(
  token: string,
  refundRequestId: string,
  paymentReference: string,
): Promise<RefundRequest> {
  return normalizeRefundRequest(
    await apiRequest<unknown>(`/api/v1/host/refund-requests/${refundRequestId}/confirm-return`, {
      method: "PATCH",
      headers: authHeaders(token),
      body: { paymentReference: paymentReference.trim() },
    }),
  );
}

export async function reviewAdminRefundRequest(
  token: string,
  refundRequestId: string,
  payload: { status: "refunded" | "rejected"; reason: string },
): Promise<RefundRequest> {
  return normalizeRefundRequest(
    await apiRequest<unknown>(`/api/v1/admin/refund-requests/${refundRequestId}/status`, {
      method: "PATCH",
      headers: authHeaders(token),
      body: { status: payload.status, reason: payload.reason.trim() || undefined },
    }),
  );
}
