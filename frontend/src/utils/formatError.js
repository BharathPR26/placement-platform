/**
 * src/utils/formatError.js
 *
 * Maps ApiError codes to user-friendly messages.
 * Sprint 2 adds all auth-specific codes as required by the prompt.
 */
import { ApiError } from '../services/apiClient.js';

/** Code → user-facing message map. */
const CODE_MESSAGES = {
  EMAIL_DOMAIN_NOT_ALLOWED:
    'This email domain is not enabled for registration. Contact your placement office.',
  COLLEGE_RECORD_NOT_FOUND:
    'We could not find a college record matching this USN and email. ' +
    'Check both, or contact your placement office.',
  RECORD_ALREADY_CLAIMED:
    'This USN is already registered. Try logging in.',
  EMAIL_ALREADY_REGISTERED:
    'This email already has an account. Try logging in.',
  INVALID_CREDENTIALS:
    'Email or password is incorrect.',
  EMAIL_NOT_CONFIRMED:
    'Please confirm your email first. Check your inbox for the confirmation link.',
  FORBIDDEN:
    'This account does not have access to the platform. Contact your placement office.',
  RATE_LIMITED:
    'Too many attempts. Please wait a few minutes and try again.',
  NETWORK_ERROR:
    'Unable to reach the server. Check your connection.',
  AUTH_UNAVAILABLE: 'Placement Predictor is running, but the sign-in service is unavailable. Please retry later.',
  INTERNAL_ERROR:
    'Something went wrong. Please try again.',
};

/**
 * Returns a user-friendly string for any thrown value.
 * Falls back to the error's own message, then a generic string.
 *
 * @param {unknown} err
 * @returns {string}
 */
export function formatError(err) {
  if (err instanceof ApiError) {
    return CODE_MESSAGES[err.code] ?? err.message ?? 'Something went wrong. Please try again.';
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'Something went wrong. Please try again.';
}

/**
 * Maps a backend error.details array to a field-name → message object.
 * details items: { field, location, message }
 *
 * @param {Array<{field: string, message: string}>|null} details
 * @returns {Record<string, string>}
 */
export function mapFieldErrors(details) {
  if (!Array.isArray(details)) return {};
  return details.reduce((acc, d) => {
    if (d.field && !acc[d.field]) acc[d.field] = d.message;
    return acc;
  }, {});
}
