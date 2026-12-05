"""Daily reminder job (Person C).

TODO: run due_reminders once a day with APScheduler and send each via bot.send_message.
"""
from datetime import date

from shared.schema import Assessment


def due_reminders(
    today: date, assessments: list[Assessment], days_before: list[int]
) -> list[tuple[Assessment, int]]:
    """Return (assessment, days_left) for every due date exactly N days away."""
    hits = []
    for a in assessments:
        if a.event != "due" or a.date is None:
            continue
        days_left = (a.date - today).days
        if days_left in days_before:
            hits.append((a, days_left))
    return hits
