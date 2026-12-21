import express from 'express';
import request from 'supertest';
import { z } from 'zod';
import { AppError, ERROR_STATUS } from '../src/utils/errors.js';
import { successBody, errorBody } from '../src/utils/response.js';
import { validate } from '../src/middlewares/validate.js';
import { notFoundHandler, errorHandler } from '../src/middlewares/errorHandler.js';

/** Tiny app that exercises the shared middleware without any real routes. */
function buildApp() {
  const app = express();
  app.use(express.json());

  app.post(
    '/echo/:id',
    validate({
      params: z.object({ id: z.string().uuid() }),
      query: z.object({ page: z.coerce.number().int().min(1).default(1) }),
      body: z.object({ email: z.string().email(), age: z.number().int().min(18) }),
    }),
    (req, res) => res.json({ validated: req.validated }),
  );

  app.get('/boom-app-error', () => {
    throw new AppError('COMPANY_INACTIVE', 'This company is not active');
  });
  app.get('/boom-async', async () => {
    throw new Error('database password is hunter2');
  });

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

const app = buildApp();
const UUID = '3f2b8a0e-6c1d-4e55-9a77-0d1f2c3b4a5e';

describe('envelope builders', () => {
  test('successBody adds meta only when given', () => {
    expect(successBody({ a: 1 })).toEqual({ success: true, data: { a: 1 } });
    expect(successBody([1], { page: 1, page_size: 20, total: 1 })).toEqual({
      success: true,
      data: [1],
      meta: { page: 1, page_size: 20, total: 1 },
    });
  });

  test('errorBody adds details only when non-empty', () => {
    expect(errorBody('NOT_FOUND', 'nope')).toEqual({
      success: false,
      error: { code: 'NOT_FOUND', message: 'nope' },
    });
    expect(errorBody('VALIDATION_ERROR', 'bad', [{ field: 'x', message: 'y' }]).error.details).toHaveLength(1);
    expect(errorBody('VALIDATION_ERROR', 'bad', []).error).not.toHaveProperty('details');
  });
});

describe('AppError', () => {
  test('maps every documented code to its HTTP status', () => {
    const expected = {
      VALIDATION_ERROR: 400, PROFILE_INCOMPLETE: 400, EMAIL_DOMAIN_NOT_ALLOWED: 400,
      UNAUTHENTICATED: 401, TOKEN_EXPIRED: 401, INVALID_CREDENTIALS: 401,
      FORBIDDEN: 403, EMAIL_NOT_CONFIRMED: 403,
      NOT_FOUND: 404, COLLEGE_RECORD_NOT_FOUND: 404,
      RECORD_ALREADY_CLAIMED: 409, EMAIL_ALREADY_REGISTERED: 409, COMPANY_INACTIVE: 409,
      FILE_TOO_LARGE: 413, UNSUPPORTED_FILE_TYPE: 415, RATE_LIMITED: 429,
      INTERNAL_ERROR: 500, ML_UNAVAILABLE: 503, AUTH_UNAVAILABLE: 503,
    };
    expect(ERROR_STATUS).toEqual(expected);
    for (const [code, status] of Object.entries(expected)) {
      expect(new AppError(code, 'm').status).toBe(status);
    }
  });

  test('rejects unknown codes so typos fail loudly', () => {
    expect(() => new AppError('NOT_A_CODE', 'm')).toThrow(/Unknown error code/);
  });
});

describe('errorHandler', () => {
  test('AppError becomes its own status, code and message', async () => {
    const res = await request(app).get('/boom-app-error');
    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      success: false,
      error: { code: 'COMPANY_INACTIVE', message: 'This company is not active' },
    });
  });

  test('unexpected errors return a generic INTERNAL_ERROR and leak nothing', async () => {
    const res = await request(app).get('/boom-async');
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(res.body)).not.toMatch(/hunter2|stack|at /);
  });

  test('unknown route returns NOT_FOUND', async () => {
    const res = await request(app).get('/nothing-here');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('validate middleware', () => {
  test('passes and exposes coerced values on req.validated', async () => {
    const res = await request(app)
      .post(`/echo/${UUID}?page=3`)
      .send({ email: 'a@demo.college.edu', age: 20 });

    expect(res.status).toBe(200);
    expect(res.body.validated).toEqual({
      params: { id: UUID },
      query: { page: 3 },
      body: { email: 'a@demo.college.edu', age: 20 },
    });
  });

  test('applies defaults', async () => {
    const res = await request(app).post(`/echo/${UUID}`).send({ email: 'a@b.co', age: 30 });
    expect(res.body.validated.query).toEqual({ page: 1 });
  });

  test('reports every invalid field across params, query and body', async () => {
    const res = await request(app).post('/echo/not-a-uuid?page=0').send({ email: 'nope', age: 5 });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');

    const fields = res.body.error.details.map((d) => `${d.location}.${d.field}`).sort();
    expect(fields).toEqual(['body.age', 'body.email', 'params.id', 'query.page']);
    for (const detail of res.body.error.details) {
      expect(typeof detail.message).toBe('string');
    }
  });

  test('a missing body is reported as invalid, not a crash', async () => {
    const res = await request(app).post(`/echo/${UUID}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
