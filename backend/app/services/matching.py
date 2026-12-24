from collections.abc import Iterable
from dataclasses import dataclass

from app.services.skill_utils import normalize_skill_names


@dataclass(frozen=True)
class MatchResult:
    score: int | None
    matched: list[str]
    missing: list[str]


def compute_match(
    student_skills: Iterable[str],
    offer_skills: Iterable[str],
) -> MatchResult:
    """Compute skill match percentage (round half up) between student and offer."""
    required = set(normalize_skill_names(offer_skills))
    if not required:
        return MatchResult(score=None, matched=[], missing=[])

    possessed = set(normalize_skill_names(student_skills))
    matched = sorted(required & possessed)
    missing = sorted(required - possessed)
    total = len(required)
    score = (200 * len(matched) + total) // (2 * total)
    return MatchResult(score=score, matched=matched, missing=missing)
