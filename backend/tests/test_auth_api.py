from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.main import app


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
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
            yield test_client
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


def test_register_login_me_end_to_end(client: TestClient) -> None:
    register_response = client.post(
        "/auth/register",
        json={
            "email": "Student@Example.DZ",
            "password": "StrongPassword123!",
            "role": "STUDENT",
        },
    )
    assert register_response.status_code == 201
    registered = register_response.json()
    assert registered["email"] == "student@example.dz"
    assert registered["role"] == "STUDENT"
    assert "id" in registered
    assert "created_at" in registered
    assert "password_hash" not in registered

    login_response = client.post(
        "/auth/login",
        json={"email": "student@example.dz", "password": "StrongPassword123!"},
    )
    assert login_response.status_code == 200
    token_data = login_response.json()
    assert token_data["token_type"] == "bearer"
    assert "access_token" in token_data
    assert "password_hash" not in token_data

    me_response = client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {token_data['access_token']}"},
    )
    assert me_response.status_code == 200
    me_data = me_response.json()
    assert me_data["id"] == registered["id"]
    assert me_data["email"] == "student@example.dz"
    assert me_data["role"] == "STUDENT"
    assert "password_hash" not in me_data


def test_register_duplicate_email_returns_409(client: TestClient) -> None:
    payload = {
        "email": "duplicate@example.dz",
        "password": "StrongPassword123!",
        "role": "COMPANY",
    }
    first = client.post("/auth/register", json=payload)
    assert first.status_code == 201

    second = client.post("/auth/register", json=payload)
    assert second.status_code == 409


def test_login_wrong_password_and_unknown_email_share_message(
    client: TestClient,
) -> None:
    client.post(
        "/auth/register",
        json={
            "email": "known@example.dz",
            "password": "StrongPassword123!",
            "role": "STUDENT",
        },
    )

    wrong_password = client.post(
        "/auth/login",
        json={"email": "known@example.dz", "password": "WrongPassword123!"},
    )
    unknown_email = client.post(
        "/auth/login",
        json={"email": "unknown@example.dz", "password": "StrongPassword123!"},
    )

    assert wrong_password.status_code == 401
    assert unknown_email.status_code == 401
    assert wrong_password.json()["detail"] == unknown_email.json()["detail"]


def test_me_without_token_returns_401(client: TestClient) -> None:
    response = client.get("/auth/me")
    assert response.status_code == 401


@pytest.mark.parametrize(
    "payload",
    [
        {"email": "short@example.dz", "password": "short", "role": "STUDENT"},
        {"email": "not-an-email", "password": "StrongPassword123!", "role": "STUDENT"},
        {
            "email": "badrole@example.dz",
            "password": "StrongPassword123!",
            "role": "ADMIN",
        },
        {
            "email": "longbytes@example.dz",
            "password": "é" * 40,
            "role": "STUDENT",
        },
    ],
)
def test_register_invalid_payload_returns_422(
    client: TestClient, payload: dict[str, str]
) -> None:
    response = client.post("/auth/register", json=payload)
    assert response.status_code == 422
