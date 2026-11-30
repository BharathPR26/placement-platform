import { AppError } from '../utils/errors.js';
import { authenticateToken } from '../services/auth.service.js';

/**
 * Requires a valid Supabase access token (SDD 6.4).
 *   Authorization: Bearer <access_token>
 * On success sets:
 *   req.user        { auth_user_id, role, email, full_name, student_id }
 *   req.accessToken the raw token (needed by logout)
 * Missing or invalid token -> 401 UNAUTHENTICATED, expired token -> 401 TOKEN_EXPIRED.
 */
export async function authenticate(req, _res, next) {
  const [scheme, token, ...extra] = (req.headers.authorization ?? '').trim().split(/\s+/);

  if (scheme?.toLowerCase() !== 'bearer' || !token || extra.length > 0) {
    throw new AppError('UNAUTHENTICATED', 'Missing or malformed Authorization header');
  }

  req.user = await authenticateToken(token);
  req.accessToken = token;
  next();
}
