/**
 * API client — src/services/apiClient.js
 *
 * Rules (ADG 4, SDD 12.1):
 *  - Base URL from VITE_API_BASE_URL only. Never calls Supabase directly.
 *  - Sends Authorization: Bearer <token> when a token is in localStorage.
 *  - Understands the response envelope:
 *      success: { success: true, data, meta? }
 *      error:   { success: false, error: { code, message, details? } }
 *  - On error throws an ApiError with { code, message, details?, status }.
 *  - Token storage key: 'access_token'.
 */

/**
 * Returns the base URL from the environment, throwing a clear error
 * if it is missing. Evaluated lazily (inside request()) so tests can
 * stub import.meta.env before the first call.
 */
function getBaseUrl() {
  const url = import.meta.env.VITE_API_BASE_URL;
  if (!url) {
    throw new Error(
      '[apiClient] VITE_API_BASE_URL is not set. ' +
        'Copy .env.example to .env and restart the dev server.'
    );
  }
  return url;
}

/** Token helpers — isolated so the auth layer can swap them later. */
const TOKEN_KEY = 'access_token';

export const tokenStore = {
  get() {
    return localStorage.getItem(TOKEN_KEY);
  },
  set(token) {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
  },
};

/**
 * Structured error thrown by the API client.
 *
 * Properties:
 *   code    — SDD §12.1 error code (e.g. 'NOT_FOUND', 'UNAUTHENTICATED')
 *   message — Human-readable message from the envelope or fetch failure
 *   details — Optional array of field-level validation errors
 *   status  — HTTP status code (0 when network-level failure)
 */
export class ApiError extends Error {
  constructor({ code, message, details, status }) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.message = message;
    this.details = details ?? null;
    this.status = status ?? 0;
  }
}

/**
 * Build request headers.
 * Always sets Content-Type for non-FormData bodies.
 * Adds Authorization when a token exists.
 */
function buildHeaders(body) {
  const headers = {};

  const token = tokenStore.get();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Don't set Content-Type for FormData — the browser sets it with the boundary.
  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  return headers;
}

/**
 * Core fetch wrapper.
 *
 * @param {string} path   — path relative to BASE_URL, starting with /
 * @param {RequestInit & { params?: Record<string, any> }} options
 * @returns {Promise<{ data: any, meta?: any }>}
 * @throws {ApiError}
 */
async function request(path, options = {}) {
  const { params, body, ...fetchOptions } = options;

  // Build URL with optional query params
  const url = new URL(`${getBaseUrl()}${path}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) {
        url.searchParams.set(k, String(v));
      }
    });
  }

  // Serialize body
  let serializedBody;
  if (body instanceof FormData) {
    serializedBody = body;
  } else if (body !== undefined) {
    serializedBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url.toString(), {
      ...fetchOptions,
      headers: {
        ...buildHeaders(body),
        ...fetchOptions.headers,
      },
      body: serializedBody,
    });
  } catch (networkError) {
    // Network failure (offline, CORS pre-flight block, etc.)
    throw new ApiError({
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the server. Check your connection.',
      status: 0,
    });
  }

  // Parse JSON — the backend always returns JSON.
  let envelope;
  try {
    envelope = await response.json();
  } catch {
    throw new ApiError({
      code: 'PARSE_ERROR',
      message: `Unexpected response from server (HTTP ${response.status}).`,
      status: response.status,
    });
  }

  // Handle the success envelope
  if (envelope.success === true) {
    return { data: envelope.data, meta: envelope.meta };
  }

  // Handle the error envelope  { success: false, error: { code, message, details? } }
  const err = envelope.error ?? {};
  throw new ApiError({
    code: err.code ?? 'INTERNAL_ERROR',
    message: err.message ?? `Request failed with status ${response.status}.`,
    details: err.details ?? null,
    status: response.status,
  });
}

/** Convenience methods -------------------------------------------------- */

export const apiClient = {
  /**
   * GET /path
   * @param {string} path
   * @param {{ params?: Record<string, any>, headers?: Record<string, string> }} options
   */
  get(path, options = {}) {
    return request(path, { ...options, method: 'GET' });
  },

  /**
   * POST /path
   * @param {string} path
   * @param {any} body — plain object (JSON) or FormData
   * @param {RequestInit} options
   */
  post(path, body, options = {}) {
    return request(path, { ...options, method: 'POST', body });
  },

  /**
   * PUT /path
   * @param {string} path
   * @param {any} body
   * @param {RequestInit} options
   */
  put(path, body, options = {}) {
    return request(path, { ...options, method: 'PUT', body });
  },

  /**
   * DELETE /path
   * @param {string} path
   * @param {RequestInit} options
   */
  delete(path, options = {}) {
    return request(path, { ...options, method: 'DELETE' });
  },
};

export default apiClient;
