from collections.abc import Generator
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.deps import get_http_client
from app.main import app
from app.models.github_cache import GithubCache
from app.models.specialty import Specialty
from app.models.university import University


class FakeGithubState:
    def __init__(self) -> None:
        self.calls = 0
        self.mode: str = "ok"
        self.status_code: int = 200
        self.repos: list[dict[str, Any]] = [
            {
                "name": "dz-stagetrack",
                "description": "Internship tracker",
                "html_url": "https://github.com/amina-dev/dz-stagetrack",
                "language": "Python",
                "stargazers_count": 12,
                "updated_at": "2026-06-01T12:00:00Z",
                "fork": False,
            },
            {
                "name": "portfolio",
                "description": "Personal site",
                "html_url": "https://github.com/amina-dev/portfolio",
                "language": "TypeScript",
                "stargazers_count": 4,
                "updated_at": "2026-05-20T12:00:00Z",
                "fork": False,
            },
        ]

    def handler(self, request: httpx.Request) -> httpx.Response:
        self.calls += 1
        if self.mode == "timeout":
            raise httpx.ReadTimeout("Timed out", request=request)
        if self.mode == "error":
            return httpx.Response(self.status_code, json={"message": "error"})
        return httpx.Response(200, json=self.repos)


@pytest.fixture()
def test_env() -> Generator[
    tuple[TestClient, sessionmaker[Session], FakeGithubState],
    None,
    None,
]:
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    fake_github = FakeGithubState()

    def _override_get_db() -> Generator[Session, None, None]:
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    def _override_http_client() -> Generator[httpx.Client, None, None]:
        transport = httpx.MockTransport(fake_github.handler)
        with httpx.Client(transport=transport) as client:
            yield client

    app.dependency_overrides[get_db] = _override_get_db
    app.dependency_overrides[get_http_client] = _override_http_client
    try:
        with TestClient(app) as client:
            yield client, TestingSession, fake_github
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


def _seed_reference(session_factory: sessionmaker[Session]) -> tuple[int, int]:
    db = session_factory()
    try:
        uni = University(name="USTHB", city="Alger")
        spec = Specialty(name="Génie Logiciel", field="Informatique")
        db.add_all([uni, spec])
        db.commit()
        db.refresh(uni)
        db.refresh(spec)
        return uni.id, spec.id
    finally:
        db.close()


def _register_and_login(
    client: TestClient,
    email: str,
    role: str = "STUDENT",
) -> dict[str, str]:
    password = "StrongPassword123!"
    reg = client.post(
        "/auth/register",
        json={"email": email, "password": password, "role": role},
    )
    assert reg.status_code == 201
    login = client.post("/auth/login", json={"email": email, "password": password})
    assert login.status_code == 200
    token = login.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _upsert_student_profile(
    client: TestClient,
    headers: dict[str, str],
    uni_id: int,
    spec_id: int,
    github_username: str | None = "amina-dev",
) -> None:
    resp = client.put(
        "/students/me/profile",
        headers=headers,
        json={
            "first_name": "Amina",
            "last_name": "Benali",
            "university_id": uni_id,
            "specialty_id": spec_id,
            "github_username": github_username,
        },
    )
    assert resp.status_code == 200


def test_refresh_caches_and_respects_ttl(test_env) -> None:
    client, session_factory, fake = test_env
    uni_id, spec_id = _seed_reference(session_factory)
    headers = _register_and_login(client, "amina@example.dz")
    _upsert_student_profile(client, headers, uni_id, spec_id, "amina-dev")

    first = client.post("/students/me/github/refresh", headers=headers)
    assert first.status_code == 200
    body = first.json()
    assert body["username"] == "amina-dev"
    assert body["profile_url"] == "https://github.com/amina-dev"
    assert body["stale"] is False
    assert len(body["repos"]) == 2
    assert body["top_languages"] == [
        {"language": "Python", "count": 1},
        {"language": "TypeScript", "count": 1},
    ]
    assert fake.calls == 1

    # Second refresh within TTL does not call GitHub
    second = client.post("/students/me/github/refresh", headers=headers)
    assert second.status_code == 200
    assert second.json()["stale"] is False
    assert fake.calls == 1

    # Expire cache manually by moving fetched_at past TTL
    db = session_factory()
    try:
        cache = db.scalar(select(GithubCache))
        assert cache is not None
        cache.fetched_at = datetime.now(timezone.utc) - timedelta(minutes=120)
        db.commit()
    finally:
        db.close()

    third = client.post("/students/me/github/refresh", headers=headers)
    assert third.status_code == 200
    assert third.json()["stale"] is False
    assert fake.calls == 2


