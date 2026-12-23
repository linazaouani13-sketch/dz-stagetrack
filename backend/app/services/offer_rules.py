from collections.abc import Collection
from datetime import date

from app.models.enums import OfferStatus


def is_open_to(
    allowed_university_ids: Collection[int],
    student_university_id: int,
) -> bool:
    """Return True if an offer is open to the given university.

    An empty collection means the offer is open to all universities.
    """
    if not allowed_university_ids:
        return True
    return student_university_id in allowed_university_ids


def is_accepting_applications(
    status: OfferStatus,
    deadline: date | None,
    today: date,
) -> bool:
    """Return True only when status is OPEN and deadline has not passed."""
    if status != OfferStatus.OPEN:
        return False
    if deadline is None:
        return True
    return today <= deadline
