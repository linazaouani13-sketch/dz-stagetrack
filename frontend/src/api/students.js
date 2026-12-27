import { ApiError, apiGet } from './client';

export async function fetchMyProfile(signal) {
  try {
    return await apiGet('/students/me/profile', { signal });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}
