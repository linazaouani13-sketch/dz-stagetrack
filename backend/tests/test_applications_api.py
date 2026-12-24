from collections.abc import Generator
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.main import app
from app.models.enums import OfferStatus, OfferType
from app.models.offer import Offer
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


def _seed_reference(
    session_factory: sessionmaker[Session],
) -> tuple[int, int, int]:
    db = session_factory()
    try:
        u1 = University(name="USTHB", city="Alger")
        u2 = University(name="ESI", city="Alger")
        spec = Specialty(name="Computer Science", field="IT")
        db.add_all([u1, u2, spec])
        db.commit()
        db.refresh(u1)
        db.refresh(u2)
        db.refresh(spec)
        return u1.id, u2.id, spec.id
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


def _create_company_profile(
    client: TestClient,
    headers: dict[str, str],
    name: str = "Tech DZ",
) -> dict:
    resp = client.put(
        "/companies/me/profile",
        headers=headers,
        json={
            "name": name,
            "description": "Algerian software company",
            "website": "https://tech.dz",
            "city": "Alger",
        },
    )
    assert resp.status_code == 200
    return resp.json()


def _create_student_profile(
    client: TestClient,
    headers: dict[str, str],
    university_id: int,
    specialty_id: int,
    first_name: str = "Amina",
    last_name: str = "Benali",
) -> dict:
    resp = client.put(
        "/students/me/profile",
        headers=headers,
        json={
            "first_name": first_name,
            "last_name": last_name,
            "university_id": university_id,
            "specialty_id": specialty_id,
        },
    )
    assert resp.status_code == 200
    return resp.json()


def _create_offer(
    client: TestClient,
    headers: dict[str, str],
    title: str = "Backend Intern",
    university_ids: list[int] | None = None,
) -> dict:
    resp = client.post(
        "/offers",
        headers=headers,
        json={
            "title": title,
            "description": "Build REST APIs with FastAPI and PostgreSQL.",
            "location": "Alger",
            "duration_months": 4,
            "type": "STAGE",
            "deadline": (date.today() + timedelta(days=30)).isoformat(),
            "skills": ["python", "fastapi"],
            "university_ids": university_ids or [],
        },
    )
    assert resp.status_code == 201
    return resp.json()


def test_student_apply_duplicate_and_profile_required(test_env) -> None:
    client, session_factory = test_env
    u1_id, _, spec_id = _seed_reference(session_factory)

    comp_headers = _register_and_login(client, "hr@tech.dz", "COMPANY")
    _create_company_profile(client, comp_headers)
    offer = _create_offer(client, comp_headers)

    stu_headers = _register_and_login(client, "s1@uni.dz", "STUDENT")

    # Applying without a profile returns 409
    no_profile = client.post(
        f"/offers/{offer['id']}/applications",
        headers=stu_headers,
        json={"message": "Hello!"},
    )
    assert no_profile.status_code == 409
    assert no_profile.json()["detail"] == "Create your profile first"

    _create_student_profile(client, stu_headers, u1_id, spec_id)

    # First application succeeds with RECUE
    created = client.post(
        f"/offers/{offer['id']}/applications",
        headers=stu_headers,
        json={"message": "Very motivated candidate"},
    )
    assert created.status_code == 201
    body = created.json()
    assert body["status"] == "RECUE"
    assert body["message"] == "Very motivated candidate"
    assert body["offer_id"] == offer["id"]

    # Applying twice returns 409
    duplicate = client.post(
        f"/offers/{offer['id']}/applications",
        headers=stu_headers,
    )
    assert duplicate.status_code == 409


def test_university_restriction_and_open_offer(test_env) -> None:
    client, session_factory = test_env
    u1_id, u2_id, spec_id = _seed_reference(session_factory)

    comp_headers = _register_and_login(client, "hr@tech.dz", "COMPANY")
    _create_company_profile(client, comp_headers)
    restricted_offer = _create_offer(
        client, comp_headers, title="USTHB Only", university_ids=[u1_id]
    )
    open_offer = _create_offer(
        client, comp_headers, title="All Unis", university_ids=[]
    )

    stu_esi = _register_and_login(client, "esi@uni.dz", "STUDENT")
    _create_student_profile(client, stu_esi, u2_id, spec_id, first_name="Karim")

    # Restricted offer rejects student from non-listed university with 403
    forbidden = client.post(
        f"/offers/{restricted_offer['id']}/applications",
        headers=stu_esi,
    )
    assert forbidden.status_code == 403

    # Empty university list accepts any student
    allowed = client.post(
        f"/offers/{open_offer['id']}/applications",
        headers=stu_esi,
    )
    assert allowed.status_code == 201
    assert allowed.json()["status"] == "RECUE"


