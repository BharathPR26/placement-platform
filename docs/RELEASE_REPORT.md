# Version 1 release report

**Decision: HOLD.** The repository contains the Sprint 3–9 implementation and a trained model. The configured hosted project's PostgREST schema exposed only the original current_student_id RPC during inspection. The new RPCs must be deployed to a test project before the complete hosted workflow can pass acceptance.

## Verified runs

187 local tests passed (124 backend, 61 frontend and 2 ML). The backend suite also passed all 124 tests on Node 20.19.5. The frontend production build passed. All 11 migrations and three seeds applied to a disposable PostgreSQL 18 database. All 22 hosted access checks passed on retry. The test now checks database permission errors and reads the certificate bucket configuration directly.

## Baseline and sprint delivery

The Sprint 1 layout, migrations, seeds, private bucket declaration, envelope, error handler and frontend API client were present. Sprint 2 included auth routes, academic linking, role middleware, bootstrap and sign-in screens. The first run could not open localhost for Supertest. The reopened workspace ran those tests. Release hardening corrected development registration so students must confirm email. The original Supabase SDK required Node 22; the backend now pins a Node 20-compatible SDK.

| Sprint | Implementation and entry points | Installation and verification |
| --- | --- | --- |
| 3 | Profile and certificate routes, controllers, services, models and validators; ProfilePage; atomic profile RPC | Apply migration 20261203000001. Profile tests, multipart route tests and transactional SQL smoke. Check private bucket and TTL on staging. |
| 4 | Companies API and selection page; ML client; FastAPI service, generator, training, predictors, weights, metadata and artifact | Install ML requirements, configure the shared key and train per RUNBOOK. ML endpoint tests and frontend build. |
| 5 | features.js, prediction model/service/routes/controller; PredictionPage and HistoryPage | Apply migration 20261203000002, which includes Sprint 6 persistence in the final release. Check model availability, ownership, hash reuse and force. |
| 6 | ai/roadmap.js, regeneration endpoint, persisted fallback and Roadmap component | Gemini key optional. Unit tests cover invalid JSON shape, simulated timeout, retry, field allowlist and no-key fallback. |
| 7 | Five refreshed views, cohort queries, dashboard API and two dashboards | Apply migrations 20261203000003 and 000004 in order. SQL smoke checks cohort counts. UI tests cover threshold filtering. |
| 8 | Admin routes, CSV parser and upload middleware, transactional record and company writes, staff creation, three-tab panel | Apply migration 20261203000005. Bootstrap first administrator. CSV tests cover quoted fields and duplicate rows. |
| 9 | Role guards, security headers, per-process rate limits, regression tests, README and runbook | Run all commands in RUNBOOK, including dedicated database tests. |

## SDD 15 acceptance

PASS means the evidence covers the stated behavior in the identified test environment. FAIL means the release gate is open, including when hosted execution is unavailable.

| Criterion | Status | Evidence and remaining check |
| --- | --- | --- |
| Register, confirm, log in, auto-load academics | FAIL | Auth integration tests passed with the Supabase test double. Confirm delivery to a real staging inbox and view the resulting profile. |
| Edit profile and upload proof | FAIL | PostgreSQL smoke verified atomic rollback. Multipart route tests exercised PDF, JPEG, PNG, size, signature and ownership. A live private upload returned matching bytes before expiry and HTTP 400 after expiry. The test object was removed. The student-facing staging flow remains open. |
| Company-specific score, label, factors, gaps and roadmap | FAIL | Real FastAPI model tests and separate Express orchestration tests passed. A single browser-to-hosted-database assessment remains open. |
| Same input gives same score; history is saved and reused until change | PASS | Real model determinism test; SQL new/reused/force checks; Express tests exercise requirement-change invalidation. |
| Allowed Gemini payload and resilient prediction | PASS | Allowlist, no-key and failure tests; invalid output and timeout both fall back after a retry. Live provider success was not exercised. |
| Student dashboard shows score, gaps, roadmap, certificates and history | FAIL | Dashboard components and data composition implemented. UI tests cover profile and certificate summary. Verify populated dashboard through hosted PostgREST. |
| TPO readiness, common gaps and weak-student filters | FAIL | Migrated PostgreSQL smoke verified assessed and distinct gap counts. UI threshold test passed. Complete multi-student hosted filter matrix remains open. |
| Admin import, company requirements and staff accounts | FAIL | CSV validation, claimed-record SQL refresh and staff role guard tested. Complete all three tab workflows against staging. |
| No references to excluded technologies or scoring paths | FAIL under literal document wording | The supplied specification explicitly names excluded technologies in its resolution register. The implementation uses Supabase Auth and Random Forest scoring. Preserve the historical spec and clarify the acceptance wording before sign-off. |

