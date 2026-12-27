import { apiGet, apiPost } from './client';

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
