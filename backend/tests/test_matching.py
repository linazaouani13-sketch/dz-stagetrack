from app.services.matching import MatchResult, compute_match


def test_compute_match_three_of_four_gives_75() -> None:
    result = compute_match(
        ["python", "fastapi", "postgresql"],
        ["python", "fastapi", "postgresql", "docker"],
    )
    assert result == MatchResult(
        score=75,
        matched=["fastapi", "postgresql", "python"],
        missing=["docker"],
    )


def test_compute_match_all_skills_gives_100() -> None:
    result = compute_match(["python", "sql"], ["sql", "python"])
    assert result == MatchResult(
        score=100,
        matched=["python", "sql"],
        missing=[],
    )


def test_compute_match_none_gives_0() -> None:
    result = compute_match(["react"], ["python", "fastapi"])
    assert result == MatchResult(
        score=0,
        matched=[],
        missing=["fastapi", "python"],
    )


def test_compute_match_rounding_half_up() -> None:
    one_of_three = compute_match(["a"], ["a", "b", "c"])
    assert one_of_three.score == 33

    two_of_three = compute_match(["a", "b"], ["a", "b", "c"])
    assert two_of_three.score == 67


def test_compute_match_normalization_and_duplicates() -> None:
    result = compute_match(
        ["  Python ", "python", "FAST  API", "", "   "],
        ["PYTHON", "fast api", "Fast   API", "Docker", ""],
    )
    assert result == MatchResult(
        score=67,
        matched=["fast api", "python"],
        missing=["docker"],
    )


def test_compute_match_extra_student_skills_do_not_raise_score() -> None:
    result = compute_match(
        ["python", "react", "typescript", "docker", "linux"],
        ["python", "sql"],
    )
    assert result == MatchResult(
        score=50,
        matched=["python"],
        missing=["sql"],
    )


def test_compute_match_empty_offer_skills_gives_none() -> None:
    result = compute_match(["python", "sql"], [])
    assert result == MatchResult(score=None, matched=[], missing=[])
