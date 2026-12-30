import { ApiError, apiGet, apiPut } from './client';

export async function fetchMyCompanyProfile(signal) {
  try {
    return await apiGet('/companies/me/profile', { signal });
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.status === 409)
    ) {
      return null;
    }
    throw error;
  }
}

export function saveMyCompanyProfile(data) {
  return apiPut('/companies/me/profile', data);
}

export function fetchCompanyStats(signal) {
  return apiGet('/companies/me/stats', { signal });
}
