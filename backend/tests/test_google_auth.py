from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, func, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import get_settings
from app.core.database import Base, get_db
from app.main import app
from app.models.user import User
from app.routes.auth import get_google_verifier

DUMMY_CREDENTIAL = "x" * 32


@pytest.fixture()
def db_and_client(
    monkeypatch: pytest.MonkeyPatch,
) -> Generator[tuple[sessionmaker[Session], TestClient], None, None]:
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "test-google-client-id")
    get_settings.cache_clear()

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

    def _override_get_db() -> Generator[Session, None, None]:
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_get_db
    try:
        with TestClient(app) as test_client:
            yield TestingSession, test_client
    finally:
        app.dependency_overrides.clear()
        get_settings.cache_clear()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


def _set_fake_verifier(payload: dict | Exception) -> None:
    def _verifier(_credential: str, _client_id: str) -> dict:
        if isinstance(payload, Exception):
            raise payload
        return payload

    app.dependency_overrides[get_google_verifier] = lambda: _verifier


def test_google_signup_and_repeat_login_student(
    db_and_client: tuple[sessionmaker[Session], TestClient],
) -> None:
    TestingSession, client = db_and_client
    _set_fake_verifier(
        {
            "sub": "google-sub-1",
            "email": "Amina@Example.DZ",
            "email_verified": True,
            "given_name": "Amina",
            "family_name": "Bensaid",
        }
    )

    res1 = client.post(
        "/auth/google",
        json={"credential": DUMMY_CREDENTIAL, "role": "STUDENT"},
    )
    assert res1.status_code == 200
    body1 = res1.json()
    assert body1["token_type"] == "bearer"
    assert "access_token" in body1
    assert "password_hash" not in body1
    assert "google_id" not in body1

    me_res = client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {body1['access_token']}"},
    )
    assert me_res.status_code == 200
    me_body = me_res.json()
    assert me_body["email"] == "amina@example.dz"
    assert me_body["role"] == "STUDENT"
    assert "password_hash" not in me_body
    assert "google_id" not in me_body

    # Repeat login without role should reuse the same user (no duplicate).
    res2 = client.post("/auth/google", json={"credential": DUMMY_CREDENTIAL})
    assert res2.status_code == 200

    with TestingSession() as db:
        count = db.scalar(select(func.count(User.id)))
        assert count == 1


def test_google_signup_company_role(
    db_and_client: tuple[sessionmaker[Session], TestClient],
) -> None:
    _TestingSession, client = db_and_client
    _set_fake_verifier(
        {
            "sub": "google-sub-company",
            "email": "hr@techdz.dz",
            "email_verified": True,
        }
    )

    res = client.post(
        "/auth/google",
        json={"credential": DUMMY_CREDENTIAL, "role": "COMPANY"},
    )
    assert res.status_code == 200

    me_res = client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {res.json()['access_token']}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["role"] == "COMPANY"


def test_google_links_existing_password_account(
    db_and_client: tuple[sessionmaker[Session], TestClient],
) -> None:
    TestingSession, client = db_and_client
    reg = client.post(
        "/auth/register",
        json={
            "email": "linked@example.dz",
            "password": "StrongPassword123!",
            "role": "STUDENT",
        },
    )
    assert reg.status_code == 201
    user_id = reg.json()["id"]

    _set_fake_verifier(
        {
            "sub": "google-sub-linked",
            "email": "Linked@Example.DZ",
            "email_verified": True,
        }
    )
    res = client.post("/auth/google", json={"credential": DUMMY_CREDENTIAL})
    assert res.status_code == 200

    with TestingSession() as db:
        user = db.get(User, user_id)
        assert user is not None
        assert user.google_id == "google-sub-linked"
        assert db.scalar(select(func.count(User.id))) == 1


def test_google_unverified_email_returns_401(
    db_and_client: tuple[sessionmaker[Session], TestClient],
) -> None:
    _TestingSession, client = db_and_client
    _set_fake_verifier(
        {
            "sub": "google-sub-unverified",
            "email": "unverified@example.dz",
            "email_verified": False,
        }
    )

    res = client.post(
        "/auth/google",
        json={"credential": DUMMY_CREDENTIAL, "role": "STUDENT"},
    )
    assert res.status_code == 401


def test_google_invalid_token_returns_401(
    db_and_client: tuple[sessionmaker[Session], TestClient],
) -> None:
    _TestingSession, client = db_and_client
    _set_fake_verifier(ValueError("bad signature"))

    res = client.post(
        "/auth/google",
        json={"credential": DUMMY_CREDENTIAL, "role": "STUDENT"},
    )
    assert res.status_code == 401


def test_google_unknown_account_without_role_returns_404(
    db_and_client: tuple[sessionmaker[Session], TestClient],
) -> None:
    _TestingSession, client = db_and_client
    _set_fake_verifier(
        {
            "sub": "google-sub-unknown",
            "email": "new@example.dz",
            "email_verified": True,
        }
    )

    res = client.post("/auth/google", json={"credential": DUMMY_CREDENTIAL})
    assert res.status_code == 404


def test_google_invalid_role_returns_422(
    db_and_client: tuple[sessionmaker[Session], TestClient],
) -> None:
    _TestingSession, client = db_and_client
    res = client.post(
        "/auth/google",
        json={"credential": DUMMY_CREDENTIAL, "role": "ADMIN"},
    )
    assert res.status_code == 422


def test_google_not_configured_returns_503(
    db_and_client: tuple[sessionmaker[Session], TestClient],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _TestingSession, client = db_and_client
    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    get_settings.cache_clear()

    res = client.post(
        "/auth/google",
        json={"credential": DUMMY_CREDENTIAL, "role": "STUDENT"},
    )
    assert res.status_code == 503


def test_password_login_on_google_only_account_returns_401(
    db_and_client: tuple[sessionmaker[Session], TestClient],
) -> None:
    _TestingSession, client = db_and_client
    _set_fake_verifier(
        {
            "sub": "google-only-sub",
            "email": "googleonly@example.dz",
            "email_verified": True,
        }
    )

    google_res = client.post(
        "/auth/google",
        json={"credential": DUMMY_CREDENTIAL, "role": "STUDENT"},
    )
    assert google_res.status_code == 200

    wrong_pw = client.post(
        "/auth/login",
        json={"email": "nonexistent@example.dz", "password": "SomePassword123!"},
    )
    google_pw = client.post(
        "/auth/login",
        json={"email": "googleonly@example.dz", "password": "SomePassword123!"},
    )
    assert google_pw.status_code == 401
    assert google_pw.json() == wrong_pw.json()
