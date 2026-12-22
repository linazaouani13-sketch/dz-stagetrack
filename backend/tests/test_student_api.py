from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.main import app
from app.models.specialty import Specialty
from app.models.university import University
from app.services.reference_import_service import (
    import_specialties_from_file,
    import_universities_from_file,
)

DATA_DIR = Path(__file__).resolve().parent.parent / "app" / "data"


@pytest.fixture()
def test_env() -> Generator[tuple[TestClient, sessionmaker[Session]], None, None]:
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
        with TestClient(app) as client:
            yield client, TestingSession
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


def _seed_reference(session_factory: sessionmaker[Session]) -> tuple[int, int]:
    db = session_factory()
    try:
        university = University(name="USTHB", city="Alger")
        specialty = Specialty(name="Génie Logiciel", field="Informatique")
        db.add_all([university, specialty])
        db.commit()
        db.refresh(university)
        db.refresh(specialty)
        return university.id, specialty.id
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


def test_student_profile_upsert_and_read(test_env) -> None:
    client, session_factory = test_env
    uni_id, spec_id = _seed_reference(session_factory)
    headers = _register_and_login(client, "amina@example.dz", "STUDENT")

    missing = client.get("/students/me/profile", headers=headers)
    assert missing.status_code == 404

    created = client.put(
        "/students/me/profile",
        headers=headers,
        json={
            "first_name": "Amina",
            "last_name": "Benali",
            "university_id": uni_id,
            "specialty_id": spec_id,
            "github_username": "@amina-dev",
            "bio": "Software engineering student",
        },
    )
    assert created.status_code == 200
    body = created.json()
    assert body["first_name"] == "Amina"
    assert body["github_username"] == "amina-dev"
    assert body["university"]["name"] == "USTHB"

    updated = client.put(
        "/students/me/profile",
        headers=headers,
        json={
            "first_name": "Amina",
            "last_name": "Kaci",
            "university_id": uni_id,
            "specialty_id": spec_id,
            "github_username": "amina-kaci",
            "bio": "Updated bio",
        },
    )
    assert updated.status_code == 200
    assert updated.json()["id"] == body["id"]
    assert updated.json()["last_name"] == "Kaci"
    assert updated.json()["github_username"] == "amina-kaci"


def test_profile_auth_and_permissions(test_env) -> None:
    client, _ = test_env

    unauthenticated = client.get("/students/me/profile")
    assert unauthenticated.status_code == 401

    company_headers = _register_and_login(client, "hr@company.dz", "COMPANY")
    forbidden = client.get("/students/me/profile", headers=company_headers)
    assert forbidden.status_code == 403


def test_invalid_university_id_returns_422(test_env) -> None:
    client, session_factory = test_env
    _, spec_id = _seed_reference(session_factory)
    headers = _register_and_login(client, "student@example.dz", "STUDENT")

    response = client.put(
        "/students/me/profile",
        headers=headers,
        json={
            "first_name": "Karim",
            "last_name": "Haddad",
            "university_id": 99999,
            "specialty_id": spec_id,
        },
    )
    assert response.status_code == 422


def test_skills_replace_and_normalize(test_env) -> None:
    client, session_factory = test_env
    uni_id, spec_id = _seed_reference(session_factory)
    headers = _register_and_login(client, "skills@example.dz", "STUDENT")

    no_profile = client.put(
        "/students/me/skills",
        headers=headers,
        json={"skills": ["Python"]},
    )
    assert no_profile.status_code == 409

    client.put(
        "/students/me/profile",
        headers=headers,
        json={
            "first_name": "Lina",
            "last_name": "Saadi",
            "university_id": uni_id,
            "specialty_id": spec_id,
        },
    )

    first = client.put(
        "/students/me/skills",
        headers=headers,
        json={"skills": ["Python", "  react  ", "PYTHON"]},
    )
    assert first.status_code == 200
    assert [s["name"] for s in first.json()] == ["python", "react"]

    replaced = client.put(
        "/students/me/skills",
        headers=headers,
        json={"skills": ["FastAPI", "PostgreSQL"]},
    )
    assert replaced.status_code == 200
    assert [s["name"] for s in replaced.json()] == ["fastapi", "postgresql"]

    search = client.get("/skills", params={"q": "fast"})
    assert search.status_code == 200
    assert [s["name"] for s in search.json()] == ["fastapi"]


def test_cv_ownership_and_date_validation(test_env) -> None:
    client, session_factory = test_env
    uni_id, spec_id = _seed_reference(session_factory)

    headers_a = _register_and_login(client, "student_a@example.dz", "STUDENT")
    headers_b = _register_and_login(client, "student_b@example.dz", "STUDENT")

    for headers, name in [(headers_a, "A"), (headers_b, "B")]:
        client.put(
            "/students/me/profile",
            headers=headers,
            json={
                "first_name": f"Student {name}",
                "last_name": "Test",
                "university_id": uni_id,
                "specialty_id": spec_id,
            },
        )

    bad_dates = client.post(
        "/students/me/cv",
        headers=headers_a,
        json={
            "type": "EXPERIENCE",
            "title": "Intern",
            "organization": "Corp",
            "start_date": "2025-06-01",
            "end_date": "2025-05-01",
        },
    )
    assert bad_dates.status_code == 422

    created = client.post(
        "/students/me/cv",
        headers=headers_a,
        json={
            "type": "PROJECT",
            "title": "DZ-StageTrack",
            "organization": "USTHB",
            "start_date": "2025-01-15",
            "end_date": "2025-06-15",
            "description": "FastAPI backend",
        },
    )
    assert created.status_code == 201
    entry_id = created.json()["id"]

    # Student B does not see Student A's CV entry
    list_b = client.get("/students/me/cv", headers=headers_b)
    assert list_b.status_code == 200
    assert list_b.json() == []

    # Student B cannot update or delete Student A's CV entry (404)
    update_b = client.put(
        f"/students/me/cv/{entry_id}",
        headers=headers_b,
        json={
            "type": "PROJECT",
            "title": "Hacked",
            "start_date": "2025-01-15",
        },
    )
    assert update_b.status_code == 404

    delete_b = client.delete(f"/students/me/cv/{entry_id}", headers=headers_b)
    assert delete_b.status_code == 404

    # Student A can still delete their own entry
    delete_a = client.delete(f"/students/me/cv/{entry_id}", headers=headers_a)
    assert delete_a.status_code == 204


def test_import_reference_data_is_idempotent(test_env) -> None:
    client, session_factory = test_env
    db = session_factory()
    try:
        uni_first = import_universities_from_file(db, DATA_DIR / "universities.json")
        spec_first = import_specialties_from_file(db, DATA_DIR / "specialties.csv")
        assert uni_first.inserted == 9
        assert uni_first.skipped == 0
        assert spec_first.inserted == 8
        assert spec_first.skipped == 0

        uni_second = import_universities_from_file(db, DATA_DIR / "universities.json")
        spec_second = import_specialties_from_file(db, DATA_DIR / "specialties.csv")
        assert uni_second.inserted == 0
        assert uni_second.skipped == 9
        assert spec_second.inserted == 0
        assert spec_second.skipped == 8
    finally:
        db.close()

    universities = client.get("/universities")
    specialties = client.get("/specialties")
    assert universities.status_code == 200
    assert specialties.status_code == 200
    assert len(universities.json()) == 9
    assert len(specialties.json()) == 8
