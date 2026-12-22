import { apiRequest, resolveApiUrl } from "@/lib/api";
import type { AuthSuccessData } from "@/lib/auth";
import {
  getAdminPropertyApplications as storeGetAdminPropertyApplications,
  getAdminPropertyApplicationDetail as storeGetAdminPropertyApplicationDetail,
  reviewAdminPropertyApplication as storeReviewAdminPropertyApplication,
} from "@/lib/properties-store";

type UnknownRecord = Record<string, unknown>;

const asRecord = (value: unknown): UnknownRecord => (value && typeof value === "object" ? (value as UnknownRecord) : {});
const asString = (value: unknown) => (typeof value === "string" ? value : "");
const asOptionalString = (value: unknown) => (typeof value === "string" ? value : null);
const asArray = (value: unknown) => (Array.isArray(value) ? value : []);
const asBoolean = (value: unknown) => {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return value === 1;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "true" || normalized === "1" || normalized === "yes";
  }

  return false;
};

const asNumber = (value: unknown) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();

    if (!trimmed) {
      return null;
    }

    const parsed = Number(trimmed);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
};

const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
});

export type AdminLoginPayload = {
  email: string;
  password: string;
};

export async function loginAdmin(payload: AdminLoginPayload): Promise<AuthSuccessData> {
  return apiRequest<AuthSuccessData>("/api/v1/auth/admin/login", {
    method: "POST",
    body: {
      email: payload.email.toLowerCase().trim(),
      password: payload.password,
    },
  });
}

export type AdminCommissionConfig = {
  defaultCommissionPercent: number | null;
  notes: string;
};

export type UpdateAdminCommissionPayload = {
  defaultCommissionPercent: number;
  notes?: string;
};

const normalizeAdminCommissionConfig = (payload: unknown): AdminCommissionConfig => {
  const source = asRecord(payload);

  return {
    defaultCommissionPercent: asNumber(source.defaultCommissionPercent ?? source.default_commission_percent),
    notes: asString(source.notes),
  };
};

export async function getAdminCommission(token: string): Promise<AdminCommissionConfig> {
  const data = await apiRequest<unknown>("/api/v1/admin/commission", {
    method: "GET",
    headers: authHeaders(token),
    cache: "no-store",
  });

  return normalizeAdminCommissionConfig(data);
}

export async function updateAdminCommission(
  token: string,
  payload: UpdateAdminCommissionPayload,
): Promise<AdminCommissionConfig> {
  const data = await apiRequest<unknown>("/api/v1/admin/commission", {
    method: "PUT",
    headers: authHeaders(token),
    body: {
      defaultCommissionPercent: payload.defaultCommissionPercent,
      notes: payload.notes?.trim() || undefined,
    },
  });

  return normalizeAdminCommissionConfig(data);
}

export type AdminHostApplicationReviewAction = "approve" | "reject";

export type ReviewAdminHostApplicationPayload = {
  action: AdminHostApplicationReviewAction;
  rejectionReason?: string;
};

export type AdminHostApplicationDocument = {
  documentType: string;
  documentFront: string;
  documentBack: string;
};

export type AdminHostApplicationVerification = {
  id: string;
  userId: string;
  documents: AdminHostApplicationDocument[];
  status: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string;
  rejectionReason: string;
};

export type AdminReviewedUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  roles: string[];
  isActive: boolean;
};

export type AdminHostApplicationReviewResult = {
  verification: AdminHostApplicationVerification;
  user: AdminReviewedUser;
};

export type AdminHostApplicationQueueItem = AdminHostApplicationReviewResult;

const normalizeAdminHostApplicationDocument = (payload: unknown): AdminHostApplicationDocument => {
  const source = asRecord(payload);

  return {
    documentType: asString(source.documentType ?? source.type),
    documentFront: resolveApiUrl(asString(source.documentFront ?? source.front)),
    documentBack: resolveApiUrl(asString(source.documentBack ?? source.back)),
  };
};

const normalizeAdminHostApplicationVerification = (payload: unknown): AdminHostApplicationVerification => {
  const source = asRecord(payload);

  return {
    id: asString(source.id),
    userId: asString(source.userId ?? source.user_id),
    documents: asArray(source.documents).map(normalizeAdminHostApplicationDocument),
    status: asString(source.status),
    submittedAt: asOptionalString(source.submittedAt ?? source.submitted_at),
    reviewedAt: asOptionalString(source.reviewedAt ?? source.reviewed_at),
    reviewedBy: asString(source.reviewedBy ?? source.reviewed_by),
    rejectionReason: asString(source.rejectionReason ?? source.rejection_reason),
  };
};

const normalizeAdminReviewedUser = (payload: unknown): AdminReviewedUser => {
  const source = asRecord(payload);

  return {
    id: asString(source.id),
    firstName: asString(source.firstName ?? source.first_name),
    lastName: asString(source.lastName ?? source.last_name),
    email: asString(source.email),
    roles: asArray(source.roles).map((item) => asString(item)).filter(Boolean),
    isActive: asBoolean(source.isActive ?? source.is_active ?? true),
  };
};

const normalizeAdminHostApplicationReviewResult = (payload: unknown): AdminHostApplicationReviewResult => {
  const source = asRecord(payload);

  return {
    verification: normalizeAdminHostApplicationVerification(source.verification),
    user: normalizeAdminReviewedUser(source.user),
  };
};

export async function reviewAdminHostApplication(
  token: string,
  userId: string,
  payload: ReviewAdminHostApplicationPayload,
): Promise<AdminHostApplicationReviewResult> {
  const data = await apiRequest<unknown>(`/api/v1/admin/host-applications/${userId}/review`, {
    method: "PATCH",
    headers: authHeaders(token),
    body: {
      action: payload.action,
      rejectionReason:
        payload.action === "reject" ? payload.rejectionReason?.trim() || undefined : undefined,
    },
  });

  return normalizeAdminHostApplicationReviewResult(data);
}

export async function getAdminHostApplications(token: string): Promise<AdminHostApplicationQueueItem[]> {
  const data = await apiRequest<unknown[]>("/api/v1/admin/host-applications", {
    method: "GET",
    headers: authHeaders(token),
  });

  return data.map(normalizeAdminHostApplicationReviewResult);
}

export type AdminPropertyApplicationReviewAction = "approve" | "reject";

