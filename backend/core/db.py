"""Storage (Person C). In-memory for now, seeded from shared/mock_assessments.json.

TODO: replace the inside of these functions with Supabase calls; keep the signatures.
"""
import json
from datetime import date
from pathlib import Path
from typing import Optional
from uuid import UUID

from shared.schema import Assessment, AssessmentUpdate, Semester

MOCK_FILE = Path(__file__).resolve().parents[2] / "shared" / "mock_assessments.json"

# Demo semester so dates show up before an academic calendar is uploaded.
DEFAULT_SEMESTER = Semester(week1_start=date(2026, 10, 5), break_weeks=[8])

_assessments: dict[UUID, Assessment] = {}
_semester: Optional[Semester] = None


def reset() -> None:
    """Reload the mock data (used at startup and by tests)."""
    global _semester
    rows = json.loads(MOCK_FILE.read_text(encoding="utf-8"))
    _assessments.clear()
    for row in rows:
        a = Assessment.model_validate(row)
        _assessments[a.id] = a
    _semester = DEFAULT_SEMESTER


def list_assessments() -> list[Assessment]:
    return list(_assessments.values())


def add_assessments(items: list[Assessment]) -> list[Assessment]:
    for a in items:
        _assessments[a.id] = a
    return items


def update_assessment(assessment_id: UUID, changes: AssessmentUpdate) -> Optional[Assessment]:
    current = _assessments.get(assessment_id)
    if current is None:
        return None
    updated = current.model_copy(update=changes.model_dump(exclude_unset=True))
    _assessments[assessment_id] = updated
    return updated


def get_semester() -> Optional[Semester]:
    return _semester


def set_semester(semester: Semester) -> Semester:
    global _semester
    _semester = semester
    return semester


reset()
