import { apiGet } from './client';
export { fetchSkillSuggestions } from './offers';

export async function fetchUniversities(signal) {
  const result = await apiGet('/universities', { auth: false, signal });
  return Array.isArray(result) ? result : [];
}

export async function fetchSpecialties(signal) {
  const result = await apiGet('/specialties', { auth: false, signal });
  return Array.isArray(result) ? result : [];
}
