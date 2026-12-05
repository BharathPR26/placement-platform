# AI Campus Placement Intelligence Platform: Documentation Set v1.1

*Consolidated ADG v1.1, SDD v1.1 and Sprint Plan v1.1. Status: awaiting approval. No application code has been written.*

**Implementation revision 1.1.1.** ADG 10 assigns score and label to the ML service. SDD 8.1, 9.1, 12.6, 12.9 and 13 reflect the additive internal label field.

## 0. How to Read This Set

This set replaces the earlier SDD, ADG and sprint template. The PRD is unchanged and remains the non-technical statement of product intent.

- **Part 1: ADG v1.1** covers rules, stack, folder layout, naming and process.
- **Part 2: SDD v1.1** covers architecture, business rules, ML and Gemini design, the **canonical database schema (SDD §11)** and the **canonical API specification (SDD §12)**.
- **Part 3: Sprint Plan v1.1** defines nine sprints with exact scope, exclusions and acceptance checks, plus the sprint prompt template.

**Precedence when documents disagree:** ADG, then SDD, then PRD, then Sprint Plan. The Sprint Plan can never add, rename or remove a table, endpoint, role, label or feature.

**Change process:** update the ADG first, then the SDD, then the Sprint Plan, then instruct the AI tools. Every change bumps the document version.

## 1. Resolution Register

Every conflict and gap from my previous review, and where it is now settled.

| # | Earlier issue | Resolution | Where |
| --- | --- | --- | --- |
| C1 | MongoDB vs Supabase Postgres | Supabase PostgreSQL only. All MongoDB wording removed. | SDD §4, §11 |
| C2 | Table names differed | One relational schema using the ADG names, extended with the missing tables | SDD §11 |
| C3 | API names differed | One contract with the `/api` prefix; every endpoint listed once | SDD §12 |
| C4 | Custom JWT vs Supabase Auth | Supabase Auth owns passwords and tokens. Express verifies the Supabase JWT. No `users` table, no `passwordHash`. | SDD §6 |
| C5 | Privacy vs external Gemini | Data boundary redefined. Gemini receives an anonymized payload only. | SDD §7, §10 |
| C6 | Antigravity is not a stack | Frontend is React + Vite. Antigravity is the AI tool that builds it. | ADG 3 |
| C7 | Where ML runs | Separate Python FastAPI service in `ml-service/`, internal only | SDD §9 |
| C8 | Admin scope unclear | Minimal Version 1 admin: college record import, company and requirement management, staff accounts | SDD §3, §12.7 |
| C9 | Which document wins | ADG, SDD, PRD, Sprint Plan | Section 0 |
| M1 | No training data | Seeded synthetic dataset, disclosed as synthetic | SDD §9.2 |
| M2 | Company-specific modeling | One model, company requirements are input features | SDD §9.3 |
| M3 | Per-student explainability | SHAP TreeExplainer on the Random Forest | SDD §9.5 |
| M4 | Skill-gap logic | Deterministic comparison against a skills taxonomy, not ML | SDD §8.4, §11 |
| M5 | Academic data source | `college_records` import plus per-student `student_academics` snapshot, matched by USN and email | SDD §6.2, §11 |
| M6 | Schema gaps | Added internships, achievements, `batch_year`, `input_hash` | SDD §11 |
| M7 | Certificate handling | Private bucket, store path not URL, signed URLs, 5 MB, no OCR | SDD §8.7 |
| M8 | Undefined thresholds | Defined | SDD §8 |
| M9 | Gemini failure | Schema validation, one retry, deterministic fallback template | SDD §10.4 |
| M10 | RLS and keys | RLS on every table, service key only on the backend | SDD §6.5 |
| M11 | Conventions | Envelope, env vars, folder tree, test tools defined | ADG 5 to 7, SDD §12.1 |
| M12 | Sprint plan was empty | Nine sprints defined | Part 3 |
| M13 | `audit_logs`, `dashboardStats` | Removed from Version 1. SQL views replace the stats cache. | SDD §11.7 |

## 2. Defaults I Applied (please confirm or change)

You did not specify these, so I applied my recommendations. Tell me which to change.

1. Document precedence: ADG, SDD, PRD, Sprint Plan.
2. Labels: Ready is score 75 or above, Near Ready is 50 to 74.99, Needs Training is below 50. The default weak-student threshold is 50.
3. Model: one Random Forest classifier. Score equals the predicted probability of ready, times 100.
4. Supabase email confirmation stays ON. Allowed college email domains come from an environment variable.
5. Certificates: PDF, JPG or PNG, 5 MB maximum, private bucket, signed URLs valid for 15 minutes.
6. Profile completion uses the weighted formula in SDD §8.2.
7. Express uses the Supabase service-role key. Ownership is enforced in code from the verified JWT. RLS stays on as defense in depth.
8. `audit_logs` and `dashboardStats` are removed from Version 1.
9. The roadmap is generated inside `POST /api/predict`, with a separate retry endpoint.
10. The frontend talks only to the Express API, never directly to Supabase, the ML service or Gemini.
11. Test tools: Jest and Supertest for the backend, pytest for the ML service, Vitest for the frontend.
12. Language: JavaScript with ES modules for backend and frontend, Python 3.11 for the ML service. No TypeScript in Version 1.
13. JSON keys use snake\_case, matching the database.

## Part 1: AI Development Guide (ADG) v1.1

### ADG 1. Purpose and Authority

The ADG is the working rulebook for building Version 1 with AI tools. It governs the SDD, which holds the detailed design. If the two disagree, the ADG wins and the SDD must be corrected.

- **Claude** builds the backend, database migrations, ML service, Gemini integration, validation and tests.
- **Antigravity** builds the React + Vite frontend only.

### ADG 2. Locked Scope

**Build:** authentication and roles; student profile with auto-loaded academic data; certificate upload; company selection; ML placement prediction; skill-gap analysis; Gemini explanation and roadmap; student dashboard; TPO dashboard; minimal admin (college record import, company and requirement management, staff accounts); saved prediction history.

**Do not build:** local LLM, chatbot, resume analyzer, mock or voice interview, live company scraping or daily automatic updates, multi-college support, mobile app, forecasting, audit logs, OCR or certificate verification, admin analytics.

### ADG 3. Technology Stack

| Layer | Technology | Built by |
| --- | --- | --- |
| Frontend | React + Vite, JavaScript | Antigravity |
| Backend | Node.js 20 LTS + Express, JavaScript (ES modules) | Claude |
| Database | Supabase PostgreSQL | Claude (migrations) |
| Authentication | Supabase Auth, JWT verified by Express | Claude |
| File storage | Supabase Storage, private bucket `certificates` | Claude |
| Prediction | Python 3.11, FastAPI, scikit-learn Random Forest, SHAP | Claude |
| Explanation and roadmap | Gemini API, called from the backend only | Claude |
| Tests | Jest + Supertest, pytest, Vitest | Both |

### ADG 4. Tool Roles and Boundaries

- The browser calls only `/api/*` on Express. It has no Supabase client, no ML calls and no Gemini calls.
- The ML service is internal. Only Express calls it, using the `X-Internal-Key` header.
- Antigravity does not invent backend logic. Claude does not design visuals.
- Both tools code against SDD §12 exactly.

