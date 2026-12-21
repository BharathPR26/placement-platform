import request from 'supertest';
import { createApp } from '../src/app.js';

const app = createApp();

describe('GET /api/health', () => {
  test('returns the success envelope with API status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      status: 'ok',
      environment: 'test',
      ml_reachable: expect.any(Boolean),
      assessments: {available:true,gemini_configured:false},
    });
    expect(new Date(res.body.data.timestamp).toString()).not.toBe('Invalid Date');
    expect(res.body).not.toHaveProperty('error');
  });

  test('is public: works without an Authorization header', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });

  test('sets an X-Request-Id header and reuses one sent by the client', async () => {
    const generated = await request(app).get('/api/health');
    expect(generated.headers['x-request-id']).toBeTruthy();

    const echoed = await request(app).get('/api/health').set('X-Request-Id', 'trace-123');
    expect(echoed.headers['x-request-id']).toBe('trace-123');
  });

  test('does not advertise the framework', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});

describe('error envelope on the real app', () => {
  test('unknown route returns NOT_FOUND in the error envelope', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(typeof res.body.error.message).toBe('string');
  });

  test('malformed JSON returns VALIDATION_ERROR', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{ not valid json');

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } });
  });

  test('CORS allows the configured origin only', async () => {
    const allowed = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const denied = await request(app).get('/api/health').set('Origin', 'http://evil.example');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });
});
