/**
 * authService.js — src/services/authService.js
 *
 * Thin wrappers over apiClient for the five auth endpoints (SDD §12.3).
 * Contains NO business logic — that lives in hooks/useAuth.jsx.
 */
import apiClient from './apiClient.js';

/**
 * POST /api/auth/register
 * Body: { usn, email, phone, password }
 * Returns: { student_id, usn, full_name, email, department, batch_year }
 * NOTE: confirm_password is NEVER sent — backend rejects unknown fields.
 */
export async function register({ usn, email, phone, password }) {
  const { data } = await apiClient.post('/auth/register', { usn, email, phone, password });
  return data;
}

export async function resendConfirmation(email) {
  await apiClient.post('/auth/resend-confirmation', { email });
}

/**
 * POST /api/auth/login
 * Body: { email, password }
 * Returns: { access_token, refresh_token, expires_in, user: { role, full_name, student_id } }
 */
export async function login({ email, password }) {
  const { data } = await apiClient.post('/auth/login', { email, password });
  return data;
}

/**
 * POST /api/auth/refresh
 * Body: { refresh_token }
 * Returns: { access_token, refresh_token, expires_in }
 * Note: refresh_token is single-use; always store the new one.
 */
export async function refresh(refreshToken) {
  const { data } = await apiClient.post('/auth/refresh', { refresh_token: refreshToken });
  return data;
}

/**
 * POST /api/auth/logout  (requires Bearer token)
 * Returns: { logged_out: true }
 */
export async function logout() {
  const { data } = await apiClient.post('/auth/logout', {});
  return data;
}

/**
 * GET /api/auth/me  (requires Bearer token)
 * Returns: { role, full_name, email, student_id }
 * student_id is null for tpo and admin.
 */
export async function me() {
  const { data } = await apiClient.get('/auth/me');
  return data;
}
