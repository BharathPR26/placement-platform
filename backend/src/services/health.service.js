import { env } from '../config/env.js';
import { mlRequest } from '../ml/client.js';

/**
 * API liveness and the current reachability of the internal ML service.
 */
export async function getHealth() {
  return {
    status: 'ok',
    environment: env.NODE_ENV,
    ml_reachable: await mlRequest('/health').then(data => data.status === 'ok', () => false),
    timestamp: new Date().toISOString(),
  };
}
