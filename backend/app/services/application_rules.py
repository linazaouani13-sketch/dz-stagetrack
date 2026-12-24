from app.models.enums import ApplicationStatus

ALLOWED_TRANSITIONS: dict[ApplicationStatus, frozenset[ApplicationStatus]] = {
    ApplicationStatus.RECUE: frozenset({ApplicationStatus.EN_ETUDE}),
    ApplicationStatus.EN_ETUDE: frozenset({ApplicationStatus.ENTRETIEN}),
    ApplicationStatus.ENTRETIEN: frozenset(
        {ApplicationStatus.ACCEPTEE, ApplicationStatus.REFUSEE}
    ),
    ApplicationStatus.ACCEPTEE: frozenset(),
    ApplicationStatus.REFUSEE: frozenset(),
}


class IllegalTransitionError(Exception):
    """Raised when an application status transition is not allowed."""


def can_transition(current: ApplicationStatus, new: ApplicationStatus) -> bool:
    """Return True if transitioning from current to new status is allowed."""
    return new in ALLOWED_TRANSITIONS.get(current, frozenset())


def is_final(status: ApplicationStatus) -> bool:
    """Return True if no further transitions are allowed from this status."""
    return len(ALLOWED_TRANSITIONS.get(status, frozenset())) == 0


def assert_can_transition(current: ApplicationStatus, new: ApplicationStatus) -> None:
    """Raise IllegalTransitionError if current -> new is not allowed."""
    if not can_transition(current, new):
        raise IllegalTransitionError(
            f"Illegal status transition from {current.value} to {new.value}"
        )
