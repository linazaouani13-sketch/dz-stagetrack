from collections import Counter
from collections.abc import Mapping, Sequence
from datetime import datetime, timedelta, timezone
from typing import Any

MAX_TOP_LANGUAGES = 5
MAX_REPOS = 10


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def is_cache_fresh(
    fetched_at: datetime,
    now: datetime,
    ttl_minutes: int,
) -> bool:
    """Return True if the cache age is strictly less than ttl_minutes."""
    age = _ensure_utc(now) - _ensure_utc(fetched_at)
    return age < timedelta(minutes=ttl_minutes)


def summarize_repos(
    raw_repos: Sequence[Mapping[str, Any]],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Summarize non-fork GitHub repositories into top languages and recent repos."""
    non_fork_repos = [
        repo
        for repo in raw_repos
        if isinstance(repo, Mapping) and not bool(repo.get("fork"))
    ]

    language_counts: Counter[str] = Counter()
    for repo in non_fork_repos:
        language = repo.get("language")
        if isinstance(language, str):
            cleaned = language.strip()
            if cleaned:
                language_counts[cleaned] += 1

    sorted_languages = sorted(
        language_counts.items(),
        key=lambda item: (-item[1], item[0].lower()),
    )[:MAX_TOP_LANGUAGES]
    top_languages = [
        {"language": lang, "count": count} for lang, count in sorted_languages
    ]

    sorted_repos = sorted(
        non_fork_repos,
        key=lambda repo: str(repo.get("updated_at") or ""),
        reverse=True,
    )[:MAX_REPOS]

    repos = [
        {
            "name": repo.get("name"),
            "description": repo.get("description"),
            "url": repo.get("html_url"),
            "language": repo.get("language"),
            "stars": int(repo.get("stargazers_count") or 0),
            "updated_at": repo.get("updated_at"),
        }
        for repo in sorted_repos
    ]

    return top_languages, repos
