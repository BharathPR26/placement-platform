/**
 * Sprint 1 acceptance check: after applying the migrations to a real Supabase project,
 * the anonymous (public) API key must be unable to read ANY table or view, and the
 * certificates bucket must be private.
 *
 * Skipped by default. Run it with real credentials in backend/.env:
 *   npm run test:db
 */
import dotenv from 'dotenv';

const enabled = process.env.RUN_DB_TESTS === 'true';
if (enabled) {
  // Use the developer's real .env values instead of the fake test defaults.
  dotenv.config({ override: true });
}

const TABLES = [
  'college_records', 'students', 'student_academics', 'skills', 'student_skills',
  'student_projects', 'student_internships', 'student_achievements', 'student_certificates',
  'companies', 'company_requirements', 'company_target_skills',
  'predictions', 'prediction_gaps', 'roadmaps', 'tpo_users',
];
const VIEWS = [
  'v_latest_predictions', 'v_student_best_scores', 'v_tpo_department_readiness',
  'v_tpo_company_readiness', 'v_tpo_common_gaps',
];

const describeDb = enabled ? describe : describe.skip;

describeDb('anonymous access is denied (requires a migrated Supabase project)', () => {
  const baseUrl = process.env.SUPABASE_URL;
  const anonHeaders = {
    apikey: process.env.SUPABASE_ANON_KEY,
    Authorization: `Bearer ${process.env.SUPABASE_ANON_KEY}`,
  };

  test.concurrent.each([...TABLES, ...VIEWS])('anon cannot read %s', async (name) => {
    const res = await fetch(`${baseUrl}/rest/v1/${name}?select=*&limit=1`, { headers: anonHeaders });

    // 404 means the object does not exist: the migrations were not applied.
    expect(res.status).not.toBe(404);

    if (res.status === 200) {
      // RLS on with no policy for anon: the request succeeds but returns no rows.
      expect(await res.json()).toEqual([]);
    } else {
      // Privileges revoked from anon: PostgREST answers 401 or 403.
      expect([401, 403]).toContain(res.status);
      expect((await res.json()).code).toBe('42501');
    }
  });

  test('certificates bucket is not publicly readable', async () => {
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const res = await fetch(`${baseUrl}/storage/v1/bucket/certificates`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      redirect: 'error',
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ id: 'certificates', public: false });
  });
});

if (!enabled) {
  test('database tests are skipped (set RUN_DB_TESTS=true via npm run test:db)', () => {
    expect(enabled).toBe(false);
  });
}
