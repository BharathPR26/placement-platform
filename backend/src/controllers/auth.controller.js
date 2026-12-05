import * as authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/response.js';

// Controllers handle HTTP only (ADG, SDD 4): read validated input, call a service, send the envelope.

export async function register(req, res) {
  const student = await authService.register(req.validated.body);
  sendSuccess(res, student, { status: 201 });
}

export async function login(req, res) {
  sendSuccess(res, await authService.login(req.validated.body));
}

export async function resendConfirmation(req, res) {
  await authService.resendConfirmation(req.validated.body);
  sendSuccess(res, { requested: true });
}

export async function refresh(req, res) {
  sendSuccess(res, await authService.refresh(req.validated.body));
}

export async function logout(req, res) {
  sendSuccess(res, await authService.logout(req.accessToken));
}

export async function me(req, res) {
  sendSuccess(res, authService.getMe(req.user));
}
