/**
 * Response envelope (SDD 12.1).
 *   success: { success: true,  data, meta? }   meta only for paginated lists
 *   error:   { success: false, error: { code, message, details? } }
 */

export function successBody(data, meta) {
  return meta ? { success: true, data, meta } : { success: true, data };
}

export function errorBody(code, message, details) {
  const error = { code, message };
  if (details && details.length > 0) {
    error.details = details;
  }
  return { success: false, error };
}

export function sendSuccess(res, data, { status = 200, meta } = {}) {
  return res.status(status).json(successBody(data, meta));
}
