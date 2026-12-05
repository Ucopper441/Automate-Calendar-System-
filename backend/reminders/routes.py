"""Reminder endpoints (Person C)."""
from fastapi import APIRouter

from shared.schema import ReminderSubscription

router = APIRouter(prefix="/reminders", tags=["reminders"])

# TODO: store in Supabase, linked to the logged-in student.
subscriptions: dict[str, ReminderSubscription] = {}


@router.post("/subscribe", response_model=ReminderSubscription)
def subscribe(sub: ReminderSubscription) -> ReminderSubscription:
    subscriptions[sub.telegram_chat_id] = sub
    return sub