export type ReviewAdminPropertyApplicationPayload = {
  action: AdminPropertyApplicationReviewAction;
  rejectionReason?: string;
};

export type AdminPropertyApplicationHost = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  roles: string[];
  isActive: boolean;
};

export type AdminPropertyApplicationSummary = {
  id: string;
  propertyName: string;
  propertyTypeId: string;
  ownershipType: string;
  status: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  rejectionReason: string;
  city: string;
  country: string;
  host: AdminPropertyApplicationHost;
  unitsCount: number | null;
  hasVerificationDocuments: boolean;
  hasCoverMedia: boolean;
  hasBeenApproved: boolean;
};

export type AdminPropertyApplicationRecord = {
  id: string;
  hostId: string;
  propertyName: string;
  description: string;
  propertyTypeId: string;
  ownershipType: string;
  businessId: string;
  selectedBusinessDocumentIds: string[];
  amenityIds: string[];
  address: string;
  city: string;
  country: string;
  lat: number | null;
  lng: number | null;
  houseRules: string;
  status: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  rejectionReason: string;
  hasBeenApproved: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AdminPropertyApplicationBusinessDocument = {
  id: string;
  documentType: string;
  fileUrl: string;
  storedFileName: string;
  originalFileName: string;
  mimeType: string;
  fileSize: number | null;
  label: string;
  notes: string;
  issuedAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
};

export type AdminPropertyApplicationBusiness = {
  id: string;
  businessName: string;
  registrationNumber: string;
  taxVatNumber: string;
  businessAddress: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  isActive: boolean;
  selectedDocumentIds: string[];
  selectedDocuments: AdminPropertyApplicationBusinessDocument[];
};

export type AdminPropertyApplicationVerificationDocument = {
  documentType: string;
  fileUrl: string;
  storedFileName: string;
  originalFileName: string;
  mimeType: string;
  fileSize: number | null;
};

export type AdminPropertyApplicationVerification = {
  id: string;
  propertyId: string;
  hostId: string;
  notes: string;
  documents: AdminPropertyApplicationVerificationDocument[];
};

export type AdminPropertyApplicationMediaItem = {
  id: string;
  mediaType: string;
  mediaUrl: string;
  storedFileName: string;
  originalFileName: string;
  mimeType: string;
  fileSize: number | null;
  caption: string;
  sortOrder: number | null;
  isCover: boolean;
};

export type AdminPropertyApplicationUnit = {
  id: string;
  unitName: string;
  unitNumber: string;
  unitType: string;
  capacity: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  beds: number | null;
  amenityIds: string[];
  isActive: boolean;
};

export type AdminPropertyApplicationDetail = {
  property: AdminPropertyApplicationRecord;
  host: AdminPropertyApplicationHost;
  business: AdminPropertyApplicationBusiness | null;
  verification: AdminPropertyApplicationVerification | null;
  media: AdminPropertyApplicationMediaItem[];
  units: AdminPropertyApplicationUnit[];
};

export type AdminPropertyApplicationReviewResult = {
  propertyId: string;
  status: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  rejectionReason: string;
  hasBeenApproved: boolean;
};

export type AdminPropertyApplicationUpdateResult = {
  id: string;
  propertyName: string;
  description: string;
  address: string;
  city: string;
  country: string;
  houseRules: string;
  status: string;
  rejectionReason: string;
  hasBeenApproved: boolean;
};

export type GetAdminPropertyApplicationsFilters = {
  status?: string;
  hostId?: string;
};

export type UpdateAdminPropertyApplicationPayload = {
  propertyName?: string;
  description?: string;
  address?: string;
  city?: string;
  country?: string;
  houseRules?: string;
};

export type DeleteAdminPropertyApplicationResult = {
  id: string;
};


const normalizeAdminPropertyApplicationHost = (payload: unknown): AdminPropertyApplicationHost => {
  const source = asRecord(payload);

  return {
    id: asString(source.id),
    firstName: asString(source.firstName ?? source.first_name),
    lastName: asString(source.lastName ?? source.last_name),
    email: asString(source.email),
    roles: asArray(source.roles).map((item) => asString(item)).filter(Boolean),
    isActive: asBoolean(source.isActive ?? source.is_active ?? true),
  };
};

const normalizeAdminPropertyApplicationSummary = (payload: unknown): AdminPropertyApplicationSummary => {
  const source = asRecord(payload);

  return {
    id: asString(source.id),
    propertyName: asString(source.propertyName ?? source.name),
    propertyTypeId: asString(source.propertyTypeId ?? source.property_type_id),
    ownershipType: asString(source.ownershipType ?? source.ownership_type),
    status: asString(source.status),
    submittedAt: asOptionalString(source.submittedAt ?? source.submitted_at),
    reviewedAt: asOptionalString(source.reviewedAt ?? source.reviewed_at),
    rejectionReason: asString(source.rejectionReason ?? source.rejection_reason),
    city: asString(source.city),
    country: asString(source.country),
    host: normalizeAdminPropertyApplicationHost(source.host),
    unitsCount: asNumber(source.unitsCount ?? source.units_count),
    hasVerificationDocuments: asBoolean(
      source.hasVerificationDocuments ?? source.has_verification_documents,
    ),
    hasCoverMedia: asBoolean(source.hasCoverMedia ?? source.has_cover_media),
    hasBeenApproved: asBoolean(source.hasBeenApproved ?? source.has_been_approved),
  };
};

const normalizeAdminPropertyApplicationRecord = (payload: unknown): AdminPropertyApplicationRecord => {
  const source = asRecord(payload);

  return {
    id: asString(source.id),
    hostId: asString(source.hostId ?? source.host_id),
    propertyName: asString(source.propertyName ?? source.name),
    description: asString(source.description),
    propertyTypeId: asString(source.propertyTypeId ?? source.property_type_id),
    ownershipType: asString(source.ownershipType ?? source.ownership_type),
    businessId: asString(source.businessId ?? source.business_id),
    selectedBusinessDocumentIds: asArray(
      source.selectedBusinessDocumentIds ?? source.selected_business_document_ids,
    )
      .map((item) => asString(item))
      .filter(Boolean),
    amenityIds: asArray(source.amenityIds ?? source.amenity_ids)
      .map((item) => asString(item))
      .filter(Boolean),
    address: asString(source.address),
    city: asString(source.city),
    country: asString(source.country),
    lat: asNumber(source.lat),
    lng: asNumber(source.lng),
    houseRules: asString(source.houseRules ?? source.house_rules),
    status: asString(source.status),
    submittedAt: asOptionalString(source.submittedAt ?? source.submitted_at),
    reviewedAt: asOptionalString(source.reviewedAt ?? source.reviewed_at),
    reviewedBy: asOptionalString(source.reviewedBy ?? source.reviewed_by),
    rejectionReason: asString(source.rejectionReason ?? source.rejection_reason),
    hasBeenApproved: asBoolean(source.hasBeenApproved ?? source.has_been_approved),
    createdAt: asOptionalString(source.createdAt ?? source.created_at),
    updatedAt: asOptionalString(source.updatedAt ?? source.updated_at),
  };
};

const normalizeAdminPropertyApplicationBusinessDocument = (
  payload: unknown,
): AdminPropertyApplicationBusinessDocument => {
  const source = asRecord(payload);

  return {
    id: asString(source.id),
    documentType: asString(source.documentType ?? source.document_type),
    fileUrl: resolveApiUrl(asString(source.fileUrl ?? source.file_url)),
    storedFileName: asString(source.storedFileName ?? source.stored_file_name),
    originalFileName: asString(source.originalFileName ?? source.original_file_name),
    mimeType: asString(source.mimeType ?? source.mime_type),
    fileSize: asNumber(source.fileSize ?? source.file_size),
    label: asString(source.label),
    notes: asString(source.notes),
    issuedAt: asOptionalString(source.issuedAt ?? source.issued_at),
    expiresAt: asOptionalString(source.expiresAt ?? source.expires_at),
    isActive: asBoolean(source.isActive ?? source.is_active ?? true),
  };
};

const normalizeAdminPropertyApplicationBusiness = (
  payload: unknown,
): AdminPropertyApplicationBusiness | null => {
  const source = asRecord(payload);

  if (!asString(source.id)) {
    return null;
  }

  return {
    id: asString(source.id),
    businessName: asString(source.businessName ?? source.business_name),
    registrationNumber: asString(source.registrationNumber ?? source.registration_number),
    taxVatNumber: asString(source.taxVatNumber ?? source.tax_vat_number),
    businessAddress: asString(source.businessAddress ?? source.business_address),
    contactName: asString(source.contactName ?? source.contact_name),
    contactEmail: asString(source.contactEmail ?? source.contact_email),
    contactPhone: asString(source.contactPhone ?? source.contact_phone),
    isActive: asBoolean(source.isActive ?? source.is_active ?? true),
    selectedDocumentIds: asArray(source.selectedDocumentIds ?? source.selected_document_ids)
      .map((item) => asString(item))
      .filter(Boolean),
    selectedDocuments: asArray(source.selectedDocuments ?? source.selected_documents).map(
      normalizeAdminPropertyApplicationBusinessDocument,
    ),
  };
};

const normalizeAdminPropertyApplicationVerificationDocument = (
  payload: unknown,
): AdminPropertyApplicationVerificationDocument => {
  const source = asRecord(payload);

  return {
    documentType: asString(source.documentType ?? source.document_type),
    fileUrl: resolveApiUrl(asString(source.fileUrl ?? source.file_url)),
    storedFileName: asString(source.storedFileName ?? source.stored_file_name),
    originalFileName: asString(source.originalFileName ?? source.original_file_name),
    mimeType: asString(source.mimeType ?? source.mime_type),
    fileSize: asNumber(source.fileSize ?? source.file_size),
  };
};

const normalizeAdminPropertyApplicationVerification = (
  payload: unknown,
): AdminPropertyApplicationVerification | null => {
  const source = asRecord(payload);

  if (!asString(source.id)) {
    return null;
  }

  return {
    id: asString(source.id),
    propertyId: asString(source.propertyId ?? source.property_id),
    hostId: asString(source.hostId ?? source.host_id),
    notes: asString(source.notes),
    documents: asArray(source.documents).map(normalizeAdminPropertyApplicationVerificationDocument),
  };
};

const normalizeAdminPropertyApplicationMediaItem = (
  payload: unknown,
): AdminPropertyApplicationMediaItem => {
  const source = asRecord(payload);

  return {
    id: asString(source.id),
    mediaType: asString(source.mediaType ?? source.media_type),
    mediaUrl: resolveApiUrl(asString(source.mediaUrl ?? source.media_url)),
    storedFileName: asString(source.storedFileName ?? source.stored_file_name),
    originalFileName: asString(source.originalFileName ?? source.original_file_name),
    mimeType: asString(source.mimeType ?? source.mime_type),
    fileSize: asNumber(source.fileSize ?? source.file_size),
    caption: asString(source.caption),
    sortOrder: asNumber(source.sortOrder ?? source.sort_order),
    isCover: asBoolean(source.isCover ?? source.is_cover),
  };
};

const normalizeAdminPropertyApplicationUnit = (payload: unknown): AdminPropertyApplicationUnit => {
  const source = asRecord(payload);

  return {
    id: asString(source.id),
    unitName: asString(source.unitName ?? source.name ?? source.unit_name),
    unitNumber: asString(source.unitNumber ?? source.unit_number),
    unitType: asString(source.unitType ?? source.unit_type),
    capacity: asNumber(source.capacity),
    bedrooms: asNumber(source.bedrooms),
    bathrooms: asNumber(source.bathrooms),
    beds: asNumber(source.beds),
    amenityIds: asArray(source.amenityIds ?? source.amenity_ids)
      .map((item) => asString(item))
      .filter(Boolean),
    isActive: asBoolean(source.isActive ?? source.is_active ?? true),
  };
};

const normalizeAdminPropertyApplicationDetail = (payload: unknown): AdminPropertyApplicationDetail => {
  const source = asRecord(payload);

  return {
    property: normalizeAdminPropertyApplicationRecord(source.property),
    host: normalizeAdminPropertyApplicationHost(source.host),
    business: normalizeAdminPropertyApplicationBusiness(source.business),
    verification: normalizeAdminPropertyApplicationVerification(source.verification),
    media: asArray(source.media).map(normalizeAdminPropertyApplicationMediaItem),
    units: asArray(source.units).map(normalizeAdminPropertyApplicationUnit),
  };
};

const normalizeAdminPropertyApplicationReviewResult = (
  payload: unknown,
): AdminPropertyApplicationReviewResult => {
  const source = asRecord(payload);

  return {
    propertyId: asString(source.propertyId ?? source.property_id),
    status: asString(source.status),
    submittedAt: asOptionalString(source.submittedAt ?? source.submitted_at),
    reviewedAt: asOptionalString(source.reviewedAt ?? source.reviewed_at),
    reviewedBy: asOptionalString(source.reviewedBy ?? source.reviewed_by),
    rejectionReason: asString(source.rejectionReason ?? source.rejection_reason),
    hasBeenApproved: asBoolean(source.hasBeenApproved ?? source.has_been_approved),
  };
};

const normalizeAdminPropertyApplicationUpdateResult = (
  payload: unknown,
): AdminPropertyApplicationUpdateResult => {
  const source = asRecord(payload);

  return {
    id: asString(source.id),
    propertyName: asString(source.propertyName ?? source.name),
    description: asString(source.description),
    address: asString(source.address),
    city: asString(source.city),
    country: asString(source.country),
    houseRules: asString(source.houseRules ?? source.house_rules),
    status: asString(source.status),
    rejectionReason: asString(source.rejectionReason ?? source.rejection_reason),
    hasBeenApproved: asBoolean(source.hasBeenApproved ?? source.has_been_approved),
  };
};

export async function getAdminPropertyApplications(
  token: string,
  filters: GetAdminPropertyApplicationsFilters = {},
): Promise<AdminPropertyApplicationSummary[]> {


  const searchParams = new URLSearchParams();

  if (filters.status?.trim()) {
    searchParams.set("status", filters.status.trim());
  }

  if (filters.hostId?.trim()) {
    searchParams.set("hostId", filters.hostId.trim());
  }

  const query = searchParams.toString();
  const data = await apiRequest<unknown[]>(`/api/v1/admin/properties${query ? `?${query}` : ""}`, {
    method: "GET",
    headers: authHeaders(token),
  });

  return data.map(normalizeAdminPropertyApplicationSummary);
}

export async function getAdminPropertyApplication(
  token: string,
  propertyId: string,
): Promise<AdminPropertyApplicationDetail> {
  const data = await apiRequest<unknown>(`/api/v1/admin/properties/${propertyId}`, {
    method: "GET",
    headers: authHeaders(token),
  });

  return normalizeAdminPropertyApplicationDetail(data);
}

export async function reviewAdminPropertyApplication(
  token: string,
  propertyId: string,
  payload: ReviewAdminPropertyApplicationPayload,
): Promise<AdminPropertyApplicationReviewResult> {
  const data = await apiRequest<unknown>(`/api/v1/admin/properties/${propertyId}/review`, {
    method: "PATCH",
    headers: authHeaders(token),
    body: {
      action: payload.action,
      rejectionReason:
        payload.action === "reject" ? payload.rejectionReason?.trim() || undefined : undefined,
    },
  });

  return normalizeAdminPropertyApplicationReviewResult(data);
}

export async function updateAdminPropertyApplication(
  token: string,
  propertyId: string,
  payload: UpdateAdminPropertyApplicationPayload,
): Promise<AdminPropertyApplicationUpdateResult> {
  const body: Record<string, unknown> = {};

  if (payload.propertyName !== undefined) body.propertyName = payload.propertyName.trim();
  if (payload.description !== undefined) body.description = payload.description;
  if (payload.address !== undefined) body.address = payload.address;
  if (payload.city !== undefined) body.city = payload.city;
  if (payload.country !== undefined) body.country = payload.country;
  if (payload.houseRules !== undefined) body.houseRules = payload.houseRules;

  const data = await apiRequest<unknown>(`/api/v1/admin/properties/${propertyId}`, {
    method: "PATCH",
    headers: authHeaders(token),
    body,
  });

  return normalizeAdminPropertyApplicationUpdateResult(data);
}

export async function deleteAdminPropertyApplication(
  token: string,
  propertyId: string,
): Promise<DeleteAdminPropertyApplicationResult> {
  const data = await apiRequest<unknown>(`/api/v1/admin/properties/${propertyId}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });

  const source = asRecord(data);

  return { id: asString(source.id ?? source.propertyId ?? source.property_id) };
}

export type AdminHomepageSectionSummary = {
  id: string;
  title: string;
  slug: string;
  description: string;
  isActive: boolean;
  sortOrder: number | null;
  itemsCount: number | null;
};

export type AdminHomepageSectionItem = {
  propertyId: string;
  sortOrder: number | null;
  isActive: boolean;
};

export type AdminHomepageSectionDetail = {
  id: string;
  title: string;
  slug: string;
  description: string;
  isActive: boolean;
  sortOrder: number | null;
  items: AdminHomepageSectionItem[];
};

export type UpsertAdminHomepageSectionPayload = {
  title: string;
  slug: string;
  description: string;
  isActive: boolean;
  sortOrder: string;
};

export type CreateAdminHomepageSectionItemPayload = {
  propertyId: string;
  sortOrder: string;
  isActive: boolean;
};

export type UpdateAdminHomepageSectionItemPayload = {
  sortOrder: string;
  isActive: boolean;
};

const normalizeAdminHomepageSectionSummary = (payload: unknown): AdminHomepageSectionSummary => {
  const source = asRecord(payload);

  return {
    id: asString(source.id),
    title: asString(source.title),
    slug: asString(source.slug),
    description: asString(source.description),
    isActive: asBoolean(source.isActive ?? source.is_active),
    sortOrder: asNumber(source.sortOrder ?? source.sort_order),
    itemsCount: asNumber(source.itemsCount ?? source.items_count),
  };
};

const normalizeAdminHomepageSectionItem = (payload: unknown): AdminHomepageSectionItem => {
  const source = asRecord(payload);

  return {
    propertyId: asString(source.propertyId ?? source.property_id),
    sortOrder: asNumber(source.sortOrder ?? source.sort_order),
    isActive: asBoolean(source.isActive ?? source.is_active),
  };
};

const normalizeAdminHomepageSectionDetail = (payload: unknown): AdminHomepageSectionDetail => {
  const source = asRecord(payload);

  return {
    id: asString(source.id),
    title: asString(source.title),
    slug: asString(source.slug),
    description: asString(source.description),
    isActive: asBoolean(source.isActive ?? source.is_active),
    sortOrder: asNumber(source.sortOrder ?? source.sort_order),
    items: asArray(source.items).map(normalizeAdminHomepageSectionItem),
  };
};

const toOptionalNumber = (value: string) => {
  const trimmed = value.trim();

  if (!trimmed) {
    return undefined;
  }

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
};

export async function getAdminHomepageSections(token: string): Promise<AdminHomepageSectionSummary[]> {
  const data = await apiRequest<unknown[]>("/api/v1/admin/homepage-sections", {
    method: "GET",
    headers: authHeaders(token),
  });

  return data.map(normalizeAdminHomepageSectionSummary);
}

export async function getAdminHomepageSection(
  token: string,
  sectionId: string,
): Promise<AdminHomepageSectionDetail> {
  const data = await apiRequest<unknown>(`/api/v1/admin/homepage-sections/${sectionId}`, {
    method: "GET",
    headers: authHeaders(token),
  });

  return normalizeAdminHomepageSectionDetail(data);
}

export async function createAdminHomepageSection(
  token: string,
  payload: UpsertAdminHomepageSectionPayload,
): Promise<AdminHomepageSectionDetail> {
  const data = await apiRequest<unknown>("/api/v1/admin/homepage-sections", {
    method: "POST",
    headers: authHeaders(token),
    body: {
      title: payload.title.trim(),
      slug: payload.slug.trim() || undefined,
      description: payload.description.trim() || undefined,
      isActive: payload.isActive,
      sortOrder: toOptionalNumber(payload.sortOrder),
    },
  });

  return normalizeAdminHomepageSectionDetail(data);
}

export async function updateAdminHomepageSection(
  token: string,
  sectionId: string,
  payload: UpsertAdminHomepageSectionPayload,
): Promise<AdminHomepageSectionDetail> {
  const data = await apiRequest<unknown>(`/api/v1/admin/homepage-sections/${sectionId}`, {
    method: "PATCH",
    headers: authHeaders(token),
    body: {
      title: payload.title.trim() || undefined,
      slug: payload.slug.trim() || undefined,
      description: payload.description.trim() || undefined,
      isActive: payload.isActive,
      sortOrder: toOptionalNumber(payload.sortOrder),
    },
  });

  return normalizeAdminHomepageSectionDetail(data);
}

export async function deleteAdminHomepageSection(
  token: string,
  sectionId: string,
): Promise<{ id: string }> {
  const data = await apiRequest<unknown>(`/api/v1/admin/homepage-sections/${sectionId}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });

  const source = asRecord(data);
  return { id: asString(source.id) };
}