### ADG 5. Repository and Folder Rules

One monorepo. Folder names are frozen.

```
placement-platform/
├── frontend/                 React + Vite (Antigravity)
│   └── src/ components, pages, layouts, services, hooks, assets, styles, utils
├── backend/                  Node + Express (Claude)
│   ├── src/ routes, controllers, services, models, middlewares,
│   │        validators, config, utils, ai, ml
│   └── tests/
├── ml-service/               Python FastAPI (Claude)
│   ├── app/                  main, schemas, predictor, explain, config
│   ├── training/             generate_synthetic_data, train, evaluate
│   ├── models/               versioned model artifacts
│   └── tests/
├── supabase/                 migrations/, seed/
├── docs/                     ADG, SDD, Sprint Plan, PRD
└── .env.example files per service
```

- `backend/src/models` is the data-access layer over Supabase. It contains no business logic.
- `backend/src/ml` is only the HTTP client for `ml-service`. It contains no model code.
- `backend/src/ai` holds the Gemini client, the anonymizer, prompts, schema validation and the fallback template.
- Do not create duplicate folders for the same purpose.

### ADG 6. Naming and Stability Rules

These are frozen once approved: table names, column names, enum values, endpoint paths, role names, prediction labels, environment variable names and folder names.

- Roles: `student`, `tpo`, `admin`.
- Label values stored in the database: `ready`, `near_ready`, `needs_training`. Displayed as Ready, Near Ready, Needs Training.
- Database tables and JSON keys use snake\_case.
- Any change follows the change process in Section 0.

### ADG 7. API Rules

- Every route starts with `/api`.
- One endpoint does one job.
- Every response uses the envelope in SDD §12.1. Every input is validated with Zod schemas in `validators`.
- The student identity always comes from the verified JWT, never from the request body or URL.
- Never return password data, tokens beyond login, other students' records or internal keys.
- List endpoints use `page` and `page_size`.

### ADG 8. Authentication and Security Rules

- Supabase Auth owns passwords. The backend never stores or hashes passwords.
- Roles live in `app_metadata.role`, set only by the backend. Users cannot edit it.
- Students access only their own data. TPO and admin access follows the permission matrix in SDD §3.
- The service-role key, Gemini key and internal ML key exist only in backend and ML environment files.
- Every table has RLS enabled. The certificates bucket is private.
- Uploads are validated by type and size before storage.

### ADG 9. Data and Storage Rules

- Relational tables with foreign keys, `created_at` and `updated_at` timestamps.
- Certificates are stored in Supabase Storage. The database stores the storage path and metadata, never file bytes and never public URLs.
- College academic data is read-only to students.

### ADG 10. Prediction Rules

- ML produces the score and label. No LLM, rule engine or chatbot produces them.
- Same input and same model version must give the same score.
- Every prediction stores its feature snapshot, input hash, model version and top factors.
- Skill gaps are computed by deterministic comparison, not by ML.

### ADG 11. Gemini Rules

- Gemini only writes the explanation, roadmap, interview tips and learning priorities.
- It receives only the anonymized payload defined in SDD §10.2.
- It never calculates scores, makes data decisions or touches authentication.
- Its output must pass schema validation. If it fails, the fallback template is used.

### ADG 12. UI Rules

Clean, professional, startup style, responsive for desktop, tablet and mobile. Consistent spacing and buttons, one design language, few colors, minimal animation. Show the score first. Use charts only when they add meaning and tables for student lists.

### ADG 13. Sprint Discipline

- Build only the requested sprint. Never build ahead and never modify approved sprints without approval.
- Each sprint ends with a file list, testing steps and common errors, then waits for approval.
- If a request conflicts with the ADG or SDD, stop and explain before writing code.
- Never accept vague instructions such as build everything or use your best judgment.

### ADG 14. Quality Gate Before Each Sprint Closes

- Does it match the SDD and ADG?
- Is it inside the locked scope?
- Did any earlier sprint break?
- Does it work with Supabase and the ML service?
- Is the ML and Gemini separation preserved?
- Do the tests pass?

### ADG 15. Final Rule

Build this like a real startup product: stable scope, modular code, one source of truth, clear tool roles and no feature creep.

## Part 2: Software Design Document (SDD) v1.1

### SDD 1. Purpose

This is the detailed design for Version 1, subordinate to the ADG. It exists so Claude and Antigravity build the same system. The product answers four questions: Am I ready for this company? Why did I get this score? What am I missing? What should I do next?

### SDD 2. Scope

Scope is exactly ADG 2. It is a mini project for one college. Everything in the ADG exclusion list stays out.

### SDD 3. Users, Roles and Permissions

| Capability | student | tpo | admin |
| --- | --- | --- | --- |
| View own profile and read-only academic data | Yes | No | No |
| Edit own editable profile fields | Yes | No | No |
| Upload, list and delete own certificates | Yes | No | No |
| View company list and requirements | Yes | Yes | Yes |
| Run predictions, view own history and dashboard | Yes | No | No |
| View TPO analytics and student lists | No | Yes | Yes |
| Import college records | No | No | Yes |
| Create and edit companies, requirements and target skills | No | No | Yes |
| Create staff accounts (tpo, admin) | No | No | Yes |

Certificate files are visible only to their owner in Version 1. TPO and admin see cohort-level data and student lists, not files.

**Frontend pages:** landing, login, registration, student profile (including certificates), company selection, prediction result, prediction history, student dashboard, TPO dashboard, admin panel (three tabs: college records, companies, staff users).

### SDD 4. System Architecture

```
Browser (React + Vite)
   |  HTTPS, JSON, Authorization: Bearer <access_token>
   v
Express API  /api/*   verifies Supabase JWT, enforces roles
   |-- Supabase Auth        accounts and sessions
   |-- Supabase PostgreSQL  all application data
   |-- Supabase Storage     private bucket: certificates
   |-- ML Service (FastAPI, internal, X-Internal-Key)  -> score, factors
   '-- Gemini API (anonymized payload only)            -> explanation, roadmap
```

- **Backend layers:** routes, then controllers, then services, then models. Controllers handle HTTP only. Services hold business rules. Models talk to Supabase only.
- **Frontend:** UI state, form validation, navigation and API calls only.
- **Database:** Supabase PostgreSQL only. There are no MongoDB collections anywhere in this project.

### SDD 5. Environment Variables

