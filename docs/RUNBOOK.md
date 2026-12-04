# Version 1 runbook

## Configure services

Copy the three environment templates once at setup. Use the same randomly generated secret of at least 16 characters for ML_INTERNAL_KEY in backend/.env and ml-service/.env. Store these files locally. The frontend needs only VITE_API_BASE_URL.

| File | Settings |
| --- | --- |
| backend/.env | PORT=4000, NODE_ENV=development, CORS_ORIGIN=http://localhost:5173, SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ALLOWED_EMAIL_DOMAINS, ML_SERVICE_URL=http://127.0.0.1:8000 and ML_INTERNAL_KEY |
| backend/.env optional | GEMINI_API_KEY and GEMINI_MODEL enable external text generation. Default GEMINI_TIMEOUT_MS is 15000. Leave the key empty to use the deterministic fallback. |
| backend/.env limits | CERT_MAX_BYTES=5242880, SIGNED_URL_TTL_SECONDS=900, READY_MIN=75, NEAR_READY_MIN=50, DEFAULT_WEAK_THRESHOLD=50. Keep the two label thresholds at their frozen values. |
| ml-service/.env | ML_INTERNAL_KEY, MODEL_DIR=models, MODEL_VERSION=rf-1.0.0 |
| frontend/.env | VITE_API_BASE_URL=http://localhost:4000/api |

## Migrate and seed

Use a clean Supabase test project and a migration-capable database connection. In the Supabase SQL editor, execute supabase/migrations/*.sql in ascending filename order, then supabase/seed/01_skills.sql, 02_companies.sql and 03_college_records.sql. Existing Sprint 2 installations need the five migrations beginning with 20261203. Rerunning the original CREATE TABLE migrations on an existing installation will fail.

Alternatively, configure a PostgreSQL service profile called placement_test and provide its password through the PostgreSQL password file. With psql on PATH, run the following at the repository root **on a fresh project**.

```powershell
foreach ($file in (Get-ChildItem supabase/migrations/*.sql | Sort-Object Name)) {
  psql "service=placement_test" -X --single-transaction -v ON_ERROR_STOP=1 -f $file.FullName
  if ($LASTEXITCODE) { throw "Migration failed at $($file.Name)" }
}
foreach ($file in (Get-ChildItem supabase/seed/*.sql | Sort-Object Name)) {
  psql "service=placement_test" -X --single-transaction -v ON_ERROR_STOP=1 -f $file.FullName
  if ($LASTEXITCODE) { throw "Seed failed at $($file.Name)" }
}
```

Enable email confirmation in Supabase Auth. Configure the app URL and email delivery for the test inbox. The seeded demo college addresses are fictional. Import a college record matching an accessible email and include its domain in ALLOWED_EMAIL_DOMAINS before testing registration.

## First administrator

From backend run the following, replacing the example details with the test administrator's details. Enter the password at the hidden prompt.

```powershell
npm.cmd run bootstrap:admin -- --email admin@example.edu --name "Placement Admin"
```

Log in, open Administration, then create staff users, manage company requirements or import records. The CSV header is:

```csv
usn,email,full_name,department,batch_year,semester,cgpa,tenth_marks,twelfth_marks,backlog_count
```

## Training and startup

Use the three terminal commands in the [README](../README.md). Training uses seed 42, 20,000 synthetic records and a stratified 80/20 split. It writes model.joblib and metadata.json under ml-service/models/MODEL_VERSION. Train under a new model version when changing training logic so saved predictions remain identifiable. Keep the ML interface on the internal network.

## Verify a release

From the repository root:

```powershell
Push-Location backend
npm.cmd test -- --runInBand
npm.cmd run test:db -- --runInBand --testTimeout=25000
Pop-Location
Push-Location frontend
npm.cmd test
npm.cmd run build
Pop-Location
Push-Location ml-service
.venv/Scripts/python.exe -m pytest -q
Pop-Location
psql "service=placement_test" -X -v ON_ERROR_STOP=1 -f backend/tests/db/release-smoke.sql
```

The SQL smoke test uses a transaction and rolls back its synthetic rows. For hosted acceptance, register and confirm a student, edit the profile, upload a certificate, run a company assessment twice, force a fresh assessment, change a requirement and assess again. Verify history and the dashboard. Use a second student to check isolation and a placement officer to check weak-student filters. Open the certificate link before and after its configured lifetime. Repeat a prediction with Gemini credentials removed and check the saved fallback roadmap.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Profile saves or predictions report a database error | Verify the five 20261203 migrations are applied in the project used by Express and the new RPCs appear in PostgREST. |
| ML unavailable | Check the artifact directory, model version, internal key match and Express health response. Start Python from ml-service. |
| Registration fails or confirmation is missing | Check USN, imported email, allowed domain, claimed status and test inbox delivery. |
| Browser cannot reach Express | Check the frontend API base URL, Express port and exact browser origin in CORS_ORIGIN. Restart Vite after editing its environment. |
| Certificate link expired | Reload the profile to request another signed URL. |
| Hosted database tests time out | Verify project reachability, credentials and test timeout. Record timeout separately from a policy failure. |
| API returns 429 | Observe Retry-After. Limits are per client IP and Express process. |

## Department accounts (v1.2)

Apply 20261204000001_department_role.sql and then 20261204000002_department_access.sql in separate SQL Editor runs after the existing migrations. The existing college administrator keeps their account. The unique index enforces one college administrator. If an installation already has several, resolve ownership before applying the second migration.

Sign in to Administration, open Staff users, choose Department admin and enter a college-issued email, password and the exact department from College records. Import the department's college records first. The new user signs in on the normal login page and opens Department students. The records and registered student profiles are read-only. The Placement officer role continues to have college-wide analytics access.