def test_timeout_returns_stale_cache_when_available(test_env) -> None:
    client, session_factory, fake = test_env
    uni_id, spec_id = _seed_reference(session_factory)
    headers = _register_and_login(client, "stale@example.dz")
    _upsert_student_profile(client, headers, uni_id, spec_id, "amina-dev")

    assert (
        client.post("/students/me/github/refresh", headers=headers).status_code == 200
    )
    assert fake.calls == 1

    db = session_factory()
    try:
        cache = db.scalar(select(GithubCache))
        assert cache is not None
        cache.fetched_at = datetime.now(timezone.utc) - timedelta(minutes=120)
        db.commit()
    finally:
        db.close()

    fake.mode = "timeout"
    resp = client.post("/students/me/github/refresh", headers=headers)
    assert resp.status_code == 200
    assert resp.json()["stale"] is True
    assert resp.json()["username"] == "amina-dev"
    assert fake.calls == 2


def test_unavailable_and_rate_limit_without_cache_return_503(test_env) -> None:
    client, session_factory, fake = test_env
    uni_id, spec_id = _seed_reference(session_factory)
    headers = _register_and_login(client, "down@example.dz")
    _upsert_student_profile(client, headers, uni_id, spec_id, "amina-dev")

    for mode, status_code in [
        ("timeout", 200),
        ("error", 500),
        ("error", 403),
        ("error", 429),
    ]:
        fake.mode = mode
        fake.status_code = status_code
        resp = client.post("/students/me/github/refresh", headers=headers)
        assert resp.status_code == 503


def test_github_404_returns_404_and_caches_nothing(test_env) -> None:
    client, session_factory, fake = test_env
    uni_id, spec_id = _seed_reference(session_factory)
    headers = _register_and_login(client, "missing@example.dz")
    _upsert_student_profile(client, headers, uni_id, spec_id, "does-not-exist")

    fake.mode = "error"
    fake.status_code = 404
    resp = client.post("/students/me/github/refresh", headers=headers)
    assert resp.status_code == 404

    db = session_factory()
    try:
        assert db.scalar(select(GithubCache)) is None
    finally:
        db.close()


def test_no_username_returns_409(test_env) -> None:
    client, session_factory, fake = test_env
    uni_id, spec_id = _seed_reference(session_factory)
    headers = _register_and_login(client, "nouser@example.dz")
    _upsert_student_profile(client, headers, uni_id, spec_id, github_username=None)

    assert (
        client.post("/students/me/github/refresh", headers=headers).status_code == 409
    )
    assert client.get("/students/me/github", headers=headers).status_code == 409
    assert fake.calls == 0


def test_changing_username_invalidates_old_cache(test_env) -> None:
    client, session_factory, fake = test_env
    uni_id, spec_id = _seed_reference(session_factory)
    headers = _register_and_login(client, "switch@example.dz")
    _upsert_student_profile(client, headers, uni_id, spec_id, "amina-dev")

    assert (
        client.post("/students/me/github/refresh", headers=headers).status_code == 200
    )
    assert fake.calls == 1

    _upsert_student_profile(client, headers, uni_id, spec_id, "other-user")
    assert client.get("/students/me/github", headers=headers).status_code == 404
    assert fake.calls == 1

    refreshed = client.post("/students/me/github/refresh", headers=headers)
    assert refreshed.status_code == 200
    assert refreshed.json()["username"] == "other-user"
    assert fake.calls == 2


def test_get_github_never_calls_github_and_auth_checks(test_env) -> None:
    client, session_factory, fake = test_env
    uni_id, spec_id = _seed_reference(session_factory)

    # Unauthenticated
    assert client.get("/students/me/github").status_code == 401
    assert client.post("/students/me/github/refresh").status_code == 401

    # Wrong role
    company_headers = _register_and_login(client, "hr@company.dz", "COMPANY")
    assert client.get("/students/me/github", headers=company_headers).status_code == 403
    assert (
        client.post("/students/me/github/refresh", headers=company_headers).status_code
        == 403
    )

    # Student GET before refresh -> 404 without calling GitHub
    student_headers = _register_and_login(client, "cache@example.dz", "STUDENT")
    _upsert_student_profile(client, student_headers, uni_id, spec_id, "amina-dev")
    assert client.get("/students/me/github", headers=student_headers).status_code == 404
    assert fake.calls == 0

    # After refresh, GET returns cached data without calling GitHub again
    assert (
        client.post("/students/me/github/refresh", headers=student_headers).status_code
        == 200
    )
    assert fake.calls == 1
    cached = client.get("/students/me/github", headers=student_headers)
    assert cached.status_code == 200
    assert cached.json()["username"] == "amina-dev"
    assert fake.calls == 1
