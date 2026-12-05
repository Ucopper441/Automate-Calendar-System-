"""Academic calendar extraction (Person B owns this file).

Day-1 stub: returns a fixed semester. Replace the inside, keep the signature.
"""
from datetime import date

from shared.schema import Semester


def extract_semester(pdf_bytes: bytes) -> Semester:
    return Semester(week1_start=date(2026, 10, 5), break_weeks=[8])
