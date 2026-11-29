/**
 * Health service — src/services/health.js
 *
 * Thin wrapper around GET /api/health (SDD §12.2 — Public endpoint).
 * Returns the envelope data as-is; callers handle errors.
 */
import apiClient from './apiClient.js';

/**
 * Check API health.
 * @returns {Promise<{ status: string, ml_reachable?: boolean, [key: string]: any }>}
 */
export async function fetchHealth() {
  const { data } = await apiClient.get('/health');
  return data;
}
