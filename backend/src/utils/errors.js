/**
 * Canonical error codes and their HTTP status (SDD 12.1). Frozen: do not rename.
 */
export const ERROR_STATUS = Object.freeze({
  VALIDATION_ERROR: 400,
  PROFILE_INCOMPLETE: 400,
  EMAIL_DOMAIN_NOT_ALLOWED: 400,
  UNAUTHENTICATED: 401,
  TOKEN_EXPIRED: 401,
  INVALID_CREDENTIALS: 401,
  FORBIDDEN: 403,
  EMAIL_NOT_CONFIRMED: 403,
  NOT_FOUND: 404,
  COLLEGE_RECORD_NOT_FOUND: 404,
  RECORD_ALREADY_CLAIMED: 409,
  EMAIL_ALREADY_REGISTERED: 409,
  COMPANY_INACTIVE: 409,
  FILE_TOO_LARGE: 413,
  UNSUPPORTED_FILE_TYPE: 415,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  ML_UNAVAILABLE: 503,
  AUTH_UNAVAILABLE: 503,
});

/**
 * An expected, client-visible error. Throw this from services and controllers;
 * the central error handler turns it into the error envelope.
 */
export class AppError extends Error {
  /**
   * @param {keyof typeof ERROR_STATUS} code
   * @param {string} message  Safe, human-readable message.
   * @param {Array<{field?: string, message: string}>} [details]  Optional field errors.
   */
  constructor(code, message, details) {
    super(message);
    if (!(code in ERROR_STATUS)) {
      throw new Error(`Unknown error code: ${code}`);
    }
    this.name = 'AppError';
    this.code = code;
    this.status = ERROR_STATUS[code];
    this.details = details;
  }
}
