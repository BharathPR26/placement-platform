# Placement Predictor student portal verification

20 December 2026 · Local student demo · Branch aishwarya

## Verification status

The latest frontend run passed 80 tests in eight files, including project-specific TPO alias checks. These tests simulate API responses. The production build passed and excluded the development alias mapping. The backend interview check used the actual DNN with synthetic data and simulated grading and storage.

The updated server ran on port 5176. The earlier live Gemini attempt failed. After restart the authenticated interview endpoint rejected silence and manual grades with HTTP 400, then accepted three synthetic spoken answers and returned a Gemini grade of 97/100. Supabase saved that grade. The student readiness endpoint returned 97 as the communication input for overall readiness and all eight roles. Nisha's provisional overall result moved from 0 to 13.3. Deactivating the test restored 0. A fresh login confirmed the deactivation and all three feedback entries remained in the archive. Treat this historical attempt as a synthetic test. A physical microphone and real student grading reliability remain unverified.

Two new demo TPO accounts were registered with confirmed example.com identifiers. Local development aliases only apply to this project. No Gmail inbox was created. Both accounts logged in through the live API, loaded 30 students, queried analytics, applied a threshold of 50, and logged out. Both received HTTP 403 for Admin users and private student workspaces. The demo student received HTTP 403 for TPO and Admin requests. Prior live Admin API checks succeeded. Anika also signed in through Chrome. The live TPO walkthrough verified both pages of the roster (20 and 10 students), single-student search, the eight-company catalog, filtering by Zoho, an empty search result and logout. The final filter spacing adjustment awaits visual recheck. Admin browser testing remains separate.

## Browser checks

All nine student pages fit at 320, 360 and 768 CSS pixels after fixing certificate input overflow. Expanded portfolio forms also fit at 320 and 390 pixels. These were browser viewport checks. One delayed session returned to login and signing in again worked. The cause was not confirmed.

One Nisha demo session on localhost port 5175. Elapsed times include automation overhead from clicking a sidebar link to a visible data-dependent marker. These are single observations before the last background prefetch adjustment. Network conditions and expired cache entries affect first visits.

| Page | Visible marker | Before | First after | Repeat after |
|---|---|---:|---:|---:|
| My Profile | USN | 1814 ms | 1198 ms | 203 ms |
| Skills & Assessments | Add skill | 1028 ms | 918 ms | 184 ms |
| Overall Readiness | How Your Score Works | 1044 ms | 270 ms | 207 ms |
| Company Match | Accenture | 1727 ms | 1211 ms | 184 ms |
| Overview | Current company readiness | 1331 ms | 210 ms | 200 ms |

Tested all nine navigation destinations, login and logout, alias display, academic labels, profile fields, interview opening and cancellation, both back arrows, custom skill draft recovery and cleanup, missing ratings, Accenture readiness, the roadmap, saved evaluations, progress and calendar refresh. Nisha had a provisional zero score and eight academically eligible companies. The ineligible label was checked with test data. Viewing evaluations can create normal report snapshots. A hot-reload error during edits cleared after a full reload.

The old client discarded completed readiness requests immediately. The session cache now shares in-flight requests, reuses dashboard scores for identical inputs and caches up to 40 entries for 60 seconds. Profile and assessment writes invalidate cached results. Snapshot writes invalidate archive reads. Other-device changes can take up to the cache lifetime to appear on the next navigation. The updated backend loads the archive alongside calendar and roadmap documents. The project uses separate role-specific endpoints for staff.

## How the scores work

Readiness is a preparation estimate. Hiring outcomes have not been validated on real student records. The six reference budgets are policy choices in ml-service/training/readiness_data.py and backend/src/services/readinessCore.js. Learned DNN parameters are separate.

| Factor | Reference maximum | Calculation | Limitation | Recommendation |
|---|---:|---|---|---|
| Required skills | 55 | Average within the group for each role | Equal shares within each group | Review with placement staff |
| Preferred skills | 15 | Average within the group for each role | A role with one group assigns its skill budget to that group | Check role definitions |
| Aptitude, communication, coding and other skills | Included above | Only when required or preferred by a role. Communication joins required skills for a positive communication minimum. Aptitude is normalized from 30 and skill quizzes from 10 to 100 | Missing ratings count as zero for relevant inputs | Keep provisional results separate from assessed weaknesses |
| Declared and assessed proficiency | No separate bonus | Assessment, numeric profile score, then beginner 30, intermediate 60 or advanced 90. Browser practice inputs can supersede matching values in previews | Self-declarations are unverified | Keep source labels visible |
| Projects | 15 | Overall 7.5 per distinct title up to two. Company uses matching count divided by its configured minimum, capped at full credit | No quality or complexity evaluation | Consider an evidence rubric with approval |
| Internships | 10 | Overall one distinct employer and role combination earns full credit. Company uses its own minimum | Duration and quality are ignored | Review the single-entry cap |
| Certificates | 3 | Overall one per distinct title up to three. Company uses its configured minimum | Title matching does not verify competence | Verify supporting evidence |
| Achievements | 2 | Up to three distinct titles for full credit | No quality distinction | Consider evidence categories |
| Academics | 0 | Check company criteria separately | Eligibility depends on configured thresholds | Keep separate |