| Service | Variables |
| --- | --- |
| backend | `PORT`, `NODE_ENV`, `CORS_ORIGIN`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ALLOWED_EMAIL_DOMAINS`, `ML_SERVICE_URL`, `ML_INTERNAL_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TIMEOUT_MS`, `CERT_MAX_BYTES`, `SIGNED_URL_TTL_SECONDS`, `READY_MIN`, `NEAR_READY_MIN`, `DEFAULT_WEAK_THRESHOLD` |
| ml-service | `ML_INTERNAL_KEY`, `MODEL_DIR`, `MODEL_VERSION` |
| frontend | `VITE_API_BASE_URL` |

Defaults: `CERT_MAX_BYTES=5242880`, `SIGNED_URL_TTL_SECONDS=900`, `GEMINI_TIMEOUT_MS=15000`, `READY_MIN=75`, `NEAR_READY_MIN=50`, `DEFAULT_WEAK_THRESHOLD=50`. The folder layout is defined in ADG 5.

### SDD 6. Authentication and Authorization

**6.1 Accounts.** Supabase Auth stores credentials and issues JWTs. There is no custom `users` table and no password hash in our database. The role is stored in `app_metadata.role` (`student`, `tpo`, `admin`), written only by the backend with the service-role key.

**6.2 Student registration and academic auto-load.** `POST /api/auth/register` does the following in order:

1. Validate the payload and check the email domain against `ALLOWED_EMAIL_DOMAINS`.
2. Find a `college_records` row matching both `usn` and `email`. If none exists, reject with `COLLEGE_RECORD_NOT_FOUND`.
3. Reject if that record is already claimed (`claimed_by_student_id` is set) with `RECORD_ALREADY_CLAIMED`.
4. Create the Supabase Auth user with `app_metadata.role = student`. Email confirmation stays ON, so the student must confirm the email before login.
5. Insert the `students` row, copy the record into `student_academics`, and mark the college record as claimed. If any step fails, the auth user is deleted so nothing is left half-created.
6. Return the new student summary. No tokens are issued at registration.

This is how academic data is auto-loaded: the admin imports college records, and registration links the student to their record.

**6.3 Login and session.** `POST /api/auth/login` signs in through Supabase and returns `access_token`, `refresh_token` and `expires_in`. The frontend sends `Authorization: Bearer <access_token>` on every protected call. `POST /api/auth/refresh` exchanges a refresh token. `POST /api/auth/logout` revokes the user's sessions on the server, and the frontend then discards its tokens.

**6.4 Middleware.** `authenticate` verifies the token signature and expiry against Supabase and builds `req.user` with `auth_user_id`, `role` and, for students, `student_id`. `authorize(...roles)` guards each route. Unauthenticated calls return 401 and wrong-role calls return 403.

**6.5 Supabase security.**

- RLS is enabled on every table with deny-by-default.
- Defense-in-depth policies let an authenticated student read and update only rows that belong to them. Staff and anonymous access get no direct table policies.
- Express uses the service-role key and enforces ownership in code from the verified JWT. The key never leaves the backend.
- The `certificates` bucket is private with no public or anonymous policies. Files are reachable only through signed URLs issued by the backend.

**6.6 Staff accounts.** Only an admin can create tpo or admin accounts through the API. The first admin is created once by a documented bootstrap script delivered in Sprint 2.

### SDD 7. Privacy and Data Boundary

The earlier wording that student data never leaves the system conflicted with using Supabase and Gemini. The boundary is now defined as follows.

- **Inside the boundary:** the Express backend, the college-controlled Supabase project (database, auth, storage) and the ML service. All student data, marks and certificate files stay here.
- **Core prediction never leaves the boundary.** The ML service is self-hosted.
- **Gemini is the only external AI.** It receives only the anonymized payload in SDD 10.2. It never receives names, identifiers, exact marks, free text or files.

### SDD 8. Business Rules and Formulas

**8.1 Labels.** The ML service applies the frozen thresholds to its rounded score. Express stores the returned label.

| Score | Label | Stored value |
| --- | --- | --- |
| 75 and above | Ready | `ready` |
| 50 to 74.99 | Near Ready | `near_ready` |
| below 50 | Needs Training | `needs_training` |

**8.2 Profile completion (0 to 100).** Academic record linked 20; at least 3 skills 20; at least 1 project 15; at least 1 internship, or the student marks no internship, 10; at least 1 certificate 15; communication level set 10; at least 1 career interest 10.

**8.3 Editable and read-only fields.** Read-only for students: name, USN, department, batch year, semester, CGPA, 10th marks, 12th marks, backlog count. Editable: phone, communication level (1 to 5), career interests, whether the student has no internship, skills, projects, internships, achievements.

**8.4 Skill-gap logic (deterministic, not ML).**

- Skills are chosen from the `skills` taxonomy, so no free-text normalization is needed. Each skill has a category: `technical` or `soft`.
- For the selected company, every `required` target skill the student lacks is a gap, then every missing `preferred` skill.
- Non-skill gaps are created when the student is below the company's minimum for communication, projects, internships, certificates, CGPA, 10th, 12th, or above the backlog maximum.
- Each gap stores its `gap_type`, its skill if any, a label, and the required versus actual values.

**8.5 Recalculation.** Each prediction stores an `input_hash` of its feature vector plus the model version. `POST /api/predict` returns the saved latest prediction when the hash is unchanged and `force` is false. Otherwise it creates a new history row. Any profile, certificate or company-requirement change that alters the feature vector therefore triggers a fresh prediction on the next request.

**8.6 Weak students.** A student is weak when the latest score is below the threshold (default 50). With a company filter, the score is that company's latest score. Without one, it is the student's best latest score across companies. Students with no predictions are reported separately as not assessed.

**8.7 Certificates.** PDF, JPG or PNG, up to 5 MB, stored in the private bucket at `{auth_user_id}/{uuid}.{ext}`. Type is checked by MIME type and file signature. Version 1 uses only certificate count, type and title as evidence. There is no OCR and no verification.

**8.8 Communication scale.** 1 Basic, 2 Developing, 3 Good, 4 Strong, 5 Excellent.

### SDD 9. ML Design

**9.1 Service contract (internal).** `GET /health`, `GET /model/info` and `POST /predict`. Every call needs the `X-Internal-Key` header. The request holds only the numeric feature vector, with no personal data. The response holds `probability`, `score`, `model_version` and `factors`. The ML service applies the label thresholds and returns the label.

**9.2 Training data.** No real placement outcomes exist, so Version 1 trains on a synthetic dataset.

- `training/generate_synthetic_data.py` creates about 20,000 student-and-company rows with a fixed seed of 42.
- Outcomes come from a documented weighted readiness function plus bounded noise. The function and weights are written into the artifact metadata.
- **Disclosed limitation:** the model mostly learns the generator's logic. It is a realistic stand-in until real outcomes exist. Retraining on real data uses the same script and changes no API.

**9.3 Single model with company features.** One model serves all companies. Company requirements are input features, so a new company needs no retraining. Feature order is frozen in `ml-service/app/schemas.py`:

| # | Feature | Meaning |
| --- | --- | --- |
| 1 | `cgpa` | 0 to 10 |
| 2 | `tenth_marks` | percent |
| 3 | `twelfth_marks` | percent |
| 4 | `backlog_count` | integer |
| 5 | `project_count` | integer |
| 6 | `internship_count` | integer |
| 7 | `certificate_count` | integer |
| 8 | `achievement_count` | integer |
| 9 | `communication_level` | 1 to 5 |
| 10 | `required_skill_match_ratio` | 0 to 1 |
| 11 | `preferred_skill_match_ratio` | 0 to 1, or 1 if the company lists none |
| 12 | `company_min_cgpa` | from requirements |
| 13 | `company_min_tenth` | from requirements |
| 14 | `company_min_twelfth` | from requirements |
| 15 | `company_max_backlogs` | from requirements |
| 16 | `company_min_communication` | from requirements |
| 17 | `company_min_projects` | from requirements |
| 18 | `company_min_internships` | from requirements |
| 19 | `company_min_certificates` | from requirements |
| 20 | `cgpa_margin` | cgpa minus company\_min\_cgpa |
| 21 | `communication_margin` | communication\_level minus company\_min\_communication |

**9.4 Model.** scikit-learn `RandomForestClassifier` with a fixed `random_state` of 42, trained on a stratified split. Score equals the predicted probability of ready times 100, rounded to one decimal. Accuracy, F1 and ROC-AUC are saved in `models/<version>/metadata.json`. XGBoost may be compared offline, but Random Forest ships in Version 1.

**9.5 Explainability.** SHAP TreeExplainer runs per prediction. The service returns the top 3 positive and top 3 negative factors, each with a feature, a student-friendly label from a fixed dictionary, a signed impact and a direction.

**9.6 Determinism and versioning.** Fixed seeds and a fixed feature order make the same input give the same score. The model version, for example `rf-1.0.0`, is stored with every prediction. Old rows keep their version, and a version change makes the reuse check in SDD 8.5 miss.

**9.7 Failure.** If the ML service is unreachable, the API returns `ML_UNAVAILABLE` (503). There is no rule-based fallback score, because ML is the only prediction engine.

### SDD 10. Gemini Design

**10.1 Role.** Gemini writes the explanation, a 4-week roadmap, interview tips and learning priorities. It never calculates or changes a score.

**10.2 Anonymized payload.**

| Sent to Gemini | Never sent |
| --- | --- |
| Company name and role title | Name, USN, email, phone |
| Score and label | Student, prediction or company ids |
| Top positive and negative factor labels | Exact marks or CGPA |
| Gap list (skill names and gap labels) | Department and batch year |
| Current skill names from the taxonomy | Project titles and descriptions |
| CGPA band (below 6, 6 to 7, 7 to 8, 8 to 9, 9 and above) | Internship company names |
| Counts of projects, internships, certificates, achievements | Certificate titles and files |
| Communication level number | Career interests and any free text |

**10.3 Output schema.** Gemini must return JSON only, with: `explanation` (at most 80 words); `roadmap`, an array of exactly 4 weeks, each with `week`, `focus`, `actions` (2 to 4), `practice` (1 to 3) and `milestone`; `interview_tips` (3 to 5); `learning_priorities` (at most 3). The roadmap must be ordered by gap priority and specific to the company.

**10.4 Reliability.** A call has a timeout of `GEMINI_TIMEOUT_MS` and one retry. The output is validated against the schema. If the call fails or validation fails, the backend builds the same JSON shape from a deterministic fallback template using the gap list, and stores `source = fallback`. The roadmap is saved either way, so it is stable on later logins. `POST /api/predictions/:id/roadmap` retries Gemini on demand.

**10.5 Prompt rules.** The system prompt is fixed in `backend/src/ai`. It demands JSON only, forbids inventing company facts and forbids restating or altering the score. The payload is treated as data, never as instructions.

**10.6 Configuration.** The model name comes from `GEMINI_MODEL`. The key lives only in the backend environment.

### SDD 11. Canonical Database Schema

This is the only database definition. Database: Supabase PostgreSQL. Table and column names are frozen (ADG 6). Sprint 1 turns this section into migrations exactly as written.

**Conventions.** Primary keys are `id uuid default gen_random_uuid()` unless stated. Every mutable table has `created_at` and `updated_at` (`timestamptz`, default `now()`, `updated_at` maintained by a trigger). Names are snake\_case. Text emails are stored lowercase.

**11.1 Enum types**

| Enum | Values |
| --- | --- |
| `user_role` | `student`, `tpo`, `admin` |
| `skill_category` | `technical`, `soft` |
| `skill_level` | `beginner`, `intermediate`, `advanced` |
| `importance_level` | `required`, `preferred` |
| `achievement_type` | `hackathon`, `competition`, `award`, `other` |
| `certificate_type` | `course`, `internship`, `workshop`, `hackathon`, `other` |
| `company_track` | `service`, `product`, `core`, `other` |
| `prediction_label` | `ready`, `near_ready`, `needs_training` |
| `gap_type` | `technical_skill`, `soft_skill`, `communication`, `projects`, `internships`, `certificates`, `cgpa`, `tenth_marks`, `twelfth_marks`, `backlogs` |
| `roadmap_source` | `gemini`, `fallback` |

**11.2 Tables**

**`college_records`** (admin-imported source of academic truth)

| Column | Type | Rules |
| --- | --- | --- |
| `usn` | text | unique, not null |
| `email` | text | unique, not null |
| `full_name` | text | not null |
| `department` | text | not null |
| `batch_year` | int | not null |
| `semester` | int | 1 to 12 |
| `cgpa` | numeric(4,2) | 0 to 10 |
| `tenth_marks`, `twelfth_marks` | numeric(5,2) | 0 to 100 |
| `backlog_count` | int | default 0, 0 or more |
| `claimed_by_student_id` | uuid | null until claimed, unique, FK `students.id`, on delete set null |
| `imported_at` | timestamptz | default now() |

**`students`**

| Column | Type | Rules |
| --- | --- | --- |
| `auth_user_id` | uuid | unique, not null, FK `auth.users.id`, on delete cascade |
| `usn` | text | unique, not null |
| `full_name` | text | not null, copied from the college record |
| `email` | text | unique, not null |
| `phone` | text | not null |
| `department` | text | not null, copied from the college record |
| `batch_year` | int | not null, copied from the college record |
| `communication_level` | smallint | null, 1 to 5 |
| `career_interests` | text\[\] | default empty |
| `has_no_internship` | boolean | default false |

**`student_academics`** (read-only to students)

| Column | Type | Rules |
| --- | --- | --- |
| `student_id` | uuid | unique, FK `students.id`, on delete cascade |
| `college_record_id` | uuid | FK `college_records.id` |
| `semester` | int | not null |
| `cgpa` | numeric(4,2) | not null, 0 to 10 |
| `tenth_marks`, `twelfth_marks` | numeric(5,2) | not null |
| `backlog_count` | int | not null, default 0 |
| `synced_at` | timestamptz | default now() |

**`skills`** (taxonomy)

| Column | Type | Rules |
| --- | --- | --- |
| `name` | text | unique, not null |
| `category` | skill\_category | not null |
| `aliases` | text\[\] | default empty |
| `is_active` | boolean | default true |

**`student_skills`**

| Column | Type | Rules |
| --- | --- | --- |
| `student_id` | uuid | FK `students.id`, on delete cascade |
| `skill_id` | uuid | FK `skills.id`, on delete restrict |
| `level` | skill\_level | default `beginner` |
|  |  | unique (`student_id`, `skill_id`) |

**`student_projects`**

| Column | Type | Rules |
| --- | --- | --- |
| `student_id` | uuid | FK `students.id`, on delete cascade |
| `title` | text | not null |
| `description` | text | null |
| `tech_stack` | text\[\] | default empty |
| `project_url` | text | null |

**`student_internships`**

| Column | Type | Rules |
| --- | --- | --- |
| `student_id` | uuid | FK `students.id`, on delete cascade |
| `company_name` | text | not null |
| `role_title` | text | not null |
| `duration_months` | int | 1 or more |
| `description` | text | null |

**`student_achievements`**

| Column | Type | Rules |
| --- | --- | --- |
| `student_id` | uuid | FK `students.id`, on delete cascade |
| `achievement_type` | achievement\_type | not null |
| `title` | text | not null |
| `description` | text | null |
| `achieved_on` | date | null |

**`student_certificates`**

| Column | Type | Rules |
| --- | --- | --- |
| `student_id` | uuid | FK `students.id`, on delete cascade |
| `title` | text | not null |
| `certificate_type` | certificate\_type | not null |
| `storage_path` | text | unique, not null (never a URL) |
| `file_name` | text | not null |
| `mime_type` | text | `application/pdf`, `image/jpeg` or `image/png` |
| `size_bytes` | int | 1 to 5242880 |
| `uploaded_at` | timestamptz | default now() |

**`companies`**

| Column | Type | Rules |
| --- | --- | --- |
| `name` | text | unique, not null |
| `role_title` | text | not null |
| `company_track` | company\_track | default `other` |
| `description` | text | null |
| `is_active` | boolean | default true (companies are deactivated, never deleted) |

**`company_requirements`** (one row per company)

| Column | Type | Rules |
| --- | --- | --- |
| `company_id` | uuid | unique, FK `companies.id`, on delete cascade |
| `min_cgpa` | numeric(4,2) | not null, default 0 |
| `min_tenth_marks`, `min_twelfth_marks` | numeric(5,2) | not null, default 0 |
| `max_backlogs` | int | not null, default 0 |
| `min_communication` | smallint | not null, 1 to 5, default 1 |
| `min_projects`, `min_internships`, `min_certificates` | int | not null, default 0 |

**`company_target_skills`**

| Column | Type | Rules |
| --- | --- | --- |
| `company_id` | uuid | FK `companies.id`, on delete cascade |
| `skill_id` | uuid | FK `skills.id`, on delete restrict |
| `importance` | importance\_level | not null |
|  |  | unique (`company_id`, `skill_id`) |

**`predictions`** (immutable history, no `updated_at`)

| Column | Type | Rules |
| --- | --- | --- |
| `student_id` | uuid | FK `students.id`, on delete cascade |
| `company_id` | uuid | FK `companies.id`, on delete restrict |
| `score` | numeric(5,2) | not null, 0 to 100 |
| `label` | prediction\_label | not null |
| `probability` | numeric(6,5) | not null |
| `model_version` | text | not null |
| `feature_snapshot` | jsonb | not null, the 21 features of SDD 9.3 |
| `input_hash` | text | not null, SHA-256 of the feature vector in frozen order plus `model_version` |
| `factors` | jsonb | not null, top positive and negative factors |
| `created_at` | timestamptz | default now() |

**`prediction_gaps`**

| Column | Type | Rules |
| --- | --- | --- |
| `prediction_id` | uuid | FK `predictions.id`, on delete cascade |
| `gap_type` | gap\_type | not null |
| `skill_id` | uuid | null, FK `skills.id`, set for skill gaps |
| `label` | text | not null |
| `importance` | importance\_level | not null |
| `required_value`, `actual_value` | text | null |

**`roadmaps`** (one per prediction)

| Column | Type | Rules |
| --- | --- | --- |
| `prediction_id` | uuid | unique, FK `predictions.id`, on delete cascade |
| `student_id` | uuid | FK `students.id`, on delete cascade |
| `explanation` | text | not null |
| `roadmap` | jsonb | not null, 4 weeks per SDD 10.3 |
| `interview_tips` | jsonb | not null |
| `learning_priorities` | jsonb | not null |
| `source` | roadmap\_source | not null |
| `model_name` | text | null, Gemini model used |
| `generated_at` | timestamptz | default now(), refreshed on regenerate |

**`tpo_users`** (staff profiles for `tpo` and `admin`)

| Column | Type | Rules |
| --- | --- | --- |
| `auth_user_id` | uuid | unique, not null, FK `auth.users.id`, on delete cascade |
| `full_name` | text | not null |
| `email` | text | unique, not null |
| `role` | user\_role | must be `tpo` or `admin` |

**11.3 Views (read-only)**

| View | Purpose |
| --- | --- |
| `v_latest_predictions` | The newest prediction per (`student_id`, `company_id`) |
| `v_student_best_scores` | Per student, the highest score across `v_latest_predictions` |
| `v_tpo_department_readiness` | Per department: total students, assessed students, count per label, average score, using best scores |
| `v_tpo_company_readiness` | Per company: assessed students, count per label, average score, using latest predictions |
| `v_tpo_common_gaps` | Per gap (`gap_type`, `skill_id`, `label`): number of distinct students, using latest predictions |

Filtered TPO queries (by department, company, label or threshold) are built by the service against these views and base tables. There is no stats cache table.

**11.4 Indexes.** `predictions (student_id, company_id, created_at desc)`, `predictions (company_id)`, `predictions (input_hash)`, `prediction_gaps (prediction_id)`, `prediction_gaps (gap_type, skill_id)`, `students (department, batch_year)`, `student_skills (student_id)`, `student_certificates (student_id)`, `college_records (usn)`, `college_records (email)`.

**11.5 Storage.** One private bucket named `certificates`. Object path is `{auth_user_id}/{uuid}.{ext}`. No public or anonymous policies. The backend issues signed URLs that expire after `SIGNED_URL_TTL_SECONDS`.

**11.6 RLS summary.** RLS is enabled on every table.

| Tables | Authenticated student | Anonymous |
| --- | --- | --- |
| `students`, `student_academics`, `student_skills`, `student_projects`, `student_internships`, `student_achievements`, `student_certificates`, `predictions`, `prediction_gaps`, `roadmaps` | select own rows; update own rows only on editable tables (not `student_academics`, not `predictions`) | none |
| `companies`, `company_requirements`, `company_target_skills`, `skills` | select active rows | none |
| `college_records`, `tpo_users` | none | none |

Staff access and all admin writes go through the backend with the service-role key.

**11.7 Mapping from the earlier documents**

| Earlier name | Now |
| --- | --- |
| `users` (SDD) | Supabase `auth.users` plus `students` and `tpo_users` |
| `studentProfiles` (SDD) | `students`, `student_skills`, `student_projects`, `student_internships`, `student_achievements` |
| `academicRecords` (SDD) | `college_records` (source) and `student_academics` (per student) |
| `certificates` (SDD) | `student_certificates` |
| `companies` with embedded requirements (SDD) | `companies`, `company_requirements`, `company_target_skills` |
| `predictions` with embedded gaps and roadmap (SDD) | `predictions`, `prediction_gaps`, `roadmaps` |
| `dashboardStats` (SDD) | Removed, replaced by views |
| `audit_logs` (ADG) | Removed from Version 1 |

**11.8 Seed data (delivered in Sprint 1).** A skills taxonomy of about 40 skills across technical and soft categories; 6 to 8 sample companies with requirements and target skills; about 30 demo `college_records` across several departments. No real student data is seeded.

### SDD 12. Canonical API Specification

This is the only API definition. Every path starts with `/api`. Paths, methods and field names are frozen (ADG 6).

**12.1 Conventions**

- **Format:** JSON with snake\_case keys. Uploads use `multipart/form-data`.
- **Auth:** `Authorization: Bearer <access_token>` on every route except those marked Public.
- **Success envelope:** `success` is true, `data` holds the result, and paginated lists add `meta` with `page`, `page_size` and `total`.
- **Error envelope:** `success` is false and `error` holds `code`, `message` and optional `details` (a list of field errors).
- **Pagination:** `page` defaults to 1, `page_size` defaults to 20 with a maximum of 100.
- **Identity:** the student is always taken from the JWT. No endpoint accepts a `student_id` for student routes.
- **Validation:** every body, query and path parameter is validated before any work is done.

| HTTP | Error code | When |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Invalid input, or read-only fields sent in a body |
| 400 | `PROFILE_INCOMPLETE` | Prediction requested before `communication_level` is set |
| 400 | `EMAIL_DOMAIN_NOT_ALLOWED` | Registration email domain not permitted |
| 401 | `UNAUTHENTICATED`, `TOKEN_EXPIRED`, `INVALID_CREDENTIALS` | Missing, expired or wrong credentials |
| 403 | `FORBIDDEN`, `EMAIL_NOT_CONFIRMED` | Wrong role, or login before email confirmation |
| 404 | `NOT_FOUND`, `COLLEGE_RECORD_NOT_FOUND` | Missing resource, or no matching USN and email record |
| 409 | `RECORD_ALREADY_CLAIMED`, `EMAIL_ALREADY_REGISTERED`, `COMPANY_INACTIVE` | Conflicts |
| 413 | `FILE_TOO_LARGE` | File above the size limit |
| 415 | `UNSUPPORTED_FILE_TYPE` | Not PDF, JPG or PNG (or not CSV on import) |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected failure |
| 503 | `ML_UNAVAILABLE` | ML service unreachable |

**12.2 System and reference**

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | API status and whether the ML service is reachable |
| GET | `/api/skills` | Any signed-in user | Active skills taxonomy, optional `category` filter |

**12.3 Authentication**

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Student registration (flow in SDD 6.2) |
| POST | `/api/auth/login` | Public | Sign in, returns tokens |
| POST | `/api/auth/refresh` | Public | Exchange a refresh token for new tokens |
| POST | `/api/auth/logout` | Any signed-in user | Revoke the user's sessions |
| GET | `/api/auth/me` | Any signed-in user | Current role, name, email and `student_id` if a student |

- Register body: `usn`, `email`, `phone`, `password`. Name, department and academics come from the matched college record. Response 201 with the student summary and no tokens.
- Login body: `email`, `password`. Response: `access_token`, `refresh_token`, `expires_in` and a `user` object with `role`, `full_name` and `student_id`.
- Refresh body: `refresh_token`.

**12.4 Student profile**

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/profile/me` | student | Full profile |
| PUT | `/api/profile/me` | student | Replace all editable fields atomically |