## SDD 14 test matrix

| Area | Evidence | Coverage still pending |
| --- | --- | --- |
| Authentication | Jest registration, session, rollback, middleware, confirmation and bootstrap suites | Real inbox confirmation |
| Profile | Strict field and collection validation, completion weights, transactional rollback | Hosted RPC round trip |
| Uploads | Multipart MIME/signature cases, oversize, delete, cross-student API checks with storage double | Live storage lifecycle and expiry passed independently; student-facing staging flow pending |
| ML service | FastAPI TestClient, real artifact, internal key, feature validation/order, deterministic probability, signed SHAP factors, metadata and label boundaries | Python 3.11 clean install confirmation |
| Prediction | Feature construction, model version hash, forced run, reuse, changed input, history order and SQL persistence | Hosted Express-to-PostgREST workflow |
| Gaps | Required/preferred ordering, all eight non-skill gaps and exact-threshold fully-qualified fixture | Hosted taxonomy and requirements data |
| Gemini | No-key fallback, invalid output, timeout, retry and regeneration | Live provider success |
| Dashboards | SQL cohort smoke, student UI and TPO filter request | Hosted role-specific queries on populated data |
| Admin | CSV quoting, duplicate rows, role restrictions and claimed-record refresh | Hosted company and staff creation |
| Security | Role tests, internal key checks, rate limit, all 22 hosted access checks, and direct PostgreSQL isolation for two student JWT subjects | Full hosted browser workflow with two confirmed student accounts |

## Improvements and contract decisions

- Profile replacement locks the student row. Prediction writes serialize requests for each student and company and save gaps and roadmap in the same transaction.
- The API validates upload signatures, issues owner-scoped links, and removes uploaded data after a failed metadata insert when Storage accepts cleanup.
- Company and CSV writes are transactional. Invalid CSV rows have row numbers. TPO student responses select a fixed list of fields.
- The UI includes role-aware navigation, loading and empty states, pagination and a synthetic-model disclosure. The ML service checks artifact compatibility when loading it.
- ML returns the additive internal label field. Express persists it. The contract revision is 1.1.1. Development student confirmation now follows SDD 6.2. See CHANGE_PROPOSALS.md for the decision record.

## Limitations

The model learned a synthetic weighted readiness function with bounded noise. Held-out synthetic accuracy was 0.868, F1 was 0.8141 and ROC-AUC was 0.9452. Company requirements are illustrative. SHAP returns up to three factors of each sign; some inputs can have fewer than three genuine factors of a sign. The fixed-count acceptance condition remains open for such inputs.

Rate limiting is local to each Express process. Storage objects and metadata live in separate systems, so a failed cleanup can require reconciliation. The source repository contains complete implementation files. See README.md for three-service startup and RUNBOOK.md for exact environment variables, migrations, seeds, bootstrap, tests and troubleshooting.


## Complete file inventory

Paths link to the complete source files, migrations, tests and versioned binary. Shared routing and documentation files are listed with final integration.

### Sprint 3

**Created**

- [backend/src/controllers/certificate.controller.js](<../backend/src/controllers/certificate.controller.js>)
- [backend/src/controllers/profile.controller.js](<../backend/src/controllers/profile.controller.js>)
- [backend/src/middlewares/certificateUpload.js](<../backend/src/middlewares/certificateUpload.js>)
- [backend/src/models/certificate.model.js](<../backend/src/models/certificate.model.js>)
- [backend/src/models/profile.model.js](<../backend/src/models/profile.model.js>)
- [backend/src/routes/profile.routes.js](<../backend/src/routes/profile.routes.js>)
- [backend/src/services/certificate.service.js](<../backend/src/services/certificate.service.js>)
- [backend/src/services/profile.service.js](<../backend/src/services/profile.service.js>)
- [backend/src/validators/certificate.validators.js](<../backend/src/validators/certificate.validators.js>)
- [backend/src/validators/profile.validators.js](<../backend/src/validators/profile.validators.js>)
- [backend/tests/certificates.test.js](<../backend/tests/certificates.test.js>)
- [backend/tests/profile.test.js](<../backend/tests/profile.test.js>)
- [frontend/src/pages/ProfilePage.jsx](<../frontend/src/pages/ProfilePage.jsx>)
- [supabase/migrations/20261203000001_replace_profile.sql](<../supabase/migrations/20261203000001_replace_profile.sql>)


