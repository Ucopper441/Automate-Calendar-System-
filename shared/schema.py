"""Shared data contract. ALL 3 own this file: change it only through a PR everyone approves."""
from datetime import date as Date
from typing import Literal, Optional
from uuid import UUID, uuid4

from pydantic import BaseModel, Field

AssessmentType = Literal["quiz", "assignment", "test", "project", "final"]
AssessmentEvent = Literal["release", "due"]


class Assessment(BaseModel):
    id: UUID = Field(default_factory=uuid4)
    subject_code: str  # e.g. "CSE6214"
    title: str  # e.g. "Assignment 1"
    type: AssessmentType
    event: AssessmentEvent
    week_start: int  # teaching week, 1-14 (15+ for exam weeks)
    week_end: Optional[int] = None  # set for ranges like "Week 7-8"
    # Exact deadline. Only set when known (from the PDF or entered by the student);
    # None means "sometime in that week". Reminders fire only for rows with a date.
    date: Optional[Date] = None
    # Monday of the assessment's week, computed by backend/core/dates.py on every read.
    # For placing the row in the weekly grid only: never a deadline, not editable.
    week_monday: Optional[Date] = None
    weightage: Optional[float] = None  # percent; None when the plan doesn't say
    confirmed: bool = False  # True once the student has reviewed the row


class AssessmentUpdate(BaseModel):
    """Body of PATCH /assessments/{id}: send only the fields that change."""
    subject_code: Optional[str] = None
    title: Optional[str] = None
    type: Optional[AssessmentType] = None
    event: Optional[AssessmentEvent] = None
    week_start: Optional[int] = None
    week_end: Optional[int] = None
    date: Optional[Date] = None
    weightage: Optional[float] = None
    confirmed: Optional[bool] = None


class Semester(BaseModel):
    week1_start: Date  # Monday of teaching week 1
    break_weeks: list[int] = []  # calendar weeks (counted from week1_start, 1-based) with no teaching


class ReminderSubscription(BaseModel):
    telegram_chat_id: str
    days_before: list[int] = [7, 3, 1]