- GET returns: student identity, `academics` (read-only), `communication_level`, `career_interests`, `has_no_internship`, `skills` (with `skill_id`, `name`, `category`, `level`), `projects`, `internships`, `achievements`, `certificate_count` and `profile_completion` (`score` and `missing` list per SDD 8.2).
- PUT body fields: `phone`, `communication_level`, `career_interests`, `has_no_internship`, `skills` (`skill_id`, `level`), `projects` (`title`, optional `description`, `tech_stack`, `project_url`), `internships` (`company_name`, `role_title`, `duration_months`, optional `description`), `achievements` (`achievement_type`, `title`, optional `description`, `achieved_on`). Response is the same shape as GET.
- Limits: 30 skills, 10 projects, 10 internships, 20 achievements, 5 career interests of up to 50 characters each. Any read-only field in the body returns `VALIDATION_ERROR`.

**12.5 Certificates**

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/certificates` | student | Upload one file with `title` and `certificate_type` |
| GET | `/api/certificates` | student | List own certificates, each with a short-lived `signed_url` |
| DELETE | `/api/certificates/:id` | student | Delete the record and the stored file |

Uploads follow SDD 8.7 (PDF, JPG or PNG, up to 5 MB, validated by MIME type and file signature). Response 201 returns the certificate metadata.

**12.6 Companies, prediction and roadmap**

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/companies` | Any signed-in user | Active companies with requirements and target skills |
| GET | `/api/companies/:id` | Any signed-in user | One company |
| POST | `/api/predict` | student | Run or reuse a company-specific prediction |
| GET | `/api/predictions/history` | student | Own saved predictions, newest first, optional `company_id` |
| GET | `/api/predictions/:id` | student (own) | Full detail with gaps, factors and roadmap |
| POST | `/api/predictions/:id/roadmap` | student (own) | Regenerate the roadmap (retries Gemini) |

