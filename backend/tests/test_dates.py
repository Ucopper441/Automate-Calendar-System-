from datetime import date

import pytest

from backend.core.dates import week_to_date
from shared.schema import Semester

SEM = Semester(week1_start=date(2026, 10, 5), break_weeks=[8])


def test_week_one_is_start():
    assert week_to_date(1, SEM) == date(2026, 10, 5)


def test_before_break():
    assert week_to_date(7, SEM) == date(2026, 11, 16)


def test_break_week_is_skipped():
    # teaching week 8 lands in calendar week 9
    assert week_to_date(8, SEM) == date(2026, 11, 30)


def test_no_breaks():
    assert week_to_date(8, Semester(week1_start=date(2026, 10, 5))) == date(2026, 11, 23)


def test_invalid_week():
    with pytest.raises(ValueError):
        week_to_date(0, SEM)
