from collections.abc import Generator
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.main import app
from app.models.company_profile import CompanyProfile
from app.models.enums import OfferStatus, OfferType
from app.models.offer import Offer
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


def _seed_universities(session_factory: sessionmaker[Session]) -> tuple[int, int]:
    db = session_factory()
    try:
        u1 = University(name="USTHB", city="Alger")
        u2 = University(name="ESI", city="Alger")
        db.add_all([u1, u2])
        db.commit()
        db.refresh(u1)
        db.refresh(u2)
        return u1.id, u2.id
    finally:
        db.close()


def _register_and_login(
    client: TestClient,
    email: str,
    role: str = "COMPANY",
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


def _create_company_profile(
    client: TestClient,
    headers: dict[str, str],
    name: str = "Tech DZ",
    city: str = "Alger",
) -> dict:
    response = client.put(
        "/companies/me/profile",
        headers=headers,
        json={
            "name": name,
            "description": "Algerian software company",
            "website": "https://tech.dz",
            "city": city,
        },
    )
    assert response.status_code == 200
    return response.json()


def test_company_create_update_and_close_offer(test_env) -> None:
    client, session_factory = test_env
    u1_id, u2_id = _seed_universities(session_factory)
    headers = _register_and_login(client, "hr@tech.dz", "COMPANY")

    assert client.get("/companies/me/profile", headers=headers).status_code == 404
    _create_company_profile(client, headers)

    future_deadline = (date.today() + timedelta(days=30)).isoformat()
    created = client.post(
        "/offers",
        headers=headers,
        json={
            "title": "Backend Intern",
            "description": "Build REST APIs with FastAPI and PostgreSQL.",
            "location": "Alger",
            "duration_months": 3,
            "type": "STAGE",
            "deadline": future_deadline,
            "skills": ["Python", "  FastAPI ", "python"],
            "university_ids": [u1_id],
        },
    )
    assert created.status_code == 201
    offer = created.json()
    offer_id = offer["id"]
    assert offer["status"] == "OPEN"
    assert offer["skills"] == ["python", "fastapi"]
    assert offer["restricted_universities"] == [{"id": u1_id, "name": "USTHB"}]
    assert offer["company"] == {"name": "Tech DZ", "city": "Alger"}

    updated = client.put(
        f"/offers/{offer_id}",
        headers=headers,
        json={
            "title": "Senior Backend PFE",
            "description": "Build distributed REST APIs with FastAPI.",
            "location": "Oran",
            "duration_months": 6,
            "type": "PFE",
            "deadline": future_deadline,
            "skills": ["PostgreSQL"],
            "university_ids": [u2_id],
        },
    )
    assert updated.status_code == 200
    assert updated.json()["title"] == "Senior Backend PFE"
    assert updated.json()["skills"] == ["postgresql"]
    assert updated.json()["restricted_universities"] == [{"id": u2_id, "name": "ESI"}]

    closed = client.patch(
        f"/offers/{offer_id}/status",
        headers=headers,
        json={"status": "CLOSED"},
    )
    assert closed.status_code == 200
    assert closed.json()["status"] == "CLOSED"

    # Company still sees CLOSED offer in /companies/me/offers
    my_offers = client.get("/companies/me/offers", headers=headers)
    assert my_offers.status_code == 200
    assert my_offers.json()["total"] == 1
    assert my_offers.json()["items"][0]["status"] == "CLOSED"

    # Public endpoint hides CLOSED offer
    assert client.get(f"/offers/{offer_id}").status_code == 404


def test_offer_auth_and_permissions(test_env) -> None:
    client, _ = test_env

    unauthenticated = client.post("/offers", json={})
    assert unauthenticated.status_code == 401

    student_headers = _register_and_login(client, "student@example.dz", "STUDENT")
    forbidden = client.post(
        "/offers",
        headers=student_headers,
        json={
            "title": "Valid Title",
            "description": "Valid description text here.",
            "duration_months": 2,
            "type": "STAGE",
        },
    )
    assert forbidden.status_code == 403


def test_company_ownership_enforced(test_env) -> None:
    client, _ = test_env
    headers_a = _register_and_login(client, "a@company.dz", "COMPANY")
    headers_b = _register_and_login(client, "b@company.dz", "COMPANY")
    _create_company_profile(client, headers_a, name="Company A")
    _create_company_profile(client, headers_b, name="Company B")

    created = client.post(
        "/offers",
        headers=headers_a,
        json={
            "title": "Company A Offer",
            "description": "A valid offer description for company A.",
            "duration_months": 4,
            "type": "STAGE",
        },
    )
    assert created.status_code == 201
    offer_id = created.json()["id"]

    update_b = client.put(
        f"/offers/{offer_id}",
        headers=headers_b,
        json={
            "title": "Hijacked Offer",
            "description": "Trying to overwrite company A's offer.",
            "duration_months": 4,
            "type": "STAGE",
        },
    )
    assert update_b.status_code == 404

    close_b = client.patch(
        f"/offers/{offer_id}/status",
        headers=headers_b,
        json={"status": "CLOSED"},
    )
    assert close_b.status_code == 404


def test_offer_validation_errors(test_env) -> None:
    client, _ = test_env
    headers = _register_and_login(client, "val@company.dz", "COMPANY")

    no_profile = client.post(
        "/offers",
        headers=headers,
        json={
            "title": "No Profile Offer",
            "description": "Should fail because profile does not exist.",
            "duration_months": 3,
            "type": "STAGE",
        },
    )
    assert no_profile.status_code == 409

    _create_company_profile(client, headers)

    bad_uni = client.post(
        "/offers",
        headers=headers,
        json={
            "title": "Bad University",
            "description": "Invalid university ID should return 422.",
            "duration_months": 3,
            "type": "STAGE",
            "university_ids": [99999],
        },
    )
    assert bad_uni.status_code == 422

    past_deadline = (date.today() - timedelta(days=1)).isoformat()
    bad_deadline = client.post(
        "/offers",
        headers=headers,
        json={
            "title": "Past Deadline",
            "description": "Past deadline should be rejected with 422.",
            "duration_months": 3,
            "type": "STAGE",
            "deadline": past_deadline,
        },
    )
    assert bad_deadline.status_code == 422

    too_many_skills = client.post(
        "/offers",
        headers=headers,
        json={
            "title": "Too Many Skills",
            "description": "More than 15 skills should be rejected.",
            "duration_months": 3,
            "type": "STAGE",
            "skills": [f"skill-{i}" for i in range(16)],
        },
    )
    assert too_many_skills.status_code == 422


def test_public_offers_filters_visibility_and_pagination(test_env) -> None:
    client, session_factory = test_env
    u1_id, _ = _seed_universities(session_factory)
    headers = _register_and_login(client, "pub@company.dz", "COMPANY")
    profile = _create_company_profile(client, headers, name="OpenTech", city="Alger")

    # Insert an expired offer directly into DB to verify public endpoint hides it
    db = session_factory()
    try:
        company = db.get(CompanyProfile, profile["id"])
        assert company is not None
        expired_offer = Offer(
            company_id=company.id,
            title="Expired Offer",
            description="This offer already expired yesterday.",
            location="Alger",
            duration_months=3,
            type=OfferType.STAGE,
            status=OfferStatus.OPEN,
            deadline=date.today() - timedelta(days=1),
        )
        db.add(expired_offer)
        db.commit()
    finally:
        db.close()

    o1 = client.post(
        "/offers",
        headers=headers,
        json={
            "title": "Python Backend Stage",
            "description": "Build APIs using Python and FastAPI.",
            "location": "Alger",
            "duration_months": 3,
            "type": "STAGE",
            "skills": ["python", "fastapi"],
            "university_ids": [u1_id],
        },
    )
    o2 = client.post(
        "/offers",
        headers=headers,
        json={
            "title": "React Frontend PFE",
            "description": "Build modern UIs using React and TypeScript.",
            "location": "Oran",
            "duration_months": 6,
            "type": "PFE",
            "skills": ["react", "typescript"],
            "university_ids": [],
        },
    )
    o3 = client.post(
        "/offers",
        headers=headers,
        json={
            "title": "Closed Offer",
            "description": "This offer will be closed immediately.",
            "location": "Alger",
            "duration_months": 3,
            "type": "STAGE",
        },
    )
    assert o1.status_code == 201
    assert o2.status_code == 201
    assert o3.status_code == 201

    client.patch(
        f"/offers/{o3.json()['id']}/status",
        headers=headers,
        json={"status": "CLOSED"},
    )

    all_public = client.get("/offers")
    assert all_public.status_code == 200
    body = all_public.json()
    assert body["total"] == 2
    assert len(body["items"]) == 2
    assert all("skills" in item for item in body["items"])
    assert all("restricted_universities" in item for item in body["items"])

    by_q = client.get("/offers", params={"q": "python"})
    assert by_q.json()["total"] == 1
    assert by_q.json()["items"][0]["title"] == "Python Backend Stage"

    by_type = client.get("/offers", params={"type": "PFE"})
    assert by_type.json()["total"] == 1
    assert by_type.json()["items"][0]["title"] == "React Frontend PFE"

    by_skill = client.get("/offers", params={"skill": "REACT"})
    assert by_skill.json()["total"] == 1
    assert by_skill.json()["items"][0]["title"] == "React Frontend PFE"

    page = client.get("/offers", params={"limit": 1, "offset": 1})
    assert page.json()["total"] == 2
    assert page.json()["limit"] == 1
    assert page.json()["offset"] == 1
    assert len(page.json()["items"]) == 1
