import { parseEnv, EnvValidationError } from '../src/config/env.js';

const valid = {
  ML_INTERNAL_KEY: process.env.ML_INTERNAL_KEY,
  ML_SERVICE_URL: 'http://localhost:8000',
  CORS_ORIGIN: 'http://localhost:5173, https://placement.example.edu',
  SUPABASE_URL: 'https://abc.supabase.co',
  SUPABASE_ANON_KEY: 'anon',
  SUPABASE_SERVICE_ROLE_KEY: 'service',
  ALLOWED_EMAIL_DOMAINS: 'College.EDU, demo.college.edu',
};

describe('parseEnv', () => {
  test('applies the SDD 5 defaults', () => {
    const env = parseEnv(valid);
    expect(env).toMatchObject({
      NODE_ENV: 'development',
      PORT: 4000,
      CERT_MAX_BYTES: 5242880,
      SIGNED_URL_TTL_SECONDS: 900,
      GEMINI_TIMEOUT_MS: 15000,
      READY_MIN: 75,
      NEAR_READY_MIN: 50,
      DEFAULT_WEAK_THRESHOLD: 50,
    });
  });

  test('parses comma lists, trims and lowercases domains', () => {
    const env = parseEnv(valid);
    expect(env.CORS_ORIGIN).toEqual(['http://localhost:5173', 'https://placement.example.edu']);
    expect(env.ALLOWED_EMAIL_DOMAINS).toEqual(['college.edu', 'demo.college.edu']);
  });

  test('embedded DNN runs without legacy ML or Gemini settings', () => {
    expect(parseEnv({...valid,ML_SERVICE_URL:'',ML_INTERNAL_KEY:''}).ML_INTERNAL_KEY).toBeUndefined();
    const env=parseEnv({...valid,GEMINI_API_KEY:''});
    expect(env.GEMINI_API_KEY).toBeUndefined();
  });

  test('validates ML settings when they are provided', () => {
    expect(() => parseEnv({ ...valid, ML_SERVICE_URL: 'not a url' })).toThrow(EnvValidationError);
    expect(() => parseEnv({ ...valid, ML_INTERNAL_KEY: 'short' })).toThrow(EnvValidationError);
    const ok = parseEnv({ ...valid, ML_SERVICE_URL: 'http://localhost:8000', ML_INTERNAL_KEY: 'x'.repeat(32) });
    expect(ok.ML_SERVICE_URL).toBe('http://localhost:8000');
  });

  test('fails fast, listing every missing required variable', () => {
    let error;
    try {
      parseEnv({});
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(EnvValidationError);
    for (const name of ['CORS_ORIGIN', 'SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'ALLOWED_EMAIL_DOMAINS']) {
      expect(error.message).toContain(name);
    }
  });

  test('rejects a malformed SUPABASE_URL and an invalid PORT', () => {
    expect(() => parseEnv({ ...valid, SUPABASE_URL: 'abc' })).toThrow(EnvValidationError);
    expect(() => parseEnv({ ...valid, PORT: '70000' })).toThrow(EnvValidationError);
  });

  test('rejects READY_MIN that is not above NEAR_READY_MIN', () => {
    expect(() => parseEnv({ ...valid, READY_MIN: '50', NEAR_READY_MIN: '50' })).toThrow(/READY_MIN/);
    expect(() => parseEnv({ ...valid, READY_MIN: '40', NEAR_READY_MIN: '50' })).toThrow(/READY_MIN/);
  });

  test('returns a frozen object', () => {
    expect(Object.isFrozen(parseEnv(valid))).toBe(true);
  });
});
