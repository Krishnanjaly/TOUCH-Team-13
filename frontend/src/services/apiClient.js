/**
 * apiClient.js
 * Centralized API client for TOUCH Backend.
 * Resolves backend URL dynamically for localhost/LAN and attaches user identity & Firebase ID tokens.
 */

let currentAuthUser = null;

export function setActiveAuthUser(user) {
  currentAuthUser = user || null;
}

export function getApiBaseUrl() {
  const env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {};
  const configured = env.VITE_API_URL;
  const hostname = typeof window !== 'undefined' && window.location?.hostname ? window.location.hostname : 'localhost';

  if (configured && !configured.includes('localhost')) {
    return configured.replace(/\/$/, '');
  }
  return `http://${hostname}:5000`;
}

export async function getAuthHeaders() {
  const headers = {};
  if (currentAuthUser?.uid) {
    headers['x-user-id'] = currentAuthUser.uid;
  }
  if (currentAuthUser && typeof currentAuthUser.getIdToken === 'function') {
    try {
      const token = await currentAuthUser.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Ignore token refresh errors; fall back to x-user-id
    }
  }
  return headers;
}

export async function apiFetch(path, options = {}) {
  const baseUrl = getApiBaseUrl();
  const authHeaders = await getAuthHeaders();
  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed with HTTP ${res.status}`);
    err.status = res.status;
    err.code = data.code || 'API_ERROR';
    err.fallbackHint = data.fallbackHint;
    err.data = data;
    throw err;
  }
  return data;
}
