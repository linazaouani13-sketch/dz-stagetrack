from datetime import datetime, timezone
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.github_cache import GithubCache
from app.models.student_profile import StudentProfile
from app.services.github_client import (
    GithubUnavailable,
    GithubUserNotFound,
    fetch_public_repos,
)
from app.services.github_rules import is_cache_fresh, summarize_repos


class GithubUsernameMissingError(Exception):
    """Raised when the student profile does not have a GitHub username."""


class GithubCacheNotFoundError(Exception):
    """Raised when no cached GitHub data exists for the current username."""


class GithubProfileNotFoundError(Exception):
    """Raised when the GitHub username does not exist on GitHub."""


class GithubServiceUnavailableError(Exception):
    """Raised when GitHub is unavailable and no valid cache exists."""


def _cache_matches_username(cache: GithubCache | None, username: str) -> bool:
    return cache is not None and cache.username.strip().lower() == username.lower()


def _serialize_cache(cache: GithubCache, stale: bool) -> dict[str, Any]:
    return {
        "username": cache.username,
        "profile_url": f"https://github.com/{cache.username}",
        "top_languages": cache.top_languages,
        "repos": cache.repos,
        "fetched_at": cache.fetched_at,
        "stale": stale,
    }


def _get_cache_for_student(db: Session, student_id: int) -> GithubCache | None:
    return db.scalar(select(GithubCache).where(GithubCache.student_id == student_id))


def get_cached_github(
    db: Session,
    student_profile: StudentProfile,
    now: datetime | None = None,
) -> dict[str, Any]:
    username = student_profile.github_username
    if not username:
        raise GithubUsernameMissingError("No GitHub username set on your profile")

    cache = _get_cache_for_student(db, student_profile.id)
    if not _cache_matches_username(cache, username) or cache is None:
        raise GithubCacheNotFoundError("No GitHub data yet")

    settings = get_settings()
    current_time = now or datetime.now(timezone.utc)
    fresh = is_cache_fresh(
        cache.fetched_at, current_time, settings.github_cache_ttl_minutes
    )
    return _serialize_cache(cache, stale=not fresh)


def refresh_github(
    db: Session,
    student_profile: StudentProfile,
    client: httpx.Client,
    now: datetime | None = None,
) -> dict[str, Any]:
    username = student_profile.github_username
    if not username:
        raise GithubUsernameMissingError("No GitHub username set on your profile")

    settings = get_settings()
    current_time = now or datetime.now(timezone.utc)
    cache = _get_cache_for_student(db, student_profile.id)
    valid_cache = _cache_matches_username(cache, username)

    if (
        valid_cache
        and cache is not None
        and is_cache_fresh(
            cache.fetched_at, current_time, settings.github_cache_ttl_minutes
        )
    ):
        return _serialize_cache(cache, stale=False)

    try:
        raw_repos = fetch_public_repos(
            username=username,
            client=client,
            token=settings.github_token,
            timeout_seconds=settings.github_timeout_seconds,
        )
    except GithubUserNotFound as exc:
        raise GithubProfileNotFoundError("GitHub user not found") from exc
    except GithubUnavailable as exc:
        if valid_cache and cache is not None:
            return _serialize_cache(cache, stale=True)
        raise GithubServiceUnavailableError(
            "GitHub is temporarily unavailable, try again later"
        ) from exc

    top_languages, repos = summarize_repos(raw_repos)

    if cache is None:
        cache = GithubCache(
            student_id=student_profile.id,
            username=username,
            repos=repos,
            top_languages=top_languages,
            fetched_at=current_time,
        )
        db.add(cache)
    else:
        cache.username = username
        cache.repos = repos
        cache.top_languages = top_languages
        cache.fetched_at = current_time

    db.commit()
    db.refresh(cache)
    return _serialize_cache(cache, stale=False)
