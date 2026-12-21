/**
 * API client — src/services/apiClient.js
 *
 * Rules (ADG 4, SDD 12.1):
 *  - Base URL from VITE_API_BASE_URL only. Never calls Supabase directly.
 *  - Sends Authorization: Bearer <access_token> when a token exists.
 *  - Understands the response envelope:
 *      success: { success: true, data, meta? }
 *      error:   { success: false, error: { code, message, details? } }
 *  - On error throws an ApiError with { code, message, details?, status }.
 *  - TOKEN_EXPIRED: automatically calls /auth/refresh once, retries the
 *    original request once. A single shared in-flight promise prevents
 *    parallel refreshes (refresh tokens are single-use).
 *  - UNAUTHENTICATED or failed refresh: clears tokens and redirects to /login.
 *  - Auth endpoints (/auth/register, /auth/login, /auth/refresh, /auth/logout)
 *    are NEVER auto-refreshed.
 */

/** ── Environment ───────────────────────────────────────────────────────── */
function getBaseUrl() {
  const url = import.meta.env.VITE_API_BASE_URL;
  if (!url) {
    throw new Error(
      '[apiClient] VITE_API_BASE_URL is not set. ' +
        'Copy .env.example to .env and restart the dev server.'
    );
  }
  return url === '/api' ? window.location.origin + '/api' : url.replace(/\/$/, '');
}

/** ── Token store ────────────────────────────────────────────────────────
 *  Stores BOTH access_token and refresh_token in localStorage.
 *  Tokens are never logged or put in URLs.
 */
const project=import.meta.env.VITE_PLACEMENT_PROJECT;
const namespace=project?'placement.'+project+'.':'';
const ACCESS_KEY=namespace+'access_token';
const REFRESH_KEY=namespace+'refresh_token';

export const tokenStore = {
  getAccess()  { return localStorage.getItem(ACCESS_KEY); },
  getRefresh() { return localStorage.getItem(REFRESH_KEY); },

  /** Keep backwards-compat: tokenStore.get() returns the access token. */
  get()        { return this.getAccess(); },

  set(token) {
    if (token) localStorage.setItem(ACCESS_KEY, token);
    else       localStorage.removeItem(ACCESS_KEY);
  },

  setTokens(accessToken, refreshToken) {
    if (accessToken)  localStorage.setItem(ACCESS_KEY, accessToken);
    else              localStorage.removeItem(ACCESS_KEY);
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
    else              localStorage.removeItem(REFRESH_KEY);
  },

  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

/** ── ApiError ────────────────────────────────────────────────────────── */
export class ApiError extends Error {
  constructor({ code, message, details, status }) {
    super(message);
    this.name    = 'ApiError';
    this.code    = code;
    this.message = message;
    this.details = details ?? null;
    this.status  = status ?? 0;
  }
}

/** ── Auth-endpoint guard ─────────────────────────────────────────────── */
const AUTH_PATHS = ['/auth/register', '/auth/login', '/auth/refresh', '/auth/logout'];

function isAuthPath(path) {
  return AUTH_PATHS.some((p) => path.startsWith(p));
}

/** ── Shared in-flight refresh promise ──────────────────────────────────
 *  Prevents parallel calls each trying to consume the single-use token.
 */
let _refreshPromise = null;

async function doRefresh() {
  const refreshToken = tokenStore.getRefresh();
  if (!refreshToken) throw new Error('No refresh token');

  const url      = new URL(`${getBaseUrl()}/auth/refresh`);
  const response = await fetch(url.toString(), {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ refresh_token: refreshToken }),
  });

  const envelope = await response.json();
  if (!envelope.success) {
    const e = envelope.error ?? {};
    throw new ApiError({ code: e.code ?? 'UNAUTHENTICATED', message: e.message ?? 'Session expired.', status: response.status });
  }

  const { access_token, refresh_token } = envelope.data;
  tokenStore.setTokens(access_token, refresh_token);
  return access_token;
}

function refreshOnce() {
  if (!_refreshPromise) {
    _refreshPromise = doRefresh().finally(() => { _refreshPromise = null; });
  }
  return _refreshPromise;
}

/** ── Redirect helper ────────────────────────────────────────────────── */
function redirectToLogin() {
  tokenStore.clear();
  // Use window.location so we work outside React tree too.
  if (typeof window !== 'undefined') {
    const current = window.location.pathname + window.location.search;
    const target  = current && current !== '/login' ? `/login?next=${encodeURIComponent(current)}` : '/login';
    window.location.replace(target);
  }
}