export async function createAdminHomepageSectionItem(
  token: string,
  sectionId: string,
  payload: CreateAdminHomepageSectionItemPayload,
): Promise<AdminHomepageSectionDetail> {
  const data = await apiRequest<unknown>(`/api/v1/admin/homepage-sections/${sectionId}/items`, {
    method: "POST",
    headers: authHeaders(token),
    body: {
      propertyId: payload.propertyId.trim(),
      sortOrder: toOptionalNumber(payload.sortOrder),
      isActive: payload.isActive,
    },
  });

  return normalizeAdminHomepageSectionDetail(data);
}

export async function updateAdminHomepageSectionItem(
  token: string,
  sectionId: string,
  propertyId: string,
  payload: UpdateAdminHomepageSectionItemPayload,
): Promise<AdminHomepageSectionDetail> {
  const data = await apiRequest<unknown>(
    `/api/v1/admin/homepage-sections/${sectionId}/items/${propertyId}`,
    {
      method: "PATCH",
      headers: authHeaders(token),
      body: {
        sortOrder: toOptionalNumber(payload.sortOrder),
        isActive: payload.isActive,
      },
    },
  );

  return normalizeAdminHomepageSectionDetail(data);
}

export async function deleteAdminHomepageSectionItem(
  token: string,
  sectionId: string,
  propertyId: string,
): Promise<AdminHomepageSectionDetail> {
  const data = await apiRequest<unknown>(
    `/api/v1/admin/homepage-sections/${sectionId}/items/${propertyId}`,
    {
      method: "DELETE",
      headers: authHeaders(token),
    },
  );

  return normalizeAdminHomepageSectionDetail(data);
}