`POST /api/predict` takes `company_id` and optional `force` (default false). Steps:

1. Confirm the company is active and `communication_level` is set.
2. Build the 21-feature vector from the student's current data and the company requirements.
3. Compute `input_hash`. If the latest prediction for this student and company has the same hash and `force` is false, return it with `reused` true and status 200.
4. Otherwise call the ML service, use the returned label, compute gaps (SDD 8.4) and save the prediction and gaps.
5. Build the anonymized payload, call Gemini or the fallback, validate, and save the roadmap.
6. Return status 201 with: `id`, `company`, `score`, `label`, `probability`, `model_version`, `factors` (`positive` and `negative` lists), `gaps`, `roadmap` (`explanation`, `roadmap`, `interview_tips`, `learning_priorities`, `source`), `reused` and `created_at`.

In Sprint 5 the `roadmap` field is null. It is populated from Sprint 6 onward.

`/api/predictions/history` items hold `id`, `company` (`id`, `name`), `score`, `label`, `model_version` and `created_at`, with pagination `meta`.

**12.7 Dashboards**

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/dashboard/student` | student | Everything the student dashboard shows |
| GET | `/api/tpo/analytics` | tpo, admin | Department, company and gap analytics |
| GET | `/api/tpo/students` | tpo, admin | Filterable student list with readiness |

- **Student dashboard** returns: profile summary, academics, `profile_completion`, certificate count, the latest prediction per company (`company`, `score`, `label`, `created_at`), the most recent prediction in full (score, label, factors, gaps, roadmap) as the selected company, and the history count.
- **TPO analytics** query: `department`, `batch_year`, `company_id`. It returns: `summary` (`total_students`, `assessed`, `not_assessed`), `readiness_distribution` (count per label), `department_readiness`, `company_readiness`, `common_gaps` (top 10 with student counts) and `default_threshold`. Without `company_id`, readiness uses each student's best latest score. With it, readiness uses that company's latest scores.
- **TPO students** query: `department`, `batch_year`, `company_id`, `label`, `threshold` (only students scoring below it), `assessed` (true or false), `search` (name or USN), `sort` (`score_asc` default, `score_desc`, `name`), `page`, `page_size`. Each item holds `student_id`, `full_name`, `usn`, `department`, `batch_year`, `score`, `label`, `top_gaps` (up to 3) and `last_assessed_at`. It never returns email, phone or files.

**12.8 Admin (minimal Version 1)**

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/admin/college-records/import` | admin | Import college records from CSV |
| GET | `/api/admin/college-records` | admin | List records with a claimed flag |
| GET | `/api/admin/companies` | admin | All companies including inactive |
| POST | `/api/admin/companies` | admin | Create a company with requirements and target skills |
| PUT | `/api/admin/companies/:id` | admin | Replace a company's details, requirements, target skills and `is_active` |
| GET | `/api/admin/users` | admin | List staff accounts |
| POST | `/api/admin/users` | admin | Create a `tpo` or `admin` account |

