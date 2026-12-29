import { apiGet, apiPatch, apiPost, apiPut } from './client';

export function fetchOffers(
  { q, type, location, skill, limit, offset } = {},
  signal,
) {
  const params = new URLSearchParams();

  if (q && String(q).trim()) {
    params.set('q', String(q).trim());
  }
  if (type && String(type).trim()) {
    params.set('type', String(type).trim());
  }
  if (location && String(location).trim()) {
    params.set('location', String(location).trim());
  }
  if (skill && String(skill).trim()) {
    params.set('skill', String(skill).trim());
  }
  if (limit !== undefined && limit !== null) {
    params.set('limit', String(limit));
  }
  if (offset !== undefined && offset !== null) {
    params.set('offset', String(offset));
  }

  const query = params.toString();
  const path = query ? `/offers?${query}` : '/offers';
  return apiGet(path, { signal });
}

export function fetchOffer(id, signal) {
  return apiGet(`/offers/${id}`, { signal });
}

export async function fetchSkillSuggestions(prefix, signal) {
  const params = new URLSearchParams();
  if (prefix && String(prefix).trim()) {
    params.set('q', String(prefix).trim());
  }
  const query = params.toString();
  const path = query ? `/skills?${query}` : '/skills';
  const result = await apiGet(path, { auth: false, signal });
  return Array.isArray(result) ? result : [];
}

export function fetchMyOffers({ limit, offset } = {}, signal) {
  const params = new URLSearchParams();
  if (limit !== undefined && limit !== null) {
    params.set('limit', String(limit));
  }
  if (offset !== undefined && offset !== null) {
    params.set('offset', String(offset));
  }
  const query = params.toString();
  const path = query ? `/companies/me/offers?${query}` : '/companies/me/offers';
  return apiGet(path, { signal });
}

export function createOffer(data) {
  return apiPost('/offers', data);
}

export function updateOffer(id, data) {
  return apiPut(`/offers/${id}`, data);
}

export function setOfferStatus(id, status) {
  return apiPatch(`/offers/${id}/status`, { status });
}
