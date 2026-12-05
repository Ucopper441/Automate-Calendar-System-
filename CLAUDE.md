# Semester Assignment Planner (MMU hackathon)

Students upload MMU teaching plans + the academic calendar. AI extracts every quiz, assignment, test and final; the student reviews/fixes them; the app builds a week-by-week semester calendar and sends reminders 7, 3 and 1 day before each deadline.

## Stack
- `frontend/`: Next.js (React) + Tailwind + shadcn/ui, deployed on Vercel. All API calls go through `frontend/lib/api.ts`.
- `backend/`: Python 3.11+ FastAPI, one app, one router per module, deployed on Render or Railway.
- PDF: pdfplumber, Tesseract OCR fallback. AI extraction: Claude/OpenAI with strict JSON schema.
- DB + auth: Supabase (Postgres). Exports: openpyxl (.xlsx), ics. Reminders: python-telegram-bot + APScheduler daily job.

## Ownership (only edit your own folders)
| Path | Owner |
|---|---|
| `shared/schema.py`, `shared/mock_assessments.json` | ALL 3, change only by PR everyone approves |
| `frontend/` | Person A (Umar, branch `frontend-umar`) |
| `backend/extraction/`, `backend/exports/` | Person B |
| `backend/main.py`, `backend/core/`, `backend/reminders/` | Person C (Hafiy, branch `hafiy/core-backend-calendar-exports`) |

When working on a branch, stay inside that person's folders. Anything touching `shared/` or another person's folder needs the team: flag it, don't silently change it.

## Contract (do not change inputs/outputs without a shared/ PR)
Assessment: `id` (uuid), `subject_code`, `title`, `type` (quiz|assignment|test|project|final), `event` (release|due), `week_start`, `week_end`, `date` (exact deadline, ISO; None when only the week is known; never overwritten by the backend), `week_monday` (computed by backend/core/dates.py on every read; for the weekly grid only, never a deadline or reminder), `weightage`, `confirmed`.

Person B's functions, called by Person C:
- `extraction.extract.extract_assessments(pdf_bytes) -> list[Assessment]`
- `extraction.academic_calendar.extract_semester(pdf_bytes) -> {week1_start, break_weeks}`
- `exports.xlsx.make_xlsx(assessments) -> bytes`
- `exports.ics.make_ics(assessments) -> bytes`

API (Person C): `POST /upload`, `GET /assessments`, `PATCH /assessments/{id}`, `POST /calendar`, `GET /export/xlsx`, `GET /export/ics`, `POST /reminders/subscribe`.

Stubs first: every function and endpoint starts as a stub returning mock data, and real code replaces it later without changing the interface.

## Commands
All commands run from the repo root (`shared/` and `backend/` are packages, imported as `shared.schema`, `backend.core...`).
- Setup: `python -m venv .venv; .venv\Scripts\activate; pip install -r backend/requirements.txt`
- Run: `uvicorn backend.main:app --reload`, then open http://127.0.0.1:8000/docs
- Tests: `pytest`
- Storage is in-memory (`backend/core/db.py`, seeded from the mock JSON) until Supabase is wired in.

## Rules
- Secrets live in `.env` (never committed); `.env.example` lists the variable names.
- Pull from `main` daily; small PRs into `main`, merged often.
- Text files in UTF-8 (not PowerShell's default UTF-16).
- Every PR adds an entry under "Unreleased" in `CHANGELOG.md` (what changed, why, and any action needed from A/B/C).
