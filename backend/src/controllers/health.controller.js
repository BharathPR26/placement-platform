import * as healthService from '../services/health.service.js';
import { sendSuccess } from '../utils/response.js';

export async function getHealth(_req, res) {
  const health = await healthService.getHealth();
  sendSuccess(res, health);
}
