/**
 * src/utils/formatError.js
 *
 * Formats an ApiError for display. Keeps error presentation in one place.
 */
import { ApiError } from '../services/apiClient.js';

/**
 * Returns a user-friendly string for any thrown value.
 * @param {unknown} err
 * @returns {string}
 */
export function formatError(err) {
  if (err instanceof ApiError) {
    return err.message || 'An unexpected error occurred.';
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'An unexpected error occurred.';
}
