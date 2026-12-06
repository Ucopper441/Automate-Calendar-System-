from datetime import date
from io import BytesIO

from fastapi import HTTPException
from ics import Calendar
from openpyxl import load_workbook
import pytest

from backend.extraction.extract import _local_events, extract_assessments
from backend.extraction.academic_calendar import extract_semester
from backend.exports.ics import make_ics
from backend.exports.xlsx import make_xlsx


def test_shared_deadline_and_window_survive_export():
    rows = _local_events("DEMO101", "2630", [
        (7, None, "Project Part I (20%) & Report (20%) Submission: 27 Dec, 11:59 PM"),
        (13, None, "Presentation: 1 Feb – 5 Feb"),
        (4, None, "Test (20%) (14 Jan)"),
    ])
    assert [r.date for r in rows] == [date(2026, 12, 27), date(2026, 12, 27), None, date(2027, 1, 14)]
    assert "11:59 PM" in rows[0].title
    assert "1 Feb – 5 Feb" in rows[2].title
    # Even a computed grid date must not make a window into an exact deadline.
    rows[2].week_monday = date(2027, 1, 18)
    rows[0].title = "=student edit"
    sheet = load_workbook(BytesIO(make_xlsx(rows))).active
    assert sheet["B2"].value == "=student edit" and sheet["B2"].data_type == "s"
    assert sheet["G4"].value is None
    calendar = Calendar(make_ics(rows).decode())
    assert {e.uid for e in calendar.events} == {f"{rows[i].id}@assignment-planner" for i in [0, 1, 3]}
    assert all(e.all_day for e in calendar.events)
    assert any("=student edit" in e.name for e in calendar.events)


@pytest.mark.parametrize("extract", [extract_assessments, extract_semester])
def test_invalid_pdf_has_clear_client_error(extract):
    with pytest.raises(HTTPException) as error:
        extract(b"%PDF-fake")
    assert error.value.status_code == 422
