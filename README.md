# AI Campus Placement Intelligence Platform

Students select a company to see their readiness score, contributing factors, gaps and four-week preparation roadmap. Placement officers view cohort results. Administrators manage college records, company requirements and staff accounts.

**Release status:** local release candidate. See [release evidence and outstanding acceptance checks](docs/RELEASE_REPORT.md).

## Start from a clean clone

Open PowerShell in the cloned repository. The target runtimes are Node 20 and Python 3.11. Use a dedicated Supabase project with email confirmation enabled and a reachable test inbox for student registration.

```powershell
npm.cmd ci --prefix backend
npm.cmd ci --prefix frontend
py -3.11 -m venv ml-service/.venv
ml-service/.venv/Scripts/python.exe -m pip install -r ml-service/requirements.txt
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
Copy-Item ml-service/.env.example ml-service/.env
```

Set the Supabase credentials and shared ML key as described in [the runbook](docs/RUNBOOK.md). Apply the migrations in filename order, followed by the three seed files. For an existing installation apply only outstanding migrations. The runbook includes database commands, admin bootstrap, tests and troubleshooting.

Open three terminals at the repository root.

**1. Train and start the ML service**

```powershell
cd ml-service
.venv/Scripts/python.exe -m training.train
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**2. Start Express**

```powershell
cd backend
npm.cmd start
```

**3. Start the frontend**

```powershell
cd frontend
npm.cmd run dev -- --host localhost --port 5173 --strictPort
```

Open [the website](http://localhost:5173). [API health](http://localhost:4000/api/health) reports ML reachability. The browser sends application requests to Express. Supabase issues time-limited links for students to open their own certificates.

## Interpreting a result

The Random Forest learns from a seeded synthetic generator. Its reported performance measures how well it reproduces synthetic labels. A displayed readiness score has no established calibration against real hiring outcomes. The seeded company requirements are illustrative. SHAP explains contributions to the model output. Gemini is optional and writes preparation guidance only.