def test_closed_and_expired_offers_return_404(test_env) -> None:
    client, session_factory = test_env
    u1_id, _, spec_id = _seed_reference(session_factory)

    comp_headers = _register_and_login(client, "hr@tech.dz", "COMPANY")
    company = _create_company_profile(client, comp_headers)
    closed_offer = _create_offer(client, comp_headers, title="Closed Offer")

    # Close the offer
    patch = client.patch(
        f"/offers/{closed_offer['id']}/status",
        headers=comp_headers,
        json={"status": "CLOSED"},
    )
    assert patch.status_code == 200

    # Insert an expired offer directly in SQLite
    db = session_factory()
    try:
        expired = Offer(
            company_id=company["id"],
            title="Expired Offer",
            description="Already past deadline.",
            location="Alger",
            duration_months=3,
            type=OfferType.STAGE,
            status=OfferStatus.OPEN,
            deadline=date.today() - timedelta(days=1),
        )
        db.add(expired)
        db.commit()
        db.refresh(expired)
        expired_id = expired.id
    finally:
        db.close()

    stu_headers = _register_and_login(client, "s@uni.dz", "STUDENT")
    _create_student_profile(client, stu_headers, u1_id, spec_id)

    assert (
        client.post(
            f"/offers/{closed_offer['id']}/applications", headers=stu_headers
        ).status_code
        == 404
    )
    assert (
        client.post(
            f"/offers/{expired_id}/applications", headers=stu_headers
        ).status_code
        == 404
    )


def test_auth_and_role_guards(test_env) -> None:
    client, session_factory = test_env
    u1_id, _, spec_id = _seed_reference(session_factory)

    comp_headers = _register_and_login(client, "hr@tech.dz", "COMPANY")
    _create_company_profile(client, comp_headers)
    offer = _create_offer(client, comp_headers)

    stu_headers = _register_and_login(client, "s@uni.dz", "STUDENT")
    _create_student_profile(client, stu_headers, u1_id, spec_id)
    app_resp = client.post(f"/offers/{offer['id']}/applications", headers=stu_headers)
    assert app_resp.status_code == 201
    app_id = app_resp.json()["id"]

    # No token -> 401 on all 4 endpoints
    assert client.post(f"/offers/{offer['id']}/applications").status_code == 401
    assert client.get("/students/me/applications").status_code == 401
    assert client.get(f"/offers/{offer['id']}/applications").status_code == 401
    assert (
        client.patch(
            f"/applications/{app_id}/status", json={"status": "EN_ETUDE"}
        ).status_code
        == 401
    )

    # COMPANY -> 403 on student apply
    assert (
        client.post(
            f"/offers/{offer['id']}/applications", headers=comp_headers
        ).status_code
        == 403
    )

    # STUDENT -> 403 on company routes
    assert (
        client.get(
            f"/offers/{offer['id']}/applications", headers=stu_headers
        ).status_code
        == 403
    )
    assert (
        client.patch(
            f"/applications/{app_id}/status",
            headers=stu_headers,
            json={"status": "EN_ETUDE"},
        ).status_code
        == 403
    )


