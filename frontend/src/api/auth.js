import { apiPost } from './client';

export function loginWithGoogleCredential(credential, role) {
  const body = role ? { credential, role } : { credential };
  return apiPost('/auth/google', body, { auth: false });
}
