from collections.abc import Generator
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.main import app
from app.models.specialty import Specialty
from app.models.university import University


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
        uni = University(name="USTHB", city="Alger")
        spec = Specialty(name="Computer Science", field="IT")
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
    role: str,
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


def _create_company_and_offer(
    client: TestClient,
    comp_headers: dict[str, str],
    skills: list[str],
    title: str = "Backend Intern",
) -> dict:
    prof = client.put(
        "/companies/me/profile",
        headers=comp_headers,
        json={
            "name": "Tech DZ",
            "description": "Algerian software company",
            "website": "https://tech.dz",
            "city": "Alger",
        },
    )
    assert prof.status_code == 200
    offer = client.post(
        "/offers",
        headers=comp_headers,
        json={
            "title": title,
            "description": "Build REST APIs with FastAPI and PostgreSQL.",
            "location": "Alger",
            "duration_months": 4,
            "type": "STAGE",
            "deadline": (date.today() + timedelta(days=30)).isoformat(),
            "skills": skills,
        },
    )
    assert offer.status_code == 201
    return offer.json()


def test_public_offers_match_visibility_and_skill_updates(test_env) -> None:
    client, session_factory = test_env
    uni_id, spec_id = _seed_reference(session_factory)

    comp_headers = _register_and_login(client, "hr@tech.dz", "COMPANY")
    offer = _create_company_and_offer(
        client, comp_headers, skills=["Python", "FastAPI", "PostgreSQL"]
    )
    offer_id = offer["id"]

    # Anonymous request -> match is null
    anon_list = client.get("/offers")
    assert anon_list.status_code == 200
    assert anon_list.json()["items"][0]["match"] is None
    assert client.get(f"/offers/{offer_id}").json()["match"] is None

    # Invalid token -> 401
    bad_token = client.get("/offers", headers={"Authorization": "Bearer invalid.jwt"})
    assert bad_token.status_code == 401

    # COMPANY token -> match is null
    comp_list = client.get("/offers", headers=comp_headers)
    assert comp_list.status_code == 200
    assert comp_list.json()["items"][0]["match"] is None
    assert (
        client.get(f"/offers/{offer_id}", headers=comp_headers).json()["match"] is None
    )

    # STUDENT without profile -> match is null
    stu_headers = _register_and_login(client, "student@uni.dz", "STUDENT")
    no_prof_list = client.get("/offers", headers=stu_headers)
    assert no_prof_list.status_code == 200
    assert no_prof_list.json()["items"][0]["match"] is None

    # Create student profile and set initial skills (1 of 3 -> 33)
    prof = client.put(
        "/students/me/profile",
        headers=stu_headers,
        json={
            "first_name": "Amina",
            "last_name": "Benali",
            "university_id": uni_id,
            "specialty_id": spec_id,
        },
    )
    assert prof.status_code == 200
    skills_resp = client.put(
        "/students/me/skills", headers=stu_headers, json={"skills": ["Python"]}
    )
    assert skills_resp.status_code == 200

    list_resp = client.get("/offers", headers=stu_headers)
    assert list_resp.status_code == 200
    assert list_resp.json()["items"][0]["match"] == {
        "score": 33,
        "matched": ["python"],
        "missing": ["fastapi", "postgresql"],
    }

    detail_resp = client.get(f"/offers/{offer_id}", headers=stu_headers)
    assert detail_resp.status_code == 200
    assert detail_resp.json()["match"] == {
        "score": 33,
        "matched": ["python"],
        "missing": ["fastapi", "postgresql"],
    }

    # Update student skills -> score changes immediately (2 of 3 -> 67)
    client.put(
        "/students/me/skills",
        headers=stu_headers,
        json={"skills": ["Python", "FastAPI"]},
    )
    updated_detail = client.get(f"/offers/{offer_id}", headers=stu_headers)
    assert updated_detail.status_code == 200
    assert updated_detail.json()["match"] == {
        "score": 67,
        "matched": ["fastapi", "python"],
        "missing": ["postgresql"],
    }


def test_company_applications_include_match_score(test_env) -> None:
    client, session_factory = test_env
    uni_id, spec_id = _seed_reference(session_factory)

    comp_headers = _register_and_login(client, "hr@tech.dz", "COMPANY")
    offer = _create_company_and_offer(
        client, comp_headers, skills=["Python", "FastAPI", "Docker"]
    )
    offer_id = offer["id"]

    stu_headers = _register_and_login(client, "s1@uni.dz", "STUDENT")
    client.put(
        "/students/me/profile",
        headers=stu_headers,
        json={
            "first_name": "Karim",
            "last_name": "Ziani",
            "university_id": uni_id,
            "specialty_id": spec_id,
        },
    )
    client.put(
        "/students/me/skills",
        headers=stu_headers,
        json={"skills": ["Python", "Docker"]},
    )
    apply_resp = client.post(f"/offers/{offer_id}/applications", headers=stu_headers)
    assert apply_resp.status_code == 201

    apps_resp = client.get(f"/offers/{offer_id}/applications", headers=comp_headers)
    assert apps_resp.status_code == 200
    item = apps_resp.json()["items"][0]
    assert item["match"] == {
        "score": 67,
        "matched": ["docker", "python"],
        "missing": ["fastapi"],
    }
