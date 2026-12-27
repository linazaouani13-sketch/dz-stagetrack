import { apiGet } from './client';

export function fetchOffer(id, signal) {
  return apiGet(`/offers/${id}`, { signal });
}
