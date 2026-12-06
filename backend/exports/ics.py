"""Export exact assessment dates as all-day calendar events."""
from ics import Calendar, Event

from shared.schema import Assessment


def make_ics(assessments: list[Assessment]) -> bytes:
    calendar = Calendar()
    for row in assessments:
        if row.date is None:
            continue
        event = Event(name=f"{row.subject_code} — {row.title} ({row.event})",
                      begin=row.date.isoformat(), uid=f"{row.id}@assignment-planner")
        event.make_all_day()
        calendar.events.add(event)
    return (calendar.serialize().rstrip() + "\r\n").encode("utf-8")