def test_status_transitions_and_ownership(test_env) -> None:
    client, session_factory = test_env
    u1_id, _, spec_id = _seed_reference(session_factory)

    comp_a = _register_and_login(client, "a@comp.dz", "COMPANY")
    _create_company_profile(client, comp_a, name="Company A")
    offer_a = _create_offer(client, comp_a)

    comp_b = _register_and_login(client, "b@comp.dz", "COMPANY")
    _create_company_profile(client, comp_b, name="Company B")

    stu_headers = _register_and_login(client, "s@uni.dz", "STUDENT")
    _create_student_profile(client, stu_headers, u1_id, spec_id)
    app_id = client.post(
        f"/offers/{offer_a['id']}/applications", headers=stu_headers
    ).json()["id"]

    # Illegal skip: RECUE -> ACCEPTEE returns 409
    bad = client.patch(
        f"/applications/{app_id}/status",
        headers=comp_a,
        json={"status": "ACCEPTEE"},
    )
    assert bad.status_code == 409
    assert "RECUE" in bad.json()["detail"]
    assert "ACCEPTEE" in bad.json()["detail"]

    # Company B cannot list or change Company A's applications -> 404
    assert (
        client.get(f"/offers/{offer_a['id']}/applications", headers=comp_b).status_code
        == 404
    )
    assert (
        client.patch(
            f"/applications/{app_id}/status",
            headers=comp_b,
            json={"status": "EN_ETUDE"},
        ).status_code
        == 404
    )

    # Walk through RECUE -> EN_ETUDE -> ENTRETIEN -> ACCEPTEE
    for next_status in ("EN_ETUDE", "ENTRETIEN", "ACCEPTEE"):
        step = client.patch(
            f"/applications/{app_id}/status",
            headers=comp_a,
            json={"status": next_status},
        )
        assert step.status_code == 200
        assert step.json()["status"] == next_status

    # Changing a final application returns 409
    after_final = client.patch(
        f"/applications/{app_id}/status",
        headers=comp_a,
        json={"status": "REFUSEE"},
    )
    assert after_final.status_code == 409
    assert "ACCEPTEE" in after_final.json()["detail"]


def test_lists_isolation_status_filter_and_pagination(test_env) -> None:
    client, session_factory = test_env
    u1_id, u2_id, spec_id = _seed_reference(session_factory)

    comp = _register_and_login(client, "hr@tech.dz", "COMPANY")
    _create_company_profile(client, comp, name="Alpha Tech")
    offer1 = _create_offer(client, comp, title="Offer 1")
    offer2 = _create_offer(client, comp, title="Offer 2")

    s1 = _register_and_login(client, "s1@uni.dz", "STUDENT")
    _create_student_profile(client, s1, u1_id, spec_id, first_name="Amina")
    client.put("/students/me/skills", headers=s1, json={"skills": ["Python", "SQL"]})

    s2 = _register_and_login(client, "s2@uni.dz", "STUDENT")
    _create_student_profile(client, s2, u2_id, spec_id, first_name="Yacine")

    a1 = client.post(
        f"/offers/{offer1['id']}/applications",
        headers=s1,
        json={"message": "From Amina"},
    ).json()["id"]
    client.post(f"/offers/{offer2['id']}/applications", headers=s1)
    client.post(
        f"/offers/{offer1['id']}/applications",
        headers=s2,
        json={"message": "From Yacine"},
    )

    # Move Amina's application on offer1 to EN_ETUDE
    client.patch(
        f"/applications/{a1}/status",
        headers=comp,
        json={"status": "EN_ETUDE"},
    )

    # Student 1 only sees their own 2 applications
    s1_list = client.get("/students/me/applications", headers=s1)
    assert s1_list.status_code == 200
    s1_body = s1_list.json()
    assert s1_body["total"] == 2
    assert len(s1_body["items"]) == 2
    assert s1_body["items"][0]["offer"]["company_name"] == "Alpha Tech"

    # Pagination on student list
    s1_page = client.get(
        "/students/me/applications", headers=s1, params={"limit": 1, "offset": 1}
    )
    assert s1_page.json()["total"] == 2
    assert s1_page.json()["limit"] == 1
    assert s1_page.json()["offset"] == 1
    assert len(s1_page.json()["items"]) == 1

    # Company list for offer1 includes student details & skills
    comp_list = client.get(f"/offers/{offer1['id']}/applications", headers=comp)
    assert comp_list.status_code == 200
    assert comp_list.json()["total"] == 2

    # Status filter on company list
    filtered = client.get(
        f"/offers/{offer1['id']}/applications",
        headers=comp,
        params={"status": "EN_ETUDE"},
    )
    assert filtered.status_code == 200
    f_body = filtered.json()
    assert f_body["total"] == 1
    item = f_body["items"][0]
    assert item["status"] == "EN_ETUDE"
    assert item["message"] == "From Amina"
    assert item["student"]["first_name"] == "Amina"
    assert item["student"]["university_name"] == "USTHB"
    assert item["student"]["specialty_name"] == "Computer Science"
    assert set(item["student"]["skills"]) == {"python", "sql"}

    # Pagination on company list
    c_page = client.get(
        f"/offers/{offer1['id']}/applications",
        headers=comp,
        params={"limit": 1, "offset": 0},
    )
    assert c_page.json()["total"] == 2
    assert len(c_page.json()["items"]) == 1
