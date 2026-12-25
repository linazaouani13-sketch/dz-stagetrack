from datetime import datetime, timedelta, timezone

from app.services.github_rules import is_cache_fresh, summarize_repos


def test_is_cache_fresh_boundaries() -> None:
    now = datetime(2026, 6, 1, 12, 0, 0, tzinfo=timezone.utc)
    ttl = 60

    assert is_cache_fresh(now - timedelta(minutes=59, seconds=59), now, ttl) is True
    assert is_cache_fresh(now - timedelta(minutes=60), now, ttl) is False
    assert is_cache_fresh(now - timedelta(minutes=61), now, ttl) is False


def test_summarize_repos_ignores_forks_and_null_languages() -> None:
    raw = [
        {
            "name": "forked-repo",
            "fork": True,
            "language": "Rust",
            "html_url": "https://github.com/u/forked-repo",
            "stargazers_count": 999,
            "updated_at": "2026-06-01T10:00:00Z",
        },
        {
            "name": "no-lang-repo",
            "fork": False,
            "language": None,
            "html_url": "https://github.com/u/no-lang-repo",
            "stargazers_count": 2,
            "updated_at": "2026-05-01T10:00:00Z",
        },
        {
            "name": "py-repo",
            "fork": False,
            "language": "Python",
            "html_url": "https://github.com/u/py-repo",
            "stargazers_count": 5,
            "updated_at": "2026-05-15T10:00:00Z",
        },
    ]

    top_languages, repos = summarize_repos(raw)

    assert top_languages == [{"language": "Python", "count": 1}]
    assert [r["name"] for r in repos] == ["py-repo", "no-lang-repo"]
    assert repos[0]["url"] == "https://github.com/u/py-repo"
    assert repos[0]["stars"] == 5


def test_summarize_repos_counts_sorts_ties_and_limits_languages() -> None:
    languages = [
        "Python",
        "Python",
        "Python",
        "JavaScript",
        "JavaScript",
        "Go",
        "C",
        "TypeScript",
        "TypeScript",
        "Zig",
    ]
    raw = [
        {
            "name": f"repo-{idx}",
            "fork": False,
            "language": lang,
            "updated_at": f"2026-05-{idx + 1:02d}T00:00:00Z",
        }
        for idx, lang in enumerate(languages)
    ]

    top_languages, _ = summarize_repos(raw)

    assert top_languages == [
        {"language": "Python", "count": 3},
        {"language": "JavaScript", "count": 2},
        {"language": "TypeScript", "count": 2},
        {"language": "C", "count": 1},
        {"language": "Go", "count": 1},
    ]
    assert len(top_languages) == 5


def test_summarize_repos_limits_to_10_most_recent_and_handles_missing_keys() -> None:
    raw = [
        {
            "name": f"repo-{i:02d}",
            "updated_at": f"2026-05-{i:02d}T00:00:00Z",
        }
        for i in range(1, 13)
    ]
    raw.append({})  # completely missing keys should not crash

    top_languages, repos = summarize_repos(raw)

    assert top_languages == []
    assert len(repos) == 10
    assert repos[0]["name"] == "repo-12"
    assert repos[-1]["name"] == "repo-03"
    assert repos[0]["stars"] == 0
    assert repos[0]["url"] is None