export const createEmptyAdminHomepageSectionForm = (): UpsertAdminHomepageSectionPayload => ({
  title: "",
  slug: "",
  description: "",
  isActive: true,
  sortOrder: "",
});

export const createEmptyAdminHomepageSectionItemForm = (): CreateAdminHomepageSectionItemPayload => ({
  propertyId: "",
  sortOrder: "",
  isActive: true,
});

export type AdminBookingStatus =
  | "pending"
  | "host_confirmed"
  | "confirmed"
  | "paid"
  | "rejected"
  | "cancelled"
  | "completed"
  | "refunded";

export type AdminBookingContact = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  profilePhoto: string;
};

export type AdminBookingProperty = {
  id: string;
  propertyName: string;
  city: string;
  country: string;
  address: string;
  propertyTypeName: string;
};

export type AdminBookingUnit = {
  id: string;
  unitName: string;
  capacity: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
};

export type AdminBookingPricingSnapshot = {
  currency: string;
  basePrice: number | null;
  discountedPrice: number | null;
  pricePerNightApplied: number | null;
  nights: number | null;
  subtotal: number | null;
};

export type AdminBookingTransaction = {
  id: string;
  status: string;
  transactionType: string;
  currency: string;
  grossAmount: number | null;
  refundAmount: number | null;
  createdAt: string | null;
  processedAt: string | null;
};

