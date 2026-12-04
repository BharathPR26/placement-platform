import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
export async function mlRequest(path, body) {
  try {
    if (!env.ML_INTERNAL_KEY || !env.ML_SERVICE_URL) throw new Error();
    const response = await fetch(new URL(path, env.ML_SERVICE_URL), {
      method: body ? 'POST' : 'GET', redirect:'error',
      headers: {'Content-Type':'application/json', 'X-Internal-Key':env.ML_INTERNAL_KEY},
      body: body ? JSON.stringify(body) : undefined, signal:AbortSignal.timeout(path === '/health' ? 1500 : 10000),
    });
    if (!response.ok) throw new Error();
    return await response.json();
  } catch {
    throw new AppError('ML_UNAVAILABLE','The readiness model is unavailable');
  }
}
