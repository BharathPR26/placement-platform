import { env } from '../config/env.js';

/**
 * API health (SDD 12.2). `ml_reachable` is a fixed false until Sprint 4 adds the
 * ML service client and a real reachability check.
 */
export async function getHealth() {
  return {
    status: 'ok',
    environment: env.NODE_ENV,
    ml_reachable: false,
    timestamp: new Date().toISOString(),
  };
}
