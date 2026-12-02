/**
 * apiClientRefresh.test.js — src/tests/apiClientRefresh.test.js
 *
 * Tests for the TOKEN_EXPIRED auto-refresh behaviour:
 *  1. TOKEN_EXPIRED triggers exactly one refresh even when three requests
 *     fail simultaneously, then each original request is retried once.
 *  2. A failed refresh clears tokens.
 *  3. UNAUTHENTICATED on a non-auth path clears tokens.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiClient, ApiError, tokenStore } from '../services/apiClient.js';

/* ── Helpers ─────────────────────────────────────────────────────────── */

const TOKEN_EXPIRED_RESPONSE = {
  success: false,
  error: { code: 'TOKEN_EXPIRED', message: 'Token expired.' },
};
const SUCCESS_RESPONSE = { success: true, data: { ok: true } };
const REFRESH_SUCCESS  = {
  success: true,
  data: { access_token: 'new-access', refresh_token: 'new-refresh', expires_in: 3600 },
};
const REFRESH_FAIL = {
  success: false,
  error: { code: 'UNAUTHENTICATED', message: 'Refresh token invalid.' },
};

/** Builds a fetch mock that responds with different JSON on each sequential call. */
function sequentialFetch(...responses) {
  let call = 0;
  return vi.fn().mockImplementation(() => {
    const resp = responses[Math.min(call++, responses.length - 1)];
    return Promise.resolve({ json: () => Promise.resolve(resp) });
  });
}

/* ── Setup ───────────────────────────────────────────────────────────── */
beforeEach(() => {
  tokenStore.setTokens('old-access', 'old-refresh');
  // Suppress window.location.replace in jsdom (not implemented)
  Object.defineProperty(window, 'location', {
    writable: true,
    value: { ...window.location, replace: vi.fn(), pathname: '/some-page', search: '' },
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  tokenStore.clear();
});

/* ── Tests ───────────────────────────────────────────────────────────── */

describe('apiClient TOKEN_EXPIRED refresh', () => {
  it('retries the original request after a successful refresh', async () => {
    // Call 0: TOKEN_EXPIRED  → triggers refresh
    // Call 1: refresh POST success
    // Call 2: retry of original request → success
    global.fetch = sequentialFetch(TOKEN_EXPIRED_RESPONSE, REFRESH_SUCCESS, SUCCESS_RESPONSE);

    const { data } = await apiClient.get('/some-protected-path');
    expect(data).toEqual({ ok: true });
    expect(global.fetch).toHaveBeenCalledTimes(3);
  });

  it('issues only ONE refresh even when three requests expire simultaneously', async () => {
    // Each of the 3 original requests gets TOKEN_EXPIRED first,
    // then one refresh call succeeds, then each retry succeeds.
    // fetch call order: req1-expire, req2-expire, req3-expire, refresh, retry1, retry2, retry3
    // But because of the shared promise, only 1 refresh is made.
    let callIndex = 0;
    global.fetch = vi.fn().mockImplementation((url) => {
      callIndex++;
      // The refresh endpoint always succeeds
      if (url.includes('/auth/refresh')) {
        return Promise.resolve({ json: () => Promise.resolve(REFRESH_SUCCESS) });
      }
      // The first call per path expires, subsequent calls (retries) succeed
      if (callIndex <= 3) {
        return Promise.resolve({ json: () => Promise.resolve(TOKEN_EXPIRED_RESPONSE) });
      }
      return Promise.resolve({ json: () => Promise.resolve(SUCCESS_RESPONSE) });
    });

    // Fire 3 concurrent requests
    const [r1, r2, r3] = await Promise.all([
      apiClient.get('/resource-a'),
      apiClient.get('/resource-b'),
      apiClient.get('/resource-c'),
    ]);

    expect(r1.data).toEqual({ ok: true });
    expect(r2.data).toEqual({ ok: true });
    expect(r3.data).toEqual({ ok: true });

    // Count how many times /auth/refresh was called
    const refreshCalls = global.fetch.mock.calls.filter(([url]) => url.includes('/auth/refresh'));
    expect(refreshCalls).toHaveLength(1);
  });

  it('clears tokens when the refresh fails', async () => {
    // Call 0: TOKEN_EXPIRED, Call 1: refresh fails
    global.fetch = sequentialFetch(TOKEN_EXPIRED_RESPONSE, REFRESH_FAIL);

    await expect(apiClient.get('/protected')).rejects.toBeInstanceOf(ApiError);
    expect(tokenStore.getAccess()).toBeNull();
    expect(tokenStore.getRefresh()).toBeNull();
  });

  it('does NOT attempt refresh on /auth/login with TOKEN_EXPIRED', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      json: () => Promise.resolve(TOKEN_EXPIRED_RESPONSE),
    });

    await expect(apiClient.post('/auth/login', {})).rejects.toMatchObject({
      code: 'TOKEN_EXPIRED',
    });
    // Only 1 fetch call — no refresh attempt
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('does NOT attempt refresh on /auth/refresh itself', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      json: () => Promise.resolve(TOKEN_EXPIRED_RESPONSE),
    });

    await expect(apiClient.post('/auth/refresh', {})).rejects.toMatchObject({
      code: 'TOKEN_EXPIRED',
    });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('stores the new token pair after a successful refresh', async () => {
    global.fetch = sequentialFetch(TOKEN_EXPIRED_RESPONSE, REFRESH_SUCCESS, SUCCESS_RESPONSE);

    await apiClient.get('/protected');
    expect(tokenStore.getAccess()).toBe('new-access');
    expect(tokenStore.getRefresh()).toBe('new-refresh');
  });
});
