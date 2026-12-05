"""Teaching plan extraction (Person B owns this file).

Day-1 stub: returns the mock rows. Replace the inside, keep the signature.
"""
import json
from pathlib import Path

from shared.schema import Assessment

MOCK_FILE = Path(__file__).resolve().parents[2] / "shared" / "mock_assessments.json"


def extract_assessments(pdf_bytes: bytes) -> list[Assessment]:
    rows = json.loads(MOCK_FILE.read_text(encoding="utf-8"))
    return [Assessment.model_validate(r) for r in rows]
