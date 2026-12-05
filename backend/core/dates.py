"""Teaching week -> real date (Person C)."""
from datetime import date, timedelta
from typing import Optional

from shared.schema import Assessment, Semester


def week_to_date(week: int, semester: Semester) -> date:
    """Monday of teaching week `week`, skipping break weeks.

    break_weeks are calendar weeks counted from week1_start (1-based), so with
    break_weeks=[8], teaching week 8 falls in calendar week 9.
    """
    if week < 1:
        raise ValueError("week must be >= 1")
    breaks = set(semester.break_weeks)
    calendar_week = 0
    teaching_week = 0
    while teaching_week < week:
        calendar_week += 1
        if calendar_week not in breaks:
            teaching_week += 1
    return semester.week1_start + timedelta(weeks=calendar_week - 1)


def apply_dates(assessments: list[Assessment], semester: Optional[Semester]) -> list[Assessment]:
    """Fill in `date` from week_end (or week_start). Leaves rows alone if there is no semester."""
    if semester is None:
        return assessments
    return [
        a.model_copy(update={"date": week_to_date(a.week_end or a.week_start, semester)})
        for a in assessments
    ]
