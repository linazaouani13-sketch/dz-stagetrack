from datetime import datetime

from pydantic import BaseModel


class GithubLanguage(BaseModel):
    language: str
    count: int


class GithubRepo(BaseModel):
    name: str | None = None
    description: str | None = None
    url: str | None = None
    language: str | None = None
    stars: int = 0
    updated_at: str | None = None


class GithubProfileResponse(BaseModel):
    username: str
    profile_url: str
    top_languages: list[GithubLanguage]
    repos: list[GithubRepo]
    fetched_at: datetime
    stale: bool
