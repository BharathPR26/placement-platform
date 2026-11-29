/**
 * useHealthCheck — src/hooks/useHealthCheck.js
 *
 * Calls GET /api/health on mount and returns loading / error / data state.
 */
import { useState, useEffect } from 'react';
import { fetchHealth } from '../services/health.js';
import { ApiError } from '../services/apiClient.js';

/**
 * @returns {{ loading: boolean, data: object|null, error: ApiError|null, refetch: Function }}
 */
export function useHealthCheck() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  async function check() {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchHealth();
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError({
        code: 'UNKNOWN_ERROR',
        message: err?.message ?? 'An unexpected error occurred.',
        status: 0,
      }));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    check();
  }, []);

  return { loading, data, error, refetch: check };
}
