"""Core API endpoints (Person C). Calls Person B's extraction/export functions."""
from uuid import UUID

from fastapi import APIRouter, File, HTTPException, Response, UploadFile

from backend.core import db
from backend.core.dates import apply_dates
from backend.exports.ics import make_ics
from backend.exports.xlsx import make_xlsx
from backend.extraction.academic_calendar import extract_semester
from backend.extraction.extract import extract_assessments
from shared.schema import Assessment, AssessmentUpdate, Semester

router = APIRouter(tags=["core"])


def _dated(items: list[Assessment]) -> list[Assessment]:
    return apply_dates(items, db.get_semester())


@router.post("/upload", response_model=list[Assessment])
async def upload_teaching_plans(files: list[UploadFile] = File(...)) -> list[Assessment]:
    """Upload one or more teaching plan PDFs; returns the extracted assessments."""
    extracted: list[Assessment] = []
    for f in files:
        extracted.extend(extract_assessments(await f.read()))
    db.add_assessments(extracted)
    return _dated(extracted)


@router.get("/assessments", response_model=list[Assessment])
def get_assessments() -> list[Assessment]:
    return _dated(db.list_assessments())


@router.patch("/assessments/{assessment_id}", response_model=Assessment)
def patch_assessment(assessment_id: UUID, changes: AssessmentUpdate) -> Assessment:
    updated = db.update_assessment(assessment_id, changes)
    if updated is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    return _dated([updated])[0]


@router.post("/calendar", response_model=Semester)
async def upload_academic_calendar(file: UploadFile = File(...)) -> Semester:
    """Upload the academic calendar PDF; sets week 1 start and break weeks."""
    return db.set_semester(extract_semester(await file.read()))


@router.get("/export/xlsx")
def export_xlsx() -> Response:
    return Response(
        content=make_xlsx(_dated(db.list_assessments())),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="assessments.xlsx"'},
    )


@router.get("/export/ics")
def export_ics() -> Response:
    return Response(
        content=make_ics(_dated(db.list_assessments())),
        media_type="text/calendar",
        headers={"Content-Disposition": 'attachment; filename="assessments.ics"'},
    )
