from datetime import date, timedelta

from app.models.enums import OfferStatus
from app.services.offer_rules import is_accepting_applications, is_open_to


def test_is_open_to_empty_list_means_open_to_all() -> None:
    assert is_open_to([], student_university_id=1) is True


def test_is_open_to_university_in_list() -> None:
    assert is_open_to([1, 2, 3], student_university_id=2) is True


def test_is_open_to_university_not_in_list() -> None:
    assert is_open_to([1, 2, 3], student_university_id=99) is False


def test_is_accepting_applications_open_before_deadline() -> None:
    today = date(2026, 5, 10)
    assert is_accepting_applications(OfferStatus.OPEN, today + timedelta(days=5), today)


def test_is_accepting_applications_deadline_today() -> None:
    today = date(2026, 5, 10)
    assert is_accepting_applications(OfferStatus.OPEN, today, today) is True


def test_is_accepting_applications_deadline_yesterday() -> None:
    today = date(2026, 5, 10)
    assert (
        is_accepting_applications(OfferStatus.OPEN, today - timedelta(days=1), today)
        is False
    )


def test_is_accepting_applications_closed_status() -> None:
    today = date(2026, 5, 10)
    assert (
        is_accepting_applications(OfferStatus.CLOSED, today + timedelta(days=5), today)
        is False
    )


def test_is_accepting_applications_no_deadline() -> None:
    today = date(2026, 5, 10)
    assert is_accepting_applications(OfferStatus.OPEN, None, today) is True
