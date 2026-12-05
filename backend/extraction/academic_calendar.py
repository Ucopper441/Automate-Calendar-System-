"""Extract the MMU full-length teaching track for one selected trimester."""
import os
import re
from datetime import date, datetime

from fastapi import HTTPException

from backend.extraction.pdf_reader import open_pdf, page_text
from shared.schema import Semester

TERM = re.compile(r"^TRIMESTER[^\n]*?\b(20\d\d)\s*\(\s*Term\s+(\d+)\s*\)", re.I | re.M)
WEEK = re.compile(
    r"^\s*(\d{1,2})\s+([A-Za-z]+)\s*[-–]\s*\d{1,2}\s+[A-Za-z]+\s+Week\s+(\d+)\b",
    re.I | re.M,
)


def extract_semester(pdf_bytes: bytes) -> Semester:
    with open_pdf(pdf_bytes) as pdf:
        text = "\n".join(page_text(page) for page in pdf.pages)
    terms = list(TERM.finditer(text))
    selected = os.getenv("MMU_TERM", "2630").strip()
    for index, term in enumerate(terms):
        if len(terms) > 1 and term[2] != selected:
            continue
        end = terms[index + 1].start() if index + 1 < len(terms) else len(text)
        weeks = WEEK.findall(text[term.end():end])
        if not weeks or weeks[0][2] != "1":
            break
        year = int(term[1])
        calendar_weeks = []
        previous = None
        for teaching_week, (day, month_name, number) in enumerate(weeks, 1):
            try:
                month = datetime.strptime(month_name[:3].title(), "%b").month
                if previous and month < previous.month:
                    year += 1
                monday = date(year, month, int(day))
            except ValueError as exc:
                raise HTTPException(422, "Invalid date in academic calendar.") from exc
            if int(number) != teaching_week or monday.weekday() != 0 or (previous and monday <= previous):
                raise HTTPException(422, "Inconsistent teaching weeks in academic calendar.")
            if previous is None:
                start = monday
            calendar_weeks.append((monday - start).days // 7 + 1)
            previous = monday
        breaks = sorted(set(range(1, calendar_weeks[-1])) - set(calendar_weeks))
        return Semester(week1_start=start, break_weeks=breaks)
    raise HTTPException(422, "Could not find teaching Week 1 for the selected MMU term.")
