import { ApiError, apiDelete, apiGet, apiPost, apiPut } from './client';

export async function fetchMyProfile(signal) {
  try {
    return await apiGet('/students/me/profile', { signal });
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

export function saveMyProfile(data) {
  return apiPut('/students/me/profile', data);
}

export async function fetchMySkills(signal) {
  const result = await apiGet('/students/me/skills', { signal });
  return Array.isArray(result) ? result : [];
}

export function saveMySkills(skills) {
  return apiPut('/students/me/skills', { skills });
}

export async function fetchMyCv(signal) {
  const result = await apiGet('/students/me/cv', { signal });
  return Array.isArray(result) ? result : [];
}

export function createCvEntry(data) {
  return apiPost('/students/me/cv', data);
}

export function updateCvEntry(id, data) {
  return apiPut(`/students/me/cv/${id}`, data);
}

export function deleteCvEntry(id) {
  return apiDelete(`/students/me/cv/${id}`);
}

export async function fetchMyGithub(signal) {
  try {
    return await apiGet('/students/me/github', { signal });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export function refreshMyGithub() {
  return apiPost('/students/me/github/refresh');
}