- **CSV import:** columns `usn`, `email`, `full_name`, `department`, `batch_year`, `semester`, `cgpa`, `tenth_marks`, `twelfth_marks`, `backlog_count`. Maximum 2 MB and 5000 rows. Records are upserted by USN. For a record already claimed, the matching `student_academics` row and the student's name, department and batch year are refreshed. The import is all-or-nothing: if any row is invalid, nothing is written and the response lists `row` and `message` for each error. A success returns `inserted` and `updated` counts.
- **Company body:** `name`, `role_title`, `company_track`, `description`, `requirements` (the eight fields of `company_requirements`) and `target_skills` (`skill_id`, `importance`). Requirement changes alter the feature vector, so students get fresh predictions on their next request.
- **Staff creation body:** `full_name`, `email`, `password`, `role`. The auth account is created pre-confirmed because an admin vouches for it.
- Not in Version 1: deleting companies, editing the skills taxonomy, deleting college records.

**12.9 Internal ML service API.** Not under `/api` and never exposed to browsers. Every call needs `X-Internal-Key`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Liveness and loaded model version |
| GET | `/model/info` | Model version, training date, metrics, feature list |
| POST | `/predict` | Body holds the 21 named features. Returns `probability`, `score`, `label`, `model_version` and `factors` (each with `feature`, `label`, `impact`, `direction`) |

