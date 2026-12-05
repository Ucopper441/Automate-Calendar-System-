"""Calendar (.ics) export (Person B owns this file).

Day-1 stub: returns an empty calendar. Replace with the ics library, keep the signature.
"""
from shared.schema import Assessment


def make_ics(assessments: list[Assessment]) -> bytes:
    return b"BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Assignment Planner//EN\r\nEND:VCALENDAR\r\n"
