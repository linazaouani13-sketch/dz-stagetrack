import pytest

from app.models.enums import ApplicationStatus
from app.services.application_rules import (
    ALLOWED_TRANSITIONS,
    IllegalTransitionError,
    assert_can_transition,
    can_transition,
    is_final,
)

LEGAL_PAIRS: set[tuple[ApplicationStatus, ApplicationStatus]] = {
    (ApplicationStatus.RECUE, ApplicationStatus.EN_ETUDE),
    (ApplicationStatus.EN_ETUDE, ApplicationStatus.ENTRETIEN),
    (ApplicationStatus.ENTRETIEN, ApplicationStatus.ACCEPTEE),
    (ApplicationStatus.ENTRETIEN, ApplicationStatus.REFUSEE),
}

ALL_STATUSES = list(ApplicationStatus)
ALL_PAIRS = [(src, dst) for src in ALL_STATUSES for dst in ALL_STATUSES]
ILLEGAL_PAIRS = [pair for pair in ALL_PAIRS if pair not in LEGAL_PAIRS]


def test_allowed_transitions_matches_state_diagram() -> None:
    assert ALLOWED_TRANSITIONS == {
        ApplicationStatus.RECUE: frozenset({ApplicationStatus.EN_ETUDE}),
        ApplicationStatus.EN_ETUDE: frozenset({ApplicationStatus.ENTRETIEN}),
        ApplicationStatus.ENTRETIEN: frozenset(
            {ApplicationStatus.ACCEPTEE, ApplicationStatus.REFUSEE}
        ),
        ApplicationStatus.ACCEPTEE: frozenset(),
        ApplicationStatus.REFUSEE: frozenset(),
    }


@pytest.mark.parametrize(("current", "new"), sorted(LEGAL_PAIRS, key=str))
def test_can_transition_legal_pairs(
    current: ApplicationStatus, new: ApplicationStatus
) -> None:
    assert can_transition(current, new) is True
    assert_can_transition(current, new)


@pytest.mark.parametrize(("current", "new"), ILLEGAL_PAIRS)
def test_can_transition_all_illegal_pairs(
    current: ApplicationStatus, new: ApplicationStatus
) -> None:
    assert can_transition(current, new) is False
    with pytest.raises(IllegalTransitionError) as exc_info:
        assert_can_transition(current, new)
    message = str(exc_info.value)
    assert current.value in message
    assert new.value in message


@pytest.mark.parametrize(
    ("status", "expected"),
    [
        (ApplicationStatus.RECUE, False),
        (ApplicationStatus.EN_ETUDE, False),
        (ApplicationStatus.ENTRETIEN, False),
        (ApplicationStatus.ACCEPTEE, True),
        (ApplicationStatus.REFUSEE, True),
    ],
)
def test_is_final(status: ApplicationStatus, expected: bool) -> None:
    assert is_final(status) is expected
