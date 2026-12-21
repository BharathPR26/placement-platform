/**
 * apiClient.test.js — unit tests for src/services/apiClient.js
 *
 * Tests the envelope parsing and error-throwing behaviour
 * without hitting a real network.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
// VITE_API_BASE_URL is set in vite.config.js test.env — available before import.
import { apiClient, ApiError, tokenStore } from '../services/apiClient.js';

function mockFetch(response) {
  global.fetch = vi.fn().mockResolvedValue({
    json: () => Promise.resolve(response),
  });
}

function mockFetchReject(err) {
  global.fetch = vi.fn().mockRejectedValue(err);
}

describe('apiClient', () => {
  beforeEach(() => {
    tokenStore.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns data from a success envelope', async () => {
    mockFetch({ success: true, data: { status: 'ok' } });
    const { data } = await apiClient.get('/health');
    expect(data).toEqual({ status: 'ok' });
  });

  it('shares dashboard calculations until inputs, account or profile change', async () => {
    tokenStore.setTokens('first','refresh');
    mockFetch({success:true,data:{overall_readiness:{score:40}}});
    const scores={scores:[{skill:'Java',score:50}]};
    await Promise.all([apiClient.post('/dashboard/student',scores),apiClient.post('/dashboard/practice',scores)]);
    expect(fetch).toHaveBeenCalledTimes(1);
    await apiClient.post('/dashboard/practice',{scores:[{skill:'Java',score:90}]});
    expect(fetch).toHaveBeenCalledTimes(2);
    await apiClient.put('/profile/portfolio',{projects:[]});
    await apiClient.post('/dashboard/practice',scores);
    expect(fetch).toHaveBeenCalledTimes(4);
    tokenStore.setTokens('second','refresh2');
    await apiClient.post('/dashboard/practice',scores);
    expect(fetch).toHaveBeenCalledTimes(5);
  });

  it('retries failed reads and expires successful ones after one minute',async()=>{
    tokenStore.setTokens('expiry','refresh');
    mockFetch({success:true,data:[]});
    fetch.mockRejectedValueOnce(Error('unavailable'));
    await expect(apiClient.get('/skills')).rejects.toMatchObject({code:'NETWORK_ERROR'});
    await apiClient.get('/skills');
    await apiClient.get('/skills');
    expect(fetch).toHaveBeenCalledTimes(2);
    vi.spyOn(Date,'now').mockReturnValue(Date.now()+61000);
    await apiClient.get('/skills');
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('returns meta from a paginated success envelope', async () => {
    mockFetch({
      success: true,
      data: [],
      meta: { page: 1, page_size: 20, total: 0 },
    });
    const { data, meta } = await apiClient.get('/companies');
    expect(data).toEqual([]);
    expect(meta.total).toBe(0);
  });

  it('throws ApiError from an error envelope', async () => {
    mockFetch({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Resource not found.' },
    });
    await expect(apiClient.get('/missing')).rejects.toMatchObject({
      name: 'ApiError',
      code: 'NOT_FOUND',
      message: 'Resource not found.',
    });
  });

  it('throws ApiError with details from a validation error envelope', async () => {
    mockFetch({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input.',
        details: [{ field: 'email', message: 'Required.' }],
      },
    });
    let err;
    try {
      await apiClient.post('/auth/register', {});
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(ApiError);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.details).toHaveLength(1);
    expect(err.details[0].field).toBe('email');
  });

  it('throws ApiError with code NETWORK_ERROR on fetch failure', async () => {
    mockFetchReject(new TypeError('Failed to fetch'));
    await expect(apiClient.get('/health')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });

  it('sends Authorization header when a token is stored', async () => {
    tokenStore.set('test-token-abc');
    mockFetch({ success: true, data: {} });
    await apiClient.get('/auth/me');
    const [, options] = global.fetch.mock.calls[0];
    expect(options.headers['Authorization']).toBe('Bearer test-token-abc');
  });

  it('omits Authorization header when no token is stored', async () => {
    mockFetch({ success: true, data: {} });
    await apiClient.get('/health');
    const [, options] = global.fetch.mock.calls[0];
    expect(options.headers['Authorization']).toBeUndefined();
  });

  it('sets Content-Type to application/json for JSON bodies', async () => {
    mockFetch({ success: true, data: {} });
    await apiClient.post('/auth/login', { email: 'a@b.com', password: 'x' });
    const [, options] = global.fetch.mock.calls[0];
    expect(options.headers['Content-Type']).toBe('application/json');
  });

  it('does NOT set Content-Type for FormData bodies', async () => {
    mockFetch({ success: true, data: {} });
    await apiClient.post('/certificates', new FormData());
    const [, options] = global.fetch.mock.calls[0];
    expect(options.headers['Content-Type']).toBeUndefined();
  });
});
