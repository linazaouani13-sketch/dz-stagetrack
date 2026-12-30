from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str
    frontend_url: str = "http://localhost:5173"
    jwt_secret_key: str = "change-me"
    jwt_expire_minutes: int = 60
    github_cache_ttl_minutes: int = 60
    github_timeout_seconds: float = 5.0
    github_token: str | None = None
    google_client_id: str | None = None

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()
