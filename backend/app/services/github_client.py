from typing import Any

import httpx

GITHUB_API_BASE_URL = "https://api.github.com"
GITHUB_CONNECT_TIMEOUT_SECONDS = 3.0


class GithubUserNotFound(Exception):
    """Raised when GitHub returns 404 for the requested username."""


class GithubUnavailable(Exception):
    """Raised when GitHub cannot be reached, rate-limits, or returns invalid data."""


def fetch_public_repos(
    username: str,
    client: httpx.Client,
    token: str | None = None,
    timeout_seconds: float = 5.0,
) -> list[dict[str, Any]]:
    """Fetch public owner repositories for a GitHub user."""
    url = f"{GITHUB_API_BASE_URL}/users/{username}/repos"
    params = {"per_page": 100, "type": "owner", "sort": "updated"}
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "DZ-StageTrack",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"

    timeout = httpx.Timeout(timeout_seconds, connect=GITHUB_CONNECT_TIMEOUT_SECONDS)

    try:
        response = client.get(url, params=params, headers=headers, timeout=timeout)
    except (httpx.TimeoutException, httpx.RequestError) as exc:
        raise GithubUnavailable("GitHub request failed") from exc

    if response.status_code == 404:
        raise GithubUserNotFound(f"GitHub user '{username}' not found")

    if response.status_code in (403, 429) or response.status_code >= 500:
        raise GithubUnavailable(f"GitHub API returned status {response.status_code}")

    if response.status_code != 200:
        raise GithubUnavailable(f"Unexpected GitHub API status {response.status_code}")

    try:
        body = response.json()
    except ValueError as exc:
        raise GithubUnavailable("Invalid JSON received from GitHub") from exc

    if not isinstance(body, list):
        raise GithubUnavailable("Unexpected response body from GitHub")

    return body