**12.10 Mapping from the earlier documents**

| Earlier endpoint | Now |
| --- | --- |
| SDD `POST /api/auth/register`, `POST /api/auth/login` | Kept. Added `refresh`, `logout`, `me`. |
| ADG `POST /auth/logout` | `POST /api/auth/logout` |
| SDD `GET/PUT /api/profile/me`, ADG `GET/PATCH /students/me` | `GET/PUT /api/profile/me` |
| SDD `POST /api/certificates`, ADG `POST /certificates/upload` | `POST /api/certificates` plus list and delete |
| SDD `GET /api/companies`, ADG `GET /companies` | `GET /api/companies` plus `/:id` |
| SDD `POST /api/predict`, ADG `POST /predictions` | `POST /api/predict` |
| SDD and ADG history | `GET /api/predictions/history` plus `/:id` |
| ADG `POST /roadmap/generate` | Inside `POST /api/predict`, retry through `POST /api/predictions/:id/roadmap` |
| ADG `GET /dashboards/student` | `GET /api/dashboard/student` |
| SDD `GET /api/tpo/analytics`, ADG `GET /dashboards/tpo` | `GET /api/tpo/analytics` plus `GET /api/tpo/students` |
| none | `/api/admin/*`, `/api/skills`, `/api/health` added for the minimal admin and the frontend |

### SDD 13. Workflow

1. Admin imports college records (`POST /api/admin/college-records/import`).
2. Student registers with USN, college email, phone and password. The system matches the college record and links academics.
3. Student confirms the email and logs in.
4. Student completes editable profile fields (`PUT /api/profile/me`) and uploads certificates.
5. Student selects a company and requests a prediction (`POST /api/predict`).
6. The backend builds features, the ML service scores them, the backend computes gaps and saves the result.
7. The backend sends the anonymized payload to Gemini (or uses the fallback) and saves the roadmap.
8. Student sees score, label, factors, gaps and roadmap, and later sees the same saved result until the input changes.
9. TPO views analytics and weak-student lists.
10. When the profile, certificates or company requirements change, the next prediction request creates a fresh result.

### SDD 14. Testing Strategy

| Area | Checks |
| --- | --- |
| Authentication | Register with matching and non-matching records, claimed record, wrong domain, unconfirmed login, login, refresh, logout, token expiry, role guards |
| Profile | Academics are read-only, editable fields save atomically, limits enforced, completion formula correct |
| Uploads | PDF, JPG and PNG accepted; oversize, wrong type and fake extension rejected; signed URLs expire; other students cannot access files |
| ML service | Same input gives the same score, feature order enforced, key required, SHAP returns three positive and three negative factors, model metadata present |
| Prediction | Company-specific scores differ, label thresholds correct at 49.99, 50, 74.99 and 75, reuse by `input_hash`, `force` creates a new row, history order |
| Gaps | Missing required and preferred skills, non-skill gaps, no gaps for a fully qualified student |
| Gemini | Payload never contains forbidden fields, invalid output triggers fallback, timeout triggers fallback, regenerate endpoint works |
| Dashboards | Student dashboard content, TPO filters and thresholds, not-assessed counts, TPO responses never contain email, phone or files |
| Admin | CSV import all-or-nothing, claimed-record refresh, company edit changes next prediction, staff creation, non-admin blocked |
| Security | RLS blocks anonymous and cross-student reads, service key absent from responses, no student can read another student's data |

Tools: Jest and Supertest (backend), pytest (ML service), Vitest (frontend).

### SDD 15. Acceptance Criteria for Version 1

- A student can register against a college record, log in and see auto-loaded academic information.
- A student can edit allowed profile fields and upload certificate proof.
- A student can select a company and get a company-specific readiness score, label, factors, gaps and roadmap.
- The same input gives the same score, and results are saved and reused until the input changes.
- Gemini receives only the anonymized payload, and a Gemini failure never blocks a prediction.
- The student dashboard shows score, gaps, roadmap, certificate status and history.
- The TPO dashboard shows department-wise and company-wise readiness, common gaps and a filterable weak-student list.
- An admin can import college records, manage companies and requirements, and create staff accounts.
- No document, table, endpoint or code path refers to MongoDB, a custom password store or an LLM-calculated score.

### SDD 16. Future Scope (not in Version 1)

Local LLM, chatbot, resume analyzer, mock and voice interview, automatic daily company updates, multi-college support, mobile app, advanced forecasting, audit logs, certificate OCR and verification, skills taxonomy editor, training on real placement outcomes.

## Part 3: Sprint Plan v1.1

### Sprint Rules

- Build only the sprint requested. Never build ahead and never modify approved sprints without approval.
- Each sprint response follows this order: implementation plan, complete code, created and modified files, installation steps, testing steps, common errors, then a stop to wait for approval.
- Any conflict with the ADG or SDD stops the sprint until the conflict is explained and resolved in the documents.
- Claude builds the backend, database and ML work. Antigravity builds the frontend pages listed under Frontend unlock, using only the SDD 12 contract.

### Sprint Overview

| Sprint | Name | Depends on |
| --- | --- | --- |
| 1 | Foundation | none |
| 2 | Authentication, roles and academic auto-load | 1 |
| 3 | Student profile and certificates | 2 |
| 4 | Companies and ML service | 1 (3 for realistic data) |
| 5 | Prediction, gaps and history | 3, 4 |
| 6 | Gemini explanation and roadmap | 5 |
| 7 | Dashboards | 5, 6 |
| 8 | Minimal admin | 2, 4 |
| 9 | Testing, hardening and release | all |

