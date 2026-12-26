const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

const REQUEST_TIMEOUT_MS = 10000;
const TOKEN_STORAGE_KEY = 'dz_stagetrack_token';
const NETWORK_ERROR_MESSAGE =
  'Impossible de joindre le serveur. Vérifiez votre connexion ou réessayez.';

let unauthorizedHandler = null;

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage write errors (e.g. private browsing restrictions).
  }
}

export function clearToken() {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors.
  }
}

export function setOnUnauthorized(handler) {
  unauthorizedHandler = handler;
}

function formatDetailMessage(detail, status) {
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    const locParts = Array.isArray(first?.loc)
      ? first.loc.filter((part) => part !== 'body')
      : [];
    const field = locParts.length > 0 ? locParts.join('.') : '';
    const msg = first?.msg || 'valeur incorrecte';
    return field
      ? `Champ invalide : ${field} (${msg})`
      : `Champ invalide : ${msg}`;
  }

  return `Erreur serveur (${status}).`;
}

export async function apiRequest(
  method,
  path,
  { body, auth = true, signal } = {},
) {
  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      throw new DOMException('Aborted', 'AbortError');
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth) {
    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    let payload = null;
    if (response.status !== 204) {
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
    }

    if (!response.ok) {
      if (response.status === 401 && auth) {
        clearToken();
        if (unauthorizedHandler) {
          unauthorizedHandler();
        }
      }
      throw new ApiError(
        response.status,
        formatDetailMessage(payload?.detail, response.status),
      );
    }

    return payload;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error?.name === 'AbortError' && !timedOut && signal?.aborted) {
      throw error;
    }
    throw new ApiError(0, NETWORK_ERROR_MESSAGE);
  } finally {
    clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export function apiGet(path, options) {
  return apiRequest('GET', path, options);
}

export function apiPost(path, body, options) {
  return apiRequest('POST', path, { ...options, body });
}

export function apiPut(path, body, options) {
  return apiRequest('PUT', path, { ...options, body });
}

export function apiPatch(path, body, options) {
  return apiRequest('PATCH', path, { ...options, body });
}

export function apiDelete(path, options) {
  return apiRequest('DELETE', path, options);
}
