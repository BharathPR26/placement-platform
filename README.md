# AI Campus Placement Intelligence Platform

Students select a company to see their readiness score, contributing factors, gaps and four-week preparation roadmap. Placement officers view cohort results. Administrators manage college records, company requirements and staff accounts.

**Release status:** local release candidate. See [release evidence and outstanding acceptance checks](docs/RELEASE_REPORT.md).

## Run Placement Predictor on this laptop

Open the placement-platform folder in VS Code. In a terminal at the project root, run

```powershell
node start.mjs
```

Leave the terminal open and use the Local URL printed by Vite. The preferred ports are 5173 for the website and 4000 for the API. The launcher chooses free ports if those are busy and pairs the website with its own API. Close old tabs before entering data. A different port has separate browser storage, so earlier practice scores and calendar entries remain on their original port.

Check the Supabase target hostname in the terminal against your project dashboard. The startup check uses public Auth settings and read-only table counts. For a fresh seeded database expect 40 skills, 8 companies and 30 college records. This checks access, not a student login. If the check fails, review the URL and keys before submitting anything. The API health page at /api/health checks the embedded model independently. Press Ctrl+C in the launcher terminal to stop both services.

### If sign-in is unavailable

The launcher waits for the API and routes requests through the frontend. Check [the local health response](http://localhost:5173/api/health) for the DNN version. This confirms API connectivity only. A live account still requires the configured Supabase service. Keep the launch terminal open.

### Offline student demonstration

Open **Placement-Predictor-Demo.html** in a desktop browser. The standalone file uses a synthetic student, the same scoring functions and eight illustrative roles. Use sample details only. Profile edits and demo reports reset on reload. No account, Supabase, external AI service or file upload is used. Browser storage is needed for practice history. Resource links open external sites only when clicked. Microphone access and sandboxed coding depend on browser support.

Rebuild the standalone file with `node demo.mjs` after editing the student screens. Use `node verify-student.mjs` for grading and synthetic scoring checks. To exercise the offline React components, run `node demo.mjs --check` followed by `node frontend/demo/check.cjs`.

### Assessment rules

Save a skill and level in Skills & Assessments, then choose Take Assessment. Each quiz has ten questions, four choices and one mark per answer. The latest result is displayed out of ten and multiplied by ten for readiness. Practical JavaScript and interview self-review retain separate rubrics. Select Other skill to store a custom name and level locally. Unmatched skills do not add readiness points.

### Optional free-tier quizzes

Gemini stays off by default. Only for a dedicated project with billing disabled and confirmed free access, set GEMINI_API_KEY privately in backend/.env, GEMINI_MODEL=gemini-3.1-flash-lite and GEMINI_FREE_TIER_CONFIRMED=true. Restart the backend. This switch also controls existing roadmap generation. It cannot detect later billing changes. Leave it false unless you have verified the project. Never enter personal data in a skill name. Quiz generation sends the skill and difficulty settings. No paid fallback is configured.

Beginner, intermediate and advanced request Easy/Medium/Difficult counts of 6/3/1, 3/5/2 and 1/3/6. Validation catches malformed and repeated items but cannot certify factual correctness. If generation fails, supported subjects use a fixed mixed bank that may repeat. Other subjects retain manual entry. Grading tokens last 30 minutes on one backend process, with up to 15 starts per student per hour. Server restarts invalidate attempts. Offline demo quizzes use local answers only.

The required aptitude assessment has three levels of ten questions each. The server computes the answer key from mathematical templates. If enabled, Gemini can vary the numerical inputs. Students see marks out of 30. The application rounds the percentage for Quantitative Aptitude. Individual skill quizzes remain optional and use ten questions.

The communication exercise records three answers of up to 90 seconds each. Audio stays in the browser. The student rates each answer on six criteria. The weighted self-review is a practice score. No automated speech proficiency claim is made. Readiness remains provisional until both required assessments are complete.

The latest submitted attempt supplies the current skill rating. Saved profile reports and TPO analytics use the profile only. Practice reports can include self-declared values. Quiz drafts can survive a refresh in the same tab while the API attempt is valid. Restarting the API invalidates outstanding quizzes.

### Student portal - Phase 1

My Profile saves contact information and optional career interests. Skills & Assessments saves skills, internships, projects and achievements. Use Upload for each certificate. Personal and academic details determine profile completion. Missing communication and internships do not block a preview. Custom skill definitions and unsynced practice entries depend on the browser.

## First install or dependency repair

Use Node.js 20.12 or newer. Stop the servers before reinstalling dependencies.

```powershell
npm.cmd ci --prefix backend --no-audit --no-fund
npm.cmd ci --prefix frontend --no-audit --no-fund
```

For a new clone only, create missing configuration files in PowerShell. Preserve existing settings.

```powershell
foreach ($folder in 'backend','frontend') {
  if (-not (Test-Path "$folder/.env")) { Copy-Item "$folder/.env.example" "$folder/.env" }
}
```

Set the Supabase credentials in backend/.env following [the runbook](docs/RUNBOOK.md). Keep private keys out of the frontend and Git. Use the existing database as configured. No schema changes are required for level-based skills. Express loads the trained DNNs directly from backend/src/ml/readiness.json.

## Interpreting a result

Two nonnegative-weight neural networks trained on synthetic rubric targets estimate preparation on a 0–100 scale. The model inputs are six weighted categories. Reference points explain the rubric and can differ slightly from the model output. They are not SHAP values. The legacy probability column stores normalized readiness for these reports. No score is a validated hiring probability.

- Overall skills average active company requirements equally. Experience targets are two projects, one internship, three certificates and three achievements.
- Company weights start at 55 required, 15 preferred, 15 projects, 10 internships, 3 certificates and 2 achievements. Unspecified experience targets release points to skills. Company experience uses target skill mentions and selected aliases such as PostgreSQL for SQL in the recorded titles, descriptions or technologies. This heuristic can miss synonyms. Distinct projects and certificates are counted by normalized title.
- Missing skill entries earn zero. Existing levels map to 30/60/90. Optional manual scores override levels. Communication uses the separate 1–5 level once as a required skill.
- Academics determine eligibility separately. Overall clearance requires no active backlog. Role cutoffs use the company record.
- Opening the dashboard, overall report or company preview recomputes from the latest profile and catalog. Saving a report adds a historical snapshot for the student and TPO, with reuse for unchanged inputs. Gemini is optional for roadmaps only.

To reproduce both models, run `python -m training.train_readiness` from `ml-service` with the Python dependencies installed. This replaces the bundled weights. Restart Express to load the new version. The training data uses the eight illustrative roles in the seed file. Real company updates change inference inputs without retraining.

### Student history and calendar

The separate Placement-Predictor database already has migration 20261220000001_student_workspace.sql. Do not run it again. For an approved fresh database, apply migrations in order. Enable STUDENT_ARCHIVE=true in the backend only after the four tables exist. Restart the API and check student_archive on /api/health. That flag indicates configuration only. Test account storage by creating an event, signing out and checking it in a second browser.

Overall and company practice snapshots keep the roadmap shown at evaluation time. Profile-based reports use Save assessment and roadmap. My Progress charts recorded evaluations. The dedicated roadmap page tracks tasks separately for overall readiness and each company. Checking tasks never changes a readiness score.

Student Calendar shows reminders while open. Account mode stores new calendar edits, plans, tasks, submitted assessments and report copies in Supabase. Local mode and the standalone demo depend on browser storage. Older browser data is not automatically imported in bulk. Use separate browser profiles on shared devices. If a concurrent edit fails, reload before trying again.

### Check the running version

Open /api/health on the website origin. The updated API reports assessments.available and the model version. If assessment routes return 404 and that field is missing, the frontend is connected to an older backend. The gemini_configured flag only checks configuration. It does not verify billing, network access or quota.

The offline student account checks use simulated providers. Run node --permission --allow-fs-read=. verify-student-auth.mjs from the project root on Node 24.

### Local student demo logins

Development only. The Vite demo middleware accepts local student aliases only for the project selected in Placement-Predictor-demo-project.txt in the Windows user AppData/Local/Temp directory. It uses the existing Placement-Predictor-demo-30.csv from that directory. Keep these files private. Removing the project marker and restarting disables the aliases. Clearing temporary files may disable them. These logins are predictable, so use fictional data only. Original Supabase addresses and passwords remain in place.
