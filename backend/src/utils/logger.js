import pino from 'pino';
import { env } from '../config/env.js';

const levelByEnvironment = {
  test: 'silent',
  development: 'debug',
  production: 'info',
};

/**
 * Structured JSON logger. Secrets and tokens are redacted so they never reach logs.
 */
export const logger = pino({
  level: levelByEnvironment[env.NODE_ENV] ?? 'info',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.headers["x-internal-key"]',
      'req.body.password',
      'req.body.refresh_token',
    ],
    censor: '[redacted]',
  },
});
