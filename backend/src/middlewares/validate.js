import { AppError } from '../utils/errors.js';

/**
 * Validation helper (ADG 7: every input is validated with Zod before any work is done).
 *
 *   router.get('/x', validate({ params: idSchema, query: paginationQuery }), controller)
 *
 * On success the parsed (coerced, defaulted) values are available as
 *   req.validated.params / req.validated.query / req.validated.body
 * The raw req.* objects are left untouched.
 *
 * On failure it raises VALIDATION_ERROR with `details`: a list of
 *   { field, location, message }
 */
export function validate({ params, query, body } = {}) {
  const sources = { params, query, body };

  return (req, _res, next) => {
    const validated = {};
    const details = [];

    for (const [location, schema] of Object.entries(sources)) {
      if (!schema) continue;

      const result = schema.safeParse(req[location] ?? {});
      if (result.success) {
        validated[location] = result.data;
      } else {
        for (const issue of result.error.issues) {
          details.push({
            field: issue.path.join('.') || location,
            location,
            message: issue.message,
          });
        }
      }
    }

    if (details.length > 0) {
      return next(new AppError('VALIDATION_ERROR', 'Request validation failed', details));
    }

    req.validated = validated;
    return next();
  };
}
