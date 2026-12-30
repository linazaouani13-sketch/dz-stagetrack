import { apiGet, apiPatch, apiPost } from './client';

export function applyToOffer(offerId, message) {
  const cleaned = message ? String(message).trim() : '';
  const body = cleaned ? { message: cleaned } : undefined;
  return apiPost(`/offers/${offerId}/applications`, body);
}

export function fetchMyApplications({ limit, offset } = {}, signal) {
  const params = new URLSearchParams();
  if (limit !== undefined && limit !== null) {
    params.set('limit', String(limit));
  }
  if (offset !== undefined && offset !== null) {
    params.set('offset', String(offset));
  }
  const query = params.toString();
  const path = query
    ? `/students/me/applications?${query}`
    : '/students/me/applications';
  return apiGet(path, { signal });
}

export function fetchOfferApplications(
  offerId,
  { status, limit, offset } = {},
  signal,
) {
  const params = new URLSearchParams();
  if (status && String(status).trim()) {
    params.set('status', String(status).trim());
  }
  if (limit !== undefined && limit !== null) {
    params.set('limit', String(limit));
  }
  if (offset !== undefined && offset !== null) {
    params.set('offset', String(offset));
  }
  const query = params.toString();
  const path = query
    ? `/offers/${offerId}/applications?${query}`
    : `/offers/${offerId}/applications`;
  return apiGet(path, { signal });
}

export function updateApplicationStatus(applicationId, status) {
  return apiPatch(`/applications/${applicationId}/status`, { status });
}

export function fetchApplicationDetail(id, signal) {
  return apiGet(`/applications/${id}`, { signal });
}
