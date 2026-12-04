import { AppError } from '../utils/errors.js';

const VALID_ROLES = ['student', 'tpo', 'admin', 'department_admin'];

/**
 * Role guard (SDD 6.4). Use after `authenticate`:
 *   router.get('/x', authenticate, authorize('tpo', 'admin'), controller)
 * Wrong role -> 403 FORBIDDEN.
 */
export function authorize(...roles) {
  if (roles.length === 0 || roles.some((role) => !VALID_ROLES.includes(role))) {
    // A typo here would silently lock everyone out or let everyone in: fail at startup.
    throw new Error(`authorize() needs one or more of: ${VALID_ROLES.join(', ')}`);
  }

  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('UNAUTHENTICATED', 'Authentication is required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('FORBIDDEN', 'You do not have access to this resource'));
    }
    return next();
  };
}
