from datetime import date
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.core import db
from backend.main import app
from backend.reminders.scheduler import due_reminders
from shared.schema import Assessment

client = TestClient(app)
QUIZ1_ID = "00000000-0000-4000-8000-000000000001"
FIXTURES = Path(__file__).parent / "fixtures"


@pytest.fixture(autouse=True)
def fresh_db():
    db.reset()


def test_health():
    assert client.get("/health").json() == {"status": "ok"}


def test_list_assessments_gets_week_monday_but_no_date():
    rows = client.get("/assessments").json()
    assert len(rows) == 15
    assert all(r["week_monday"] for r in rows)
    assert all(r["date"] is None for r in rows)  # no exact day in the teaching plan


def test_week_only_quiz_shows_in_its_week_without_a_date():
    quiz1 = next(r for r in client.get("/assessments").json() if r["id"] == QUIZ1_ID)
    assert quiz1["week_start"] == 4
    assert quiz1["week_monday"] == "2026-10-26"
    assert quiz1["date"] is None


def test_student_entered_date_is_kept_in_api_and_exports(monkeypatch):
    r = client.patch(f"/assessments/{QUIZ1_ID}", json={"date": "2026-10-29"})
    assert r.json()["date"] == "2026-10-29"
    assert r.json()["week_monday"] == "2026-10-26"

    quiz1 = next(r for r in client.get("/assessments").json() if r["id"] == QUIZ1_ID)
    assert quiz1["date"] == "2026-10-29"

    seen = {}
    monkeypatch.setattr("backend.core.routes.make_xlsx", lambda a: seen.setdefault("xlsx", a) and b"")
    monkeypatch.setattr("backend.core.routes.make_ics", lambda a: seen.setdefault("ics", a) and b"")
    client.get("/export/xlsx")
    client.get("/export/ics")
    for kind in ("xlsx", "ics"):
        q = next(a for a in seen[kind] if str(a.id) == QUIZ1_ID)
        assert q.date == date(2026, 10, 29)


def test_week_only_rows_get_no_reminder():
    rows = [Assessment.model_validate(r) for r in client.get("/assessments").json()]
    # Monday of week 4 is 2026-10-26; 3 days before would fire if week_monday were used
    assert due_reminders(date(2026, 10, 23), rows, [7, 3, 1]) == []


def test_patch_assessment():
    r = client.patch(f"/assessments/{QUIZ1_ID}", json={"confirmed": True, "weightage": 10})
    assert r.status_code == 200
    assert r.json()["confirmed"] is True
    assert r.json()["weightage"] == 10
    assert r.json()["title"] == "Quiz 1"


def test_patch_unknown_id_is_404():
    r = client.patch("/assessments/00000000-0000-4000-8000-999999999999", json={"confirmed": True})
    assert r.status_code == 404


def test_upload_returns_assessments(monkeypatch):
    monkeypatch.setenv("ASSESSMENT_EXTRACTOR", "local")
    files = [("files", ("plan.pdf", (FIXTURES / "synthetic_teaching_plan.pdf").read_bytes(), "application/pdf"))]
    r = client.post("/upload", files=files)
    assert r.status_code == 200
    rows = r.json()
    assert [(a["title"], a["date"]) for a in rows] == [
        ("Quiz 1", None), ("Assignment", None), ("Lab Test", "2027-01-14"), ("Project", None)
    ]
    assert rows[-1]["week_end"] == 8
    assert rows[-1]["event"] == "release"


def test_upload_calendar_sets_semester():
    calendar = (FIXTURES / "synthetic_calendar.pdf").read_bytes()
    r = client.post("/calendar", files={"file": ("cal.pdf", calendar, "application/pdf")})
    assert r.status_code == 200
    assert r.json() == {"week1_start": "2026-10-26", "break_weeks": [2]}


def test_exports():
    xlsx = client.get("/export/xlsx")
    assert xlsx.status_code == 200
    assert "spreadsheetml" in xlsx.headers["content-type"]
    ics = client.get("/export/ics")
    assert ics.status_code == 200
    assert ics.text.startswith("BEGIN:VCALENDAR")


def test_subscribe():
    r = client.post("/reminders/subscribe", json={"telegram_chat_id": "123"})
    assert r.json() == {"telegram_chat_id": "123", "days_before": [7, 3, 1]}


def test_due_reminders():
    a = Assessment(subject_code="X", title="A", type="quiz", event="due",
                   week_start=1, date=date(2026, 10, 10))
    release = a.model_copy(update={"event": "release"})
    hits = due_reminders(date(2026, 10, 7), [a, release], [7, 3, 1])
    assert hits == [(a, 3)]