export type AdminBookingSummary = {
  id: string;
  status: AdminBookingStatus;
  checkInDate: string;
  checkOutDate: string;
  adultGuests: number;
  childGuests: number;
  createdAt: string | null;
  hostConfirmedAt: string | null;
  confirmedAt: string | null;
  paidAt: string | null;
  cancelledAt: string | null;
  completedAt: string | null;
  statusReason: string;
  guest: AdminBookingContact;
  host: AdminBookingContact;
  property: AdminBookingProperty;
  unit: AdminBookingUnit;
  pricingSnapshot: AdminBookingPricingSnapshot;
};

export type AdminBookingDetail = AdminBookingSummary & {
  specialRequests: string;
  couponCode: string;
  recentTransactions: AdminBookingTransaction[];
};

export type AdminBookingFilters = {
  status?: AdminBookingStatus;
};

export type UpdateAdminBookingStatusPayload = {
  status: Exclude<AdminBookingStatus, "paid" | "refunded">;
  reason?: string;
};

const normalizeAdminBookingStatus = (value: unknown): AdminBookingStatus => {
  const normalized = asString(value).trim().toLowerCase();

  switch (normalized) {
    case "host_confirmed":
    case "confirmed":
    case "paid":
    case "rejected":
    case "cancelled":
    case "completed":
    case "refunded":
      return normalized;
    case "accepted":
      return "confirmed";
    default:
      return "pending";
  }
};