/** ── Build request headers ─────────────────────────────────────────── */
function buildHeaders(body, accessToken) {
  const headers = {};
  const token   = accessToken ?? tokenStore.getAccess();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

/** ── Core fetch ─────────────────────────────────────────────────────── */
async function rawFetch(url, fetchOptions, body) {
  let response;
  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(45000),
      ...fetchOptions,
      headers: {
        ...buildHeaders(body, fetchOptions._accessToken),
        ...fetchOptions.headers,
      },
      body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError({ code: 'NETWORK_ERROR', message: 'Unable to reach the server. Check your connection.', status: 0 });
  }

  let envelope;
  try {
    envelope = await response.json();
  } catch {
    throw new ApiError({ code: 'PARSE_ERROR', message: `Unexpected response from server (HTTP ${response.status}).`, status: response.status });
  }

  if (envelope.success === true) {
    return { data: envelope.data, meta: envelope.meta };
  }

  const err = envelope.error ?? {};
  throw new ApiError({ code: err.code ?? 'INTERNAL_ERROR', message: err.message ?? `Request failed with status ${response.status}.`, details: err.details ?? null, status: response.status });
}

/** ── Main request function ─────────────────────────────────────────── */
async function request(path, options = {}) {
  const { params, body, ...fetchOptions } = options;

  const url = new URL(`${getBaseUrl()}${path}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    });
  }

  try {
    return await rawFetch(url.toString(), fetchOptions, body);
  } catch (err) {
    // Only attempt token refresh for TOKEN_EXPIRED on non-auth paths.
    if (err instanceof ApiError && err.code === 'TOKEN_EXPIRED' && !isAuthPath(path)) {
      let newAccessToken;
      try {
        newAccessToken = await refreshOnce();
      } catch {
        redirectToLogin();
        throw err;
      }
      // Retry the original request once with the new token.
      try {
        return await rawFetch(url.toString(), { ...fetchOptions, _accessToken: newAccessToken }, body);
      } catch (retryErr) {
        if (retryErr instanceof ApiError && (retryErr.code === 'UNAUTHENTICATED' || retryErr.code === 'TOKEN_EXPIRED')) {
          redirectToLogin();
        }
        throw retryErr;
      }
    }

    // UNAUTHENTICATED on non-auth paths → clear and redirect.
    if (err instanceof ApiError && err.code === 'UNAUTHENTICATED' && !isAuthPath(path)) {
      redirectToLogin();
    }

    throw err;
  }
}

/** ── Public convenience API ──────────────────────────────────────────── */
// One bounded cache per signed-in session. Never reuse a result after a write.
const reads = new Map();
let session;
function cached(path,options){
  const method=options.method;
  const read=method==='GET'||(method==='POST'&&['/dashboard/practice','/dashboard/student'].includes(path));
  const scoped=['/profile/me','/skills','/companies','/certificates','/dashboard/student',
    '/dashboard/practice','/dashboard/readiness','/dashboard/archive','/predictions/history'];
  const token=tokenStore.getAccess();
  if(session!==token){reads.clear();session=token;}
  if(!read){
    const clear=()=>{
      if(['/dashboard/snapshots','/dashboard/workspace'].includes(path)){
        if(path.endsWith('snapshots'))for(const k of reads.keys())if(k.startsWith('/dashboard/archive:'))reads.delete(k);
      }else reads.clear();
    };
    clear();
    return request(path,options).finally(clear);
  }
  if(!token||!scoped.includes(path))return request(path,options);
  const suffix=':'+JSON.stringify([options.params,options.body]);
  const key=path+suffix;
  const hits=path==='/dashboard/readiness'||path==='/dashboard/practice'?['/dashboard/student'+suffix,key]:[key];
  for(const k of hits){
    const entry=reads.get(k);
    if(entry&&entry.until>Date.now())return entry.promise;
  }
  if(reads.size>=40)reads.delete(reads.keys().next().value);
  const promise=request(path,options);
  reads.set(key,{promise,until:Date.now()+60000});
  promise.catch(()=>{if(reads.get(key)?.promise===promise)reads.delete(key);});
  return promise;
}
if(typeof window!=='undefined')window.addEventListener('storage',()=>reads.clear());
export const apiClient = {
  get(path, options = {})       { return cached(path, { ...options, method: 'GET' }); },
  post(path, body, options = {}) { return cached(path, { ...options, method: 'POST', body }); },
  put(path, body, options = {})  { return cached(path, { ...options, method: 'PUT', body }); },
  delete(path, options = {})    { return cached(path, { ...options, method: 'DELETE' }); },
};

export default apiClient;
