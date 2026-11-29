import { AppError } from '../utils/errors.js';
import { errorBody } from '../utils/response.js';

/** Any request that matched no route becomes a NOT_FOUND error envelope. */
export function notFoundHandler(req, _res, next) {
  next(new AppError('NOT_FOUND', `Route not found: ${req.method} ${req.path}`));
}

/**
 * The single place where errors become responses (SDD 12.1).
 * - AppError          -> its own code, status and message
 * - malformed JSON    -> VALIDATION_ERROR
 * - anything else     -> INTERNAL_ERROR with a generic message (no stack, no internals)
 */
// Express identifies error middleware by its four arguments, so `_next` must stay.
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, _next) {
  if (res.headersSent) {
    return req.socket.destroy();
  }

  if (error instanceof AppError) {
    return res.status(error.status).json(errorBody(error.code, error.message, error.details));
  }

  // body-parser errors carry a `type` and a 4xx status.
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json(errorBody('VALIDATION_ERROR', 'Request body is not valid JSON'));
  }
  if (error?.type === 'entity.too.large') {
    return res.status(400).json(errorBody('VALIDATION_ERROR', 'Request body is too large'));
  }

  req.log?.error({ err: error }, 'Unhandled error');
  return res.status(500).json(errorBody('INTERNAL_ERROR', 'Something went wrong. Please try again later.'));
}