Overall skills average the active roles. Each skill's maximum is the average of its shares across roles, including zero for roles that omit it. Individual skill rows explain group totals. Adding both would double count. Displayed points are rounded.

Company experience uses normalized keyword matches against target skills and related terms. A zero minimum for projects, internships or certificates returns the unused points to the skill groups proportionally. Overall experience counts distinct entries without role matching. A single matching project can earn all 15 company points when the role asks for one.

### Current reference points from the live readiness endpoint

| Scope | Required | Preferred | Projects | Internships | Certificates | Achievements |
|---|---:|---:|---:|---:|---:|---:|
| Overall and L&T Technology Services | 55 | 15 | 15 | 10 | 3 | 2 |
| Accenture, Capgemini, Cognizant, Infosys, TCS, Zoho | 62.9 | 17.1 | 15 | 0 | 3 | 2 |
| Wipro | 65.2 | 17.8 | 15 | 0 | 0 | 2 |

Examples of shares within the overall skill budget include Communication 13.8 across eight roles, Problem Solving 6.9 across four, Java 3.6 across four and Quantitative Aptitude 1.9 across two. These change with the role catalogue.

The generator simulates relevance using random counts. Serving uses keyword matching and deduplication. This is a source of uncertainty. In ml-service/training/train_readiness.py the training target is the sum of the six normalized inputs. Training uses 16,000 synthetic rows. Inference divides the point inputs by 100, applies the learned nonnegative dense layers with ReLU, normalizes against the zero and full-input predictions, bounds the output to 0–100 and rounds to one decimal. The model approximates the policy. Input points are not exact causal contributions to its final output.

No model, dataset or policy coefficients changed. The interview uses an existing input. Before changing category budgets or introducing quality measures, agree on the rubric, update the generator and serving logic together and evaluate the need for retraining with held-out data.

## Communication assessment

Students record, replay and replace three responses of 5 to 90 seconds. Submission sends mono 16 kHz PCM to the authenticated backend. The server checks the length and signal, constructs WAV inputs and requests structured Gemini feedback. Use HTTPS outside localhost. Use fictional practice answers without personal or confidential details. Google may use free-tier inputs for product improvement and human review.

Each answer receives seven equal 0–5 ratings for fluency, grammar, vocabulary, clarity, relevance, sentence formation and organization. The prompt explicitly excludes regional accent as a penalty. Bias and consistency still need human evaluation. The server rounds 100 times the question sum divided by 35, and 100 times the combined raw sum divided by 105. It stores ratings, feedback and scores in the existing student archive. The application does not persist recordings. Invalid results receive no fallback grade.

The updated backend reads the most recent interview or removal for the authenticated student. With account storage enabled, browser communication marks cannot override the verified result. The 100-point grade is divided by 20 for the existing five-point input. Old self-reviews do not complete the required interview. Readiness remains provisional until the required assessments are complete.

## Database and account boundaries

No schema or email migration was run. The local demo roster produced 30 distinct aliases. Profile display and local sign-in use the aliases. Supabase Auth retains the original addresses. Only assigned demo accounts should be used. A Gmail-looking alias could belong to another person. Keep aliases local unless the addresses are owned and verified. Before a migration, compare the exact demo IDs with authentication and profile records, check collisions across all accounts and obtain separate approval. No verification mail was sent.

## Files touched in this update

- Backend AI and storage — backend/src/ai/interview.js, backend/src/routes/dashboard.routes.js, backend/src/services/workspace.js, backend/src/services/interviewScore.js, backend/src/services/health.service.js
- Readiness — backend/src/services/dashboard.service.js, backend/src/services/prediction.service.js, backend/src/services/readinessCore.js
- Frontend services — frontend/src/services/apiClient.js, frontend/src/services/practice.js, frontend/src/services/workspace.js, frontend/src/services/plan.js, frontend/src/hooks/useAuth.jsx
- Navigation — frontend/src/components/BackLink.jsx, frontend/src/components/BackLink.css
- Pages in frontend/src/pages — Dashboards.jsx, ProfilePage.jsx, Portfolio.jsx, Assessments.jsx, VoiceInterview.jsx, PredictionPage.jsx, OverallPage.jsx, OverallPage.css, HistoryPage.jsx
- Tests — backend/verify-interview.mjs, frontend/src/tests/assessments.test.jsx, frontend/src/tests/workflows.test.jsx, frontend/src/tests/setup.js, frontend/src/tests/apiClient.test.js
- Documentation — docs/student-portal-verification.md
- Local TPO alias support — frontend/src/services/authService.js and frontend/src/tests/tpoAliases.test.js
