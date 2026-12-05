from datetime import date

import pytest
from fastapi.testclient import TestClient

from backend.core import db
from backend.main import app
from backend.reminders.scheduler import due_reminders
from shared.schema import Assessment

client = TestClient(app)
QUIZ1_ID = "00000000-0000-4000-8000-000000000001"


@pytest.fixture(autouse=True)
def fresh_db():
    db.reset()


def test_health():
    assert client.get("/health").json() == {"status": "ok"}


def test_list_assessments_has_mock_rows_with_dates():
    rows = client.get("/assessments").json()
    assert len(rows) == 15
    assert all(r["date"] for r in rows)


def test_patch_assessment():
    r = client.patch(f"/assessments/{QUIZ1_ID}", json={"confirmed": True, "weightage": 10})
    assert r.status_code == 200
    assert r.json()["confirmed"] is True
    assert r.json()["weightage"] == 10
    assert r.json()["title"] == "Quiz 1"


def test_patch_unknown_id_is_404():
    r = client.patch("/assessments/00000000-0000-4000-8000-999999999999", json={"confirmed": True})
    assert r.status_code == 404


def test_upload_returns_assessments():
    files = [("files", ("plan.pdf", b"%PDF-fake", "application/pdf"))]
    r = client.post("/upload", files=files)
    assert r.status_code == 200
    assert len(r.json()) == 15


def test_upload_calendar_sets_semester():
    r = client.post("/calendar", files={"file": ("cal.pdf", b"%PDF-fake", "application/pdf")})
    assert r.status_code == 200
    assert r.json() == {"week1_start": "2026-10-05", "break_weeks": [8]}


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
