# Changelog

All notable changes to the Semester Assignment Planner. Newest first.
Add an entry under **Unreleased** with every PR, and move it under a dated heading once it's merged into `main`.

Tags: **[shared]** changes the contract (needs everyone's approval) · **[A]** frontend · **[B]** extraction/exports · **[C]** backend/reminders

---

## Unreleased: `week_monday` for week-only assessments

- **[B]** Added local teaching-plan and calendar parsing, OCR for scans, optional Claude interpretation, and Excel/ICS exports. Install the updated backend requirements and Tesseract for scanned uploads. Set `MMU_TERM` to select a term from an annual calendar (default 2630). Set `ASSESSMENT_EXTRACTOR=claude` to send assessment cells to Anthropic. Times and date windows stay in event titles because the shared model stores one date.
Branch: `hafiy/core-backend-calendar-exports` (by Hafiy, Person C)

**Why:** Many teaching plans only say "Quiz 1, Week 4", with no exact day. Before this change the backend filled `date` with that week's Monday. That looked like a real deadline, set off reminders on the wrong day, and overwrote any date the student typed in.

### Changed
- **[shared]** `shared/schema.py`: new field `Assessment.week_monday`, the Monday of the assessment's week. The backend computes it every time data is read. Use it only to place a row in the weekly grid: it is never a deadline, and students can't edit it (it isn't in `AssessmentUpdate`).
- **[shared]** `Assessment.date` now means **exact deadline only**. It stays `None` until a real date is known, either from the PDF or typed in by the student.
- **[C]** `backend/core/dates.py`: `apply_dates()` fills in `week_monday` and no longer touches `date`. For a range like "Week 7-8" it uses the last week.
- **[C]** `CLAUDE.md`: updated the contract description.

### Fixed
- **[C]** A date the student entered with `PATCH /assessments/{id}` was overwritten by the computed Monday on every read. It is now kept in `GET /assessments` and both exports, and reminders use it.

### Behaviour
- Reminders (7, 3 and 1 day before) fire only for assessments that have a `date`. Week-only rows get no reminder.

### Tests
- `backend/tests/test_api.py`: these tests are new or updated; all 17 pass:
  - a week-only quiz shows in Week 4 with no date
  - a student-entered date is kept in the API and both exports
  - no reminder fires for a week-only row

### Action needed
- **[A] Umar:** place grid items by `week_monday` (or the week number). Show `date` only as the exact deadline, and only when it isn't empty.
- **[B]:** `make_xlsx` and `make_ics` will receive rows with `date = None`. Decide how to handle them, for example skip them in `.ics` or make an all-week event from `week_monday`.

---

## 2026-12-05: Day-1 skeleton (PR #1, merged)
Branch: `hafiy/core-backend-calendar-exports` (by Hafiy, Person C)

### Added
- **[shared]** `shared/schema.py`: the `Assessment`, `AssessmentUpdate`, `Semester` and `ReminderSubscription` models.
- **[shared]** `shared/mock_assessments.json`: 15 mock assessments across CSE6214, CSE6224, CMT6224 and LAE1113. Week 9 has 3 deadlines, for the clash warning.
- **[C]** `backend/main.py`: the FastAPI app with CORS for `localhost:3000`; it mounts the core and reminders routers and adds `GET /health`.
- **[C]** `backend/core/routes.py`: all the contract endpoints:
  - `POST /upload`
  - `GET /assessments`
  - `PATCH /assessments/{id}`
  - `POST /calendar`
  - `GET /export/xlsx`
  - `GET /export/ics`
- **[C]** `backend/reminders/routes.py`: `POST /reminders/subscribe`.
- **[C]** `backend/core/db.py`: an in-memory store seeded from the mock JSON. Supabase replaces it later, with the same function signatures.
- **[C]** `backend/core/dates.py`: turns a teaching week into a real date, skipping the mid-semester break.
- **[C]** `backend/reminders/scheduler.py`: `due_reminders()` picks out the deadlines that are N days away.
- **[C]** `backend/reminders/bot.py`: a stub that prints instead of sending to Telegram.
- **[B]** Stubs, owned by B from now on:
  - `extract_assessments` returns the mock rows
  - `extract_semester` returns week 1 = 2026-10-05, break = week 8
  - `make_xlsx` returns an empty file
  - `make_ics` returns an empty calendar
- Repo setup:
  - pytest suite (14 tests)
  - GitHub Actions running the tests on PRs to `main`
  - `.gitignore`, `.env.example`, `pytest.ini`
  - `CLAUDE.md`

### Notes
- Run everything from the repo root: `uvicorn backend.main:app --reload`, then open http://127.0.0.1:8000/docs.
- There is no `frontend/` folder yet. Umar creates it on `frontend-umar`.

---

## 2026-12-05: First commit
- README.md created (by Ucopper441).