### Sprint 4

**Created**

- [backend/src/controllers/company.controller.js](<../backend/src/controllers/company.controller.js>)
- [backend/src/ml/client.js](<../backend/src/ml/client.js>)
- [backend/src/models/company.model.js](<../backend/src/models/company.model.js>)
- [backend/src/routes/company.routes.js](<../backend/src/routes/company.routes.js>)
- [backend/src/services/company.service.js](<../backend/src/services/company.service.js>)
- [frontend/src/pages/CompaniesPage.jsx](<../frontend/src/pages/CompaniesPage.jsx>)
- [ml-service/app/main.py](<../ml-service/app/main.py>)
- [ml-service/app/predictor.py](<../ml-service/app/predictor.py>)
- [ml-service/app/schemas.py](<../ml-service/app/schemas.py>)
- [ml-service/models/rf-1.0.0/metadata.json](<../ml-service/models/rf-1.0.0/metadata.json>)
- [ml-service/models/rf-1.0.0/model.joblib](<../ml-service/models/rf-1.0.0/model.joblib>)
- [ml-service/requirements.txt](<../ml-service/requirements.txt>)
- [ml-service/tests/test_service.py](<../ml-service/tests/test_service.py>)
- [ml-service/training/generate_synthetic_data.py](<../ml-service/training/generate_synthetic_data.py>)
- [ml-service/training/train.py](<../ml-service/training/train.py>)

**Modified**

- [backend/src/services/health.service.js](<../backend/src/services/health.service.js>)
- [backend/tests/health.test.js](<../backend/tests/health.test.js>)


### Sprint 5

**Created**

- [backend/src/controllers/prediction.controller.js](<../backend/src/controllers/prediction.controller.js>)
- [backend/src/models/prediction.model.js](<../backend/src/models/prediction.model.js>)
- [backend/src/routes/prediction.routes.js](<../backend/src/routes/prediction.routes.js>)
- [backend/src/services/features.js](<../backend/src/services/features.js>)
- [backend/src/services/prediction.service.js](<../backend/src/services/prediction.service.js>)
- [backend/src/validators/prediction.validators.js](<../backend/src/validators/prediction.validators.js>)
- [backend/tests/features.test.js](<../backend/tests/features.test.js>)
- [backend/tests/prediction-flow.test.js](<../backend/tests/prediction-flow.test.js>)
- [frontend/src/pages/HistoryPage.jsx](<../frontend/src/pages/HistoryPage.jsx>)
- [frontend/src/pages/PredictionPage.jsx](<../frontend/src/pages/PredictionPage.jsx>)
- [supabase/migrations/20261203000002_save_prediction.sql](<../supabase/migrations/20261203000002_save_prediction.sql>)


### Sprint 6

**Created**

- [backend/src/ai/roadmap.js](<../backend/src/ai/roadmap.js>)
- [backend/tests/geminiFailures.test.js](<../backend/tests/geminiFailures.test.js>)
- [backend/tests/roadmap.test.js](<../backend/tests/roadmap.test.js>)
- [frontend/src/components/Roadmap.jsx](<../frontend/src/components/Roadmap.jsx>)


### Sprint 7

**Created**

- [backend/src/controllers/dashboard.controller.js](<../backend/src/controllers/dashboard.controller.js>)
- [backend/src/models/dashboard.model.js](<../backend/src/models/dashboard.model.js>)
- [backend/src/routes/dashboard.routes.js](<../backend/src/routes/dashboard.routes.js>)
- [backend/src/services/dashboard.service.js](<../backend/src/services/dashboard.service.js>)
- [backend/src/validators/dashboard.validators.js](<../backend/src/validators/dashboard.validators.js>)
- [frontend/src/pages/Dashboards.jsx](<../frontend/src/pages/Dashboards.jsx>)
- [supabase/migrations/20261203000003_dashboard_views.sql](<../supabase/migrations/20261203000003_dashboard_views.sql>)
- [supabase/migrations/20261203000004_dashboard_queries.sql](<../supabase/migrations/20261203000004_dashboard_queries.sql>)


### Sprint 8

**Created**