const normalizeAdminBookingContact = (payload: unknown): AdminBookingContact => {
  const source = asRecord(payload);
  const firstName = asString(source.firstName ?? source.first_name);
  const lastName = asString(source.lastName ?? source.last_name);

  return {
    id: asString(source.id),
    fullName:
      asString(source.fullName ?? source.full_name ?? source.name) ||
      [firstName, lastName].filter(Boolean).join(" ").trim(),
    email: asString(source.email),
    phone: asString(source.phone),
    profilePhoto: resolveApiUrl(asString(source.profilePhoto ?? source.profile_photo)),
  };
};

const normalizeAdminBookingProperty = (payload: unknown): AdminBookingProperty => {
  const source = asRecord(payload);

  return {
    id: asString(source.id),
    propertyName: asString(source.propertyName ?? source.property_name ?? source.name),
    city: asString(source.city),
    country: asString(source.country),
    address: asString(source.address),
    propertyTypeName: asString(source.propertyTypeName ?? source.property_type_name),
  };
};

const normalizeAdminBookingUnit = (payload: unknown): AdminBookingUnit => {
  const source = asRecord(payload);

  return {
    id: asString(source.id),
    unitName: asString(source.unitName ?? source.unit_name ?? source.name),
    capacity: asNumber(source.capacity),
    bedrooms: asNumber(source.bedrooms),
    bathrooms: asNumber(source.bathrooms),
  };
};

const normalizeAdminBookingPricingSnapshot = (payload: unknown): AdminBookingPricingSnapshot => {
  const source = asRecord(payload);

  return {
    currency: asString(source.currency) || "BDT",
    basePrice: asNumber(source.basePrice ?? source.base_price),
    discountedPrice: asNumber(source.discountedPrice ?? source.discounted_price),
    pricePerNightApplied: asNumber(source.pricePerNightApplied ?? source.price_per_night_applied),
    nights: asNumber(source.nights),
    subtotal: asNumber(source.subtotal),
  };
};

const normalizeAdminBookingTransaction = (payload: unknown): AdminBookingTransaction => {
  const source = asRecord(payload);

  return {
    id: asString(source.id),
    status: asString(source.status),
    transactionType: asString(source.transactionType ?? source.transaction_type),
    currency: asString(source.currency) || "BDT",
    grossAmount: asNumber(source.grossAmount ?? source.gross_amount ?? source.totalPayable),
    refundAmount: asNumber(source.refundAmount),
    createdAt: asOptionalString(source.createdAt ?? source.created_at),
    processedAt: asOptionalString(source.processedAt ?? source.processed_at),
  };
};

const normalizeAdminBookingSummary = (payload: unknown): AdminBookingSummary => {
  const source = asRecord(payload);
  const guestSource = asRecord(source.guest);
  const hostSource = asRecord(source.host);
  const propertySource = asRecord(source.property);
  const unitSource = asRecord(source.unit);

  return {
    id: asString(source.id),
    status: normalizeAdminBookingStatus(source.status),
    checkInDate: asString(source.checkInDate ?? source.check_in_date),
    checkOutDate: asString(source.checkOutDate ?? source.check_out_date),
    adultGuests: asNumber(source.adultGuests ?? source.adult_guests) ?? 0,
    childGuests: asNumber(source.childGuests ?? source.child_guests) ?? 0,
    createdAt: asOptionalString(source.createdAt ?? source.created_at),
    hostConfirmedAt: asOptionalString(source.hostConfirmedAt ?? source.host_confirmed_at),
    confirmedAt: asOptionalString(source.confirmedAt ?? source.confirmed_at),
    paidAt: asOptionalString(source.paidAt ?? source.paid_at),
    cancelledAt: asOptionalString(source.cancelledAt ?? source.cancelled_at),
    completedAt: asOptionalString(source.completedAt ?? source.completed_at),
    statusReason: asString(source.statusReason ?? source.status_reason),
    guest: normalizeAdminBookingContact(
      Object.keys(guestSource).length
        ? guestSource
        : {
            id: source.guestId ?? source.guest_id,
            fullName: source.guestName ?? source.guest_name,
            email: source.guestEmail ?? source.guest_email,
            phone: source.guestPhone ?? source.guest_phone,
            profilePhoto: source.guestProfilePhoto ?? source.guest_profile_photo,
          },
    ),
    host: normalizeAdminBookingContact(
      Object.keys(hostSource).length
        ? hostSource
        : {
            id: source.hostId ?? source.host_id,
            fullName: source.hostName ?? source.host_name,
            email: source.hostEmail ?? source.host_email,
            phone: source.hostPhone ?? source.host_phone,
            profilePhoto: source.hostProfilePhoto ?? source.host_profile_photo,
          },
    ),
    property: normalizeAdminBookingProperty(
      Object.keys(propertySource).length
        ? propertySource
        : {
            id: source.propertyId ?? source.property_id,
            propertyName: source.propertyName ?? source.property_name,
            city: source.city,
            country: source.country,
            address: source.address,
            propertyTypeName: source.propertyTypeName ?? source.property_type_name,
          },
    ),
    unit: normalizeAdminBookingUnit(
      Object.keys(unitSource).length
        ? unitSource
        : {
            id: source.unitId ?? source.unit_id,
            unitName: source.unitName ?? source.unit_name,
            capacity: source.capacity,
            bedrooms: source.bedrooms,
            bathrooms: source.bathrooms,
          },
    ),
    pricingSnapshot: normalizeAdminBookingPricingSnapshot(
      source.pricingSnapshot ?? source.pricing_snapshot,
    ),
  };
};