### Sprint 1: Foundation

- **Build:** the monorepo folders from ADG 5; Supabase migrations for every enum, table, trigger, index, view, RLS policy and the private `certificates` bucket from SDD 11; seed data from SDD 11.8; backend skeleton with config and env validation, response envelope, central error handler, validation helper, logger and `GET /api/health`; `.env.example` files; test setup; frontend scaffold (Vite, routing shell, design tokens, API client that understands the envelope).
- **Do not build:** authentication, any other endpoint, ML service code, Gemini code.
- **Acceptance:** migrations apply cleanly to an empty Supabase project; seeds load; anonymous queries to every table return nothing; `/api/health` returns the envelope; backend tests run.
- **Frontend unlock:** app shell and layout only.

### Sprint 2: Authentication, Roles and Academic Auto-load

- **Build:** `POST /api/auth/register`, `login`, `refresh`, `logout`, `GET /api/auth/me`; `authenticate` and `authorize` middleware; email-domain check; college-record matching and claim with rollback; admin bootstrap script; auth tests.
- **Do not build:** profile, uploads, admin endpoints, CSV import.
- **Acceptance:** every case in the SDD 14 authentication row passes.
- **Frontend unlock:** landing, login, registration.

### Sprint 3: Student Profile and Certificates

- **Build:** `GET /api/skills`; `GET` and `PUT /api/profile/me`; profile completion calculation; `POST`, `GET` and `DELETE /api/certificates` with type, size and signature validation and signed URLs.
- **Do not build:** companies, prediction, dashboards.
- **Acceptance:** SDD 14 profile and upload rows pass; PUT is atomic; read-only fields are rejected.
- **Frontend unlock:** profile page and certificate upload UI.

### Sprint 4: Companies and ML Service

- **Build:** `GET /api/companies` and `/:id`; the full `ml-service`: synthetic data generator, training, versioned artifact with metadata, FastAPI `/health`, `/model/info`, `/predict`, SHAP factors, internal-key check, pytest; backend `src/ml` client and `/api/health` ML reachability.
- **Do not build:** `POST /api/predict`, gap logic, Gemini.
- **Acceptance:** identical requests return identical scores; metrics file exists; each prediction returns 3 positive and 3 negative factors; calls without the key are rejected.
- **Frontend unlock:** company selection page.

### Sprint 5: Prediction, Gaps and History

- **Build:** feature builder, `input_hash`, label derivation, gap computation, `POST /api/predict` (roadmap is null), `GET /api/predictions/history`, `GET /api/predictions/:id`.
- **Do not build:** Gemini, roadmap storage, dashboards.
- **Acceptance:** SDD 14 prediction and gaps rows pass, including threshold boundaries and reuse behavior.
- **Frontend unlock:** prediction result page (score, label, factors, gaps) and history page.

### Sprint 6: Gemini Explanation and Roadmap

- **Build:** anonymizer, fixed prompt, output schema validator, deterministic fallback template, roadmap persistence, integration into `POST /api/predict`, `POST /api/predictions/:id/roadmap`.
- **Do not build:** chatbot behavior, free-text student questions, any scoring influence.
- **Acceptance:** SDD 14 Gemini row passes; a unit test proves the payload has no forbidden fields; the app works with the Gemini key removed (fallback).
- **Frontend unlock:** roadmap, explanation and interview tips sections.

### Sprint 7: Dashboards

- **Build:** `GET /api/dashboard/student`; the SQL views from SDD 11.3; `GET /api/tpo/analytics`; `GET /api/tpo/students` with all filters.
- **Do not build:** admin endpoints, exports, forecasting.
- **Acceptance:** SDD 14 dashboards row passes; TPO responses contain no contact data.
- **Frontend unlock:** student dashboard and TPO dashboard.

### Sprint 8: Minimal Admin

- **Build:** college-record CSV import and list; admin company create, update and list; staff user create and list.
- **Do not build:** deletes, taxonomy editor, analytics for admin.
- **Acceptance:** SDD 14 admin row passes.
- **Frontend unlock:** admin panel with three tabs.

### Sprint 9: Testing, Hardening and Release

- **Build:** rate limiting, CORS and security headers, input-limit audit, RLS audit, full test pass against SDD 14, acceptance run against SDD 15, README and runbook, bug fixes only.
- **Do not build:** any new feature.
- **Acceptance:** every SDD 15 criterion verified and recorded.

### Sprint Prompt Template (replaces the earlier template)

```
PROJECT: AI Placement Intelligence Platform, Version 1
CURRENT SPRINT: <number and name from the Sprint Plan>

OBJECTIVE
Build ONLY the current sprint. Do not build future sprints.
Do not modify approved sprints. Follow the ADG v1.1 and SDD v1.1 exactly.

STACK
Frontend: React + Vite (built by Antigravity)
Backend: Node.js + Express
Database: Supabase PostgreSQL
Auth: Supabase Auth, JWT verified by Express
Storage: Supabase Storage (private)
Prediction: Python FastAPI ML service
Explanation and roadmap: Gemini API (anonymized payload only)

RULES
Do not change folder structure, table names, API paths or enum values.
Do not create unnecessary files. Keep code modular and production-ready.

SCOPE
Build: <copy the Build list of this sprint>
Do not build: <copy the Do not build list of this sprint>

EXPECTED OUTPUT
Implementation plan, complete code, created files, modified files,
installation steps, testing steps, common errors to check.

IMPORTANT
If any requirement conflicts with the ADG or SDD, STOP and explain
the conflict before writing code. The documents are the source of truth.
```

### Approval Checklist

1. Confirm or change the 13 defaults in Section 2.
2. Confirm the canonical schema (SDD 11) and API (SDD 12).
3. Confirm the nine-sprint plan.
4. Say Start Sprint 1, and I will present the Sprint 1 implementation plan before any code.

## Version 1.2 amendment — Department administrators

This owner-authorized amendment updates ADG 6 and the SDD 6, 11 and 12 role, schema and API contracts. The sole college admin sees college records and registered profiles across departments. A department_admin uses a college-provided email and password, and can only read students in the department assigned in tpo_users.department. Student files retain their private storage contract.

POST /api/admin/users accepts tpo or department_admin. A department admin requires an existing department name. Only bootstrap creates the college admin. GET /api/admin/college-records scopes both rows and totals for department admins. GET /api/admin/students/:id returns the registered profile within the caller's scope. An out-of-scope profile returns 404. The department role has no TPO analytics, import, company management or staff management permissions.

## v1.3 amendment to SDD 12 — Registration email correction
The college admin can update the inbox for an unclaimed college record using PUT /api/admin/college-records/:id/email. The strict request contains email and previous_email. The response contains id and email. A stale record or claimed account rejects the change. Student registration still requires the roster email and mailbox confirmation.

## v1.4 amendment to SDD 12 - College record search (implemented)

To locate students across roster pages, GET /api/admin/college-records accepts optional search for a case-insensitive partial name or USN. Department scope applies to matches and totals before pagination. Existing requests keep their previous behavior.

## SDD 12 v1.5 - Login availability
POST /api/auth/login returns AUTH_UNAVAILABLE (503) when the backend cannot reach the authentication or account data service.
