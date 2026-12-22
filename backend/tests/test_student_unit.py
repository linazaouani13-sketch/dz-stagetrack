import pytest

from app.schemas.student import validate_github_username
from app.services.reference_import_service import clean_reference_rows
from app.services.student_service import InvalidSkillsError, normalize_skills


def test_normalize_skills_case_spaces_and_duplicates() -> None:
    raw = ["  Python ", "machine   learning", "python", "REACT", "Machine Learning"]
    assert normalize_skills(raw) == ["python", "machine learning", "react"]


def test_normalize_skills_rejects_empty_and_too_long() -> None:
    with pytest.raises(InvalidSkillsError):
        normalize_skills(["Python", "   "])

    with pytest.raises(InvalidSkillsError):
        normalize_skills(["a" * 41])

    with pytest.raises(InvalidSkillsError):
        normalize_skills([f"skill-{i}" for i in range(31)])


def test_clean_reference_rows_spaces_duplicates_and_empty() -> None:
    rows = [
        {"name": "  USTHB  ", "city": "  Alger  "},
        {"name": "usthb", "city": "Alger"},
        {"name": "   ", "city": "Oran"},
        {"name": "Université   d'Oran 1", "city": "Oran"},
    ]

    cleaned, rejected = clean_reference_rows(rows, secondary_key="city")

    assert cleaned == [
        {"name": "USTHB", "city": "Alger"},
        {"name": "Université d'Oran 1", "city": "Oran"},
    ]
    assert len(rejected) == 2
    assert rejected[0].reason == "duplicate name"
    assert rejected[1].reason == "empty name"


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("amina-dev", "amina-dev"),
        ("@amina-dev", "amina-dev"),
        ("a", "a"),
        ("user123", "user123"),
        ("   ", None),
        (None, None),
    ],
)
def test_validate_github_username_valid(raw: str | None, expected: str | None) -> None:
    assert validate_github_username(raw) == expected


@pytest.mark.parametrize(
    "raw",
    [
        "-starts-with-hyphen",
        "ends-with-hyphen-",
        "double--hyphen",
        "has space",
        "a" * 40,
        "invalid_underscore",
    ],
)
def test_validate_github_username_invalid(raw: str) -> None:
    with pytest.raises(ValueError):
        validate_github_username(raw)