- [backend/src/controllers/admin.controller.js](<../backend/src/controllers/admin.controller.js>)
- [backend/src/middlewares/csvUpload.js](<../backend/src/middlewares/csvUpload.js>)
- [backend/src/models/admin.model.js](<../backend/src/models/admin.model.js>)
- [backend/src/routes/admin.routes.js](<../backend/src/routes/admin.routes.js>)
- [backend/src/services/admin.service.js](<../backend/src/services/admin.service.js>)
- [backend/src/services/collegeCsv.js](<../backend/src/services/collegeCsv.js>)
- [backend/src/validators/admin.validators.js](<../backend/src/validators/admin.validators.js>)
- [backend/tests/admin.test.js](<../backend/tests/admin.test.js>)
- [frontend/src/pages/AdminPage.jsx](<../frontend/src/pages/AdminPage.jsx>)
- [supabase/migrations/20261203000005_admin_writes.sql](<../supabase/migrations/20261203000005_admin_writes.sql>)


### Sprint 9

**Created**

- [README.md](<../README.md>)
- [backend/src/middlewares/security.js](<../backend/src/middlewares/security.js>)
- [backend/tests/db/release-smoke.sql](<../backend/tests/db/release-smoke.sql>)
- [backend/tests/guards.release.test.js](<../backend/tests/guards.release.test.js>)
- [backend/tests/security.test.js](<../backend/tests/security.test.js>)
- [docs/CHANGE_PROPOSALS.md](<../docs/CHANGE_PROPOSALS.md>)
- [docs/RELEASE_REPORT.md](<../docs/RELEASE_REPORT.md>)
- [docs/RUNBOOK.md](<../docs/RUNBOOK.md>)
- [frontend/src/styles/workspace.css](<../frontend/src/styles/workspace.css>)
- [frontend/src/tests/workflows.test.jsx](<../frontend/src/tests/workflows.test.jsx>)

**Modified**

- [backend/.env.example](<../backend/.env.example>)
- [backend/package-lock.json](<../backend/package-lock.json>)
- [backend/package.json](<../backend/package.json>)
- [backend/src/app.js](<../backend/src/app.js>)
- [backend/src/config/env.js](<../backend/src/config/env.js>)
- [backend/src/routes/index.js](<../backend/src/routes/index.js>)
- [backend/src/services/auth.service.js](<../backend/src/services/auth.service.js>)
- [backend/tests/auth.register.dev.test.js](<../backend/tests/auth.register.dev.test.js>)
- [backend/tests/env.test.js](<../backend/tests/env.test.js>)
- [backend/tests/setupEnv.js](<../backend/tests/setupEnv.js>)
- [docs/AI Campus Placement Intelligence Platform Documentation Set v1.1.md](<../docs/AI Campus Placement Intelligence Platform Documentation Set v1.1.md>)
- [frontend/src/App.jsx](<../frontend/src/App.jsx>)
- [frontend/src/components/ProtectedRoute.jsx](<../frontend/src/components/ProtectedRoute.jsx>)
- [frontend/src/pages/AccountPage.jsx](<../frontend/src/pages/AccountPage.jsx>)


## Change proposal record


## Prediction label ownership — implemented in revision 1.1.1

- **What.** Have the ML service return the readiness label alongside its probability and score. Express persists the returned label.
- **Why.** ADG 10 and the release instructions assign both outputs to ML. SDD 8.1, 12.6 and 13 assign label derivation to Express, and SDD 12.9 omits the label from the internal response.
- **Impact.** Existing internal clients could ignore the additional response field. Keep the frozen database labels and the 75 and 50 boundaries.
- **Affected sections.** SDD 8.1, 12.6, 12.9 and 13. Revision 1.1.1 records the additive internal field.

## Email confirmation in development — corrected in Sprint 9

- **What.** Align development registration with the documented confirmation flow.
- **Why.** The approved auth service creates confirmed students in development. SDD 6.2 requires student confirmation.
- **Impact.** Existing development-mode registration tests and demo instructions assume immediate login. Production registration follows a separate code path. Sprint 9 removed the development bypass and updated its regression test.
- **Affected sections.** SDD 6.2 and 14.

## Signed SHAP factors — proposed clarification

- **What.** Specify up to three true contributions of each sign. The current implementation selects the available signed contributions.
- **Why.** A model input can have fewer than three negative or positive contributions. Filling the list would assign an incorrect direction or invent evidence.
- **Impact.** Consumers already render variable-length lists. The fixed-count release condition remains open until the clarification is accepted.
- **Affected sections.** SDD 9.5 and 14, Sprint 4 acceptance.

## Historical exclusion references — proposed clarification

- **What.** Limit the final exclusion scan to implemented features and production code paths. Allow the specification to document exclusions and prior decisions.
- **Why.** The supplied resolution register explicitly names technologies excluded by the final acceptance criterion.
- **Impact.** No schema or application change. The literal document-wide criterion remains open.
- **Affected section.** SDD 15, final criterion.