const normalizeAdminBookingDetail = (payload: unknown): AdminBookingDetail => {
  const source = asRecord(payload);
  const summary = normalizeAdminBookingSummary(source);

  return {
    ...summary,
    specialRequests: asString(source.specialRequests ?? source.special_requests),
    couponCode: asString(source.couponCode ?? source.coupon_code),
    recentTransactions: asArray(
      source.recentTransactions ??
        source.recent_transactions ??
        asRecord(source.payments).recentTransactions ??
        asRecord(source.payments).recent_transactions,
    ).map(normalizeAdminBookingTransaction),
  };
};

export async function getAdminBookings(
  token: string,
  filters: AdminBookingFilters = {},
): Promise<AdminBookingSummary[]> {
  const searchParams = new URLSearchParams();

  if (filters.status?.trim()) {
    searchParams.set("status", filters.status.trim());
  }

  const query = searchParams.toString();
  const data = await apiRequest<unknown[]>(`/api/v1/admin/bookings${query ? `?${query}` : ""}`, {
    method: "GET",
    headers: authHeaders(token),
    cache: "no-store",
  });

  return data.map(normalizeAdminBookingSummary);
}

export async function getAdminBooking(token: string, bookingId: string): Promise<AdminBookingDetail> {
  const data = await apiRequest<unknown>(`/api/v1/admin/bookings/${bookingId}`, {
    method: "GET",
    headers: authHeaders(token),
    cache: "no-store",
  });

  return normalizeAdminBookingDetail(data);
}

export async function updateAdminBookingStatus(
  token: string,
  bookingId: string,
  payload: UpdateAdminBookingStatusPayload,
): Promise<AdminBookingDetail> {
  const data = await apiRequest<unknown>(`/api/v1/admin/bookings/${bookingId}/status`, {
    method: "PATCH",
    headers: authHeaders(token),
    body: {
      status: payload.status,
      reason: payload.reason?.trim() || undefined,
    },
  });

  return normalizeAdminBookingDetail(data);
}

// ---------------------------------------------------------------------------
// Admin Locations / Quick Locations
// ---------------------------------------------------------------------------

export type AdminLocationSummary = {
  id: string;
  name: string;
  slug: string;
  city: string;
  country: string;
  heroImage: string | null;
  isActive: boolean;
  sortOrder: number;
  description: string | null;
  transportSectionTitle: string;
  transportSectionSubtitle: string;
  foodSectionTitle: string;
  foodSectionSubtitle: string;
  transportHeroImage: string | null;
  foodHeroImage: string | null;
  transportServicesCount: number;
  foodRestaurantsCount: number;
  createdAt: string;
  updatedAt: string;
};

export type AdminTransportItem = {
  id: string;
  companyName: string;
  contactNumber: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type AdminFoodItem = {
  id: string;
  restaurantName: string;
  phoneNumber: string;
  location: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type AdminLocationDetail = AdminLocationSummary & {
  transportItems: AdminTransportItem[];
  foodItems: AdminFoodItem[];
};

export type UpsertAdminLocationPayload = {
  name?: string;
  slug?: string;
  city?: string;
  country?: string;
  description?: string | null;
  heroImage?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  transportSectionTitle?: string;
  transportSectionSubtitle?: string;
  foodSectionTitle?: string;
  foodSectionSubtitle?: string;
  transportHeroImage?: string | null;
  foodHeroImage?: string | null;
};

export type UpsertAdminTransportPayload = {
  companyName?: string;
  contactNumber?: string;
  description?: string;
  sortOrder?: number;
  isActive?: boolean;
};

export type UpsertAdminFoodPayload = {
  restaurantName?: string;
  phoneNumber?: string;
  location?: string;
  description?: string;
  sortOrder?: number;
  isActive?: boolean;
};

const buildQuery = (entries: Record<string, string | undefined | null>) => {
  const params = new URLSearchParams();
  Object.entries(entries).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      params.set(k, String(v));
    }
  });
  const qs = params.toString();
  return qs ? `?${qs}` : "";
};

const normalizeAdminLocationSummary = (payload: unknown): AdminLocationSummary => {
  const s = asRecord(payload);
  return {
    id: asString(s.id),
    name: asString(s.name),
    slug: asString(s.slug),
    city: asString(s.city),
    country: asString(s.country),
    heroImage: asOptionalString(s.heroImage),
    isActive: asBoolean(s.isActive ?? true),
    sortOrder: asNumber(s.sortOrder) ?? 0,
    description: asOptionalString(s.description),
    transportSectionTitle: asString(s.transportSectionTitle ?? s.transport_section_title ?? "Transportation Services"),
    transportSectionSubtitle: asString(s.transportSectionSubtitle ?? s.transport_section_subtitle ?? "Local transport companies and contact details"),
    foodSectionTitle: asString(s.foodSectionTitle ?? s.food_section_title ?? "Food & Restaurant"),
    foodSectionSubtitle: asString(s.foodSectionSubtitle ?? s.food_section_subtitle ?? "Recommended restaurants near this location"),
    transportHeroImage: asOptionalString(s.transportHeroImage ?? s.transport_hero_image),
    foodHeroImage: asOptionalString(s.foodHeroImage ?? s.food_hero_image),
    transportServicesCount: asNumber(s.transportServicesCount ?? s.transport_services_count) ?? 0,
    foodRestaurantsCount: asNumber(s.foodRestaurantsCount ?? s.food_restaurants_count) ?? 0,
    createdAt: asOptionalString(s.createdAt ?? s.created_at) ?? new Date().toISOString(),
    updatedAt: asOptionalString(s.updatedAt ?? s.updated_at) ?? new Date().toISOString(),
  };
};

const normalizeAdminTransportItem = (payload: unknown): AdminTransportItem => {
  const s = asRecord(payload);
  return {
    id: asString(s.id),
    companyName: asString(s.companyName ?? s.company_name),
    contactNumber: asString(s.contactNumber ?? s.contact_number),
    description: asString(s.description),
    sortOrder: asNumber(s.sortOrder) ?? 0,
    isActive: asBoolean(s.isActive ?? true),
    createdAt: asOptionalString(s.createdAt ?? s.created_at) ?? undefined,
    updatedAt: asOptionalString(s.updatedAt ?? s.updated_at) ?? undefined,
  };
};

const normalizeAdminFoodItem = (payload: unknown): AdminFoodItem => {
  const s = asRecord(payload);
  return {
    id: asString(s.id),
    restaurantName: asString(s.restaurantName ?? s.restaurant_name),
    phoneNumber: asString(s.phoneNumber ?? s.phone_number),
    location: asString(s.location),
    description: asString(s.description),
    sortOrder: asNumber(s.sortOrder) ?? 0,
    isActive: asBoolean(s.isActive ?? true),
    createdAt: asOptionalString(s.createdAt ?? s.created_at) ?? undefined,
    updatedAt: asOptionalString(s.updatedAt ?? s.updated_at) ?? undefined,
  };
};

const unwrap = (payload: unknown): unknown => {
  const r = asRecord(payload);
  if ("success" in r && "data" in r) return r.data;
  return payload;
};

export type AdminGeoOption = {
  id: string;
  name: string;
  slug: string;
};

const normalizeAdminGeoOption = (raw: unknown): AdminGeoOption => {
  const source = asRecord(raw);
  return {
    id: asString(source.id),
    name: asString(source.name),
    slug: asString(source.slug),
  };
};

export async function getAdminCities(token: string): Promise<AdminGeoOption[]> {
  const raw = await apiRequest<unknown>(`/api/v1/admin/cities`, {
    method: "GET",
    headers: authHeaders(token),
  });
  return asArray(unwrap(raw)).map(normalizeAdminGeoOption);
}

export async function createAdminCity(token: string, name: string): Promise<AdminGeoOption> {
  const raw = await apiRequest<unknown>(`/api/v1/admin/cities`, {
    method: "POST",
    headers: authHeaders(token),
    body: { name },
  });
  return normalizeAdminGeoOption(unwrap(raw));
}

export async function getAdminCountries(token: string): Promise<AdminGeoOption[]> {
  const raw = await apiRequest<unknown>(`/api/v1/admin/countries`, {
    method: "GET",
    headers: authHeaders(token),
  });
  return asArray(unwrap(raw)).map(normalizeAdminGeoOption);
}

export async function createAdminCountry(token: string, name: string): Promise<AdminGeoOption> {
  const raw = await apiRequest<unknown>(`/api/v1/admin/countries`, {
    method: "POST",
    headers: authHeaders(token),
    body: { name },
  });
  return normalizeAdminGeoOption(unwrap(raw));
}

export async function getAdminLocations(
  token: string,
  params: { isActive?: boolean } = {},
): Promise<AdminLocationSummary[]> {
  const query = buildQuery({
    isActive: params.isActive === undefined ? "" : String(params.isActive),
  });
  const raw = await apiRequest<unknown>(`/api/v1/admin/locations${query}`, {
    method: "GET",
    headers: authHeaders(token),
  });
  const data = unwrap(raw);
  return asArray(data).map(normalizeAdminLocationSummary);
}

export async function getAdminLocation(
  token: string,
  locationId: string,
): Promise<AdminLocationDetail | null> {
  if (!locationId) return null;
  const raw = await apiRequest<unknown>(`/api/v1/admin/locations/${locationId}`, {
    method: "GET",
    headers: authHeaders(token),
  });
  const data = unwrap(raw);
  if (!data) return null;
  const summary = normalizeAdminLocationSummary(data);
  const source = asRecord(data);
  const transportItems = asArray(source.transportServices ?? source.transport_services ?? source.transportItems ?? []).map(normalizeAdminTransportItem);
  const foodItems = asArray(source.foodRestaurants ?? source.food_restaurants ?? source.foodItems ?? []).map(normalizeAdminFoodItem);
  return { ...summary, transportItems, foodItems };
}

export async function upsertAdminLocation(
  token: string,
  id: string | null | undefined,
  payload: UpsertAdminLocationPayload,
): Promise<AdminLocationSummary> {
  const body: Record<string, unknown> = { ...payload };
  const raw = id
    ? await apiRequest<unknown>(`/api/v1/admin/locations/${id}`, {
        method: "PATCH",
        headers: authHeaders(token),
        body,
      })
    : await apiRequest<unknown>(`/api/v1/admin/locations`, {
        method: "POST",
        headers: authHeaders(token),
        body,
      });
  return normalizeAdminLocationSummary(unwrap(raw));
}

export async function deleteAdminLocation(token: string, id: string): Promise<void> {
  await apiRequest<unknown>(`/api/v1/admin/locations/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
}

export async function upsertTransport(
  token: string,
  locationId: string,
  id: string | null | undefined,
  payload: UpsertAdminTransportPayload,
): Promise<AdminTransportItem> {
  const { heroImage, ...rest } = payload as unknown as Record<string, unknown>;
  const body: Record<string, unknown> = { ...rest };
  const raw = id
    ? await apiRequest<unknown>(`/api/v1/admin/locations/${locationId}/transport/${id}`, {
        method: "PATCH",
        headers: authHeaders(token),
        body,
      })
    : await apiRequest<unknown>(`/api/v1/admin/locations/${locationId}/transport`, {
        method: "POST",
        headers: authHeaders(token),
        body,
      });
  const unwrapped = unwrap(raw);
  const r = asRecord(unwrapped);
  if (r && "item" in r) return normalizeAdminTransportItem(r.item);
  return normalizeAdminTransportItem(unwrapped);
}

export async function deleteTransport(
  token: string,
  locationId: string,
  id: string,
): Promise<void> {
  await apiRequest<unknown>(`/api/v1/admin/locations/${locationId}/transport/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
}

export async function upsertFood(
  token: string,
  locationId: string,
  id: string | null | undefined,
  payload: UpsertAdminFoodPayload,
): Promise<AdminFoodItem> {
  const { heroImage, ...rest } = payload as unknown as Record<string, unknown>;
  const body: Record<string, unknown> = { ...rest };
  const raw = id
    ? await apiRequest<unknown>(`/api/v1/admin/locations/${locationId}/food/${id}`, {
        method: "PATCH",
        headers: authHeaders(token),
        body,
      })
    : await apiRequest<unknown>(`/api/v1/admin/locations/${locationId}/food`, {
        method: "POST",
        headers: authHeaders(token),
        body,
      });
  const unwrapped = unwrap(raw);
  const r = asRecord(unwrapped);
  if (r && "item" in r) return normalizeAdminFoodItem(r.item);
  return normalizeAdminFoodItem(unwrapped);
}

export async function deleteFood(
  token: string,
  locationId: string,
  id: string,
): Promise<void> {
  await apiRequest<unknown>(`/api/v1/admin/locations/${locationId}/food/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
}

export function subscribeLocations(callback: () => void): () => void {
  void callback;
  return () => {};
}
