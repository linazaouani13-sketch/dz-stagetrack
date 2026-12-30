from collections.abc import Generator
from datetime import date, datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import create_access_token, hash_password
from app.main import app
from app.models.application import Application
from app.models.company_profile import CompanyProfile
from app.models.cv_entry import CvEntry
from app.models.enums import (
    ApplicationStatus,
    CvEntryType,
    OfferStatus,
    OfferType,
    Role,
)
from app.models.github_cache import GithubCache
from app.models.offer import Offer
from app.models.skill import Skill
from app.models.specialty import Specialty
from app.models.student_profile import StudentProfile
from app.models.university import University
from app.models.user import User


@pytest.fixture()
def db_and_client() -> Generator[tuple[sessionmaker[Session], TestClient], None, None]:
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
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


def _create_user(db: Session, email: str, role: Role) -> User:
    user = User(
        email=email,
        password_hash=hash_password("StrongPass123!"),
        role=role,
    )
    db.add(user)
    db.flush()
    return user


def _auth_header(user: User) -> dict[str, str]:
    token = create_access_token(user_id=user.id, role=user.role)
    return {"Authorization": f"Bearer {token}"}


def test_company_stats_counts_series_and_isolation(
    db_and_client: tuple[sessionmaker[Session], TestClient],
) -> None:
    TestingSession, client = db_and_client

    with TestingSession() as db:
        univ = University(name="ESI Alger", city="Alger")
        spec = Specialty(name="Génie Logiciel", field="Informatique")
        db.add_all([univ, spec])
        db.flush()

        c1_user = _create_user(db, "c1@dz.dz", Role.COMPANY)
        c2_user = _create_user(db, "c2@dz.dz", Role.COMPANY)
        s1_user = _create_user(db, "s1@dz.dz", Role.STUDENT)
        s2_user = _create_user(db, "s2@dz.dz", Role.STUDENT)

        c1 = CompanyProfile(user_id=c1_user.id, name="TechDZ", city="Alger")
        c2 = CompanyProfile(user_id=c2_user.id, name="OtherCo", city="Oran")
        s1 = StudentProfile(
            user_id=s1_user.id,
            first_name="Amina",
            last_name="Bensaid",
            university_id=univ.id,
            specialty_id=spec.id,
        )
        s2 = StudentProfile(
            user_id=s2_user.id,
            first_name="Yacine",
            last_name="Kaci",
            university_id=univ.id,
            specialty_id=spec.id,
        )
        db.add_all([c1, c2, s1, s2])
        db.flush()

        o1 = Offer(
            company_id=c1.id,
            title="Stage Backend",
            description="Description backend suffisante",
            duration_months=6,
            type=OfferType.STAGE,
            status=OfferStatus.OPEN,
        )
        o2 = Offer(
            company_id=c1.id,
            title="PFE Data",
            description="Description data suffisante",
            duration_months=6,
            type=OfferType.PFE,
            status=OfferStatus.CLOSED,
        )
        o_other = Offer(
            company_id=c2.id,
            title="Stage Autre",
            description="Autre entreprise offre",
            duration_months=3,
            type=OfferType.STAGE,
            status=OfferStatus.OPEN,
        )
        db.add_all([o1, o2, o_other])
        db.flush()

        now = datetime.now(timezone.utc)
        yesterday = now - timedelta(days=1)

        a1 = Application(
            offer_id=o1.id,
            student_id=s1.id,
            status=ApplicationStatus.RECUE,
            applied_at=now,
            updated_at=now,
        )
        a2 = Application(
            offer_id=o1.id,
            student_id=s2.id,
            status=ApplicationStatus.ENTRETIEN,
            applied_at=yesterday,
            updated_at=yesterday,
        )
        a3 = Application(
            offer_id=o2.id,
            student_id=s1.id,
            status=ApplicationStatus.ACCEPTEE,
            applied_at=now - timedelta(days=10),
            updated_at=now - timedelta(days=10),
        )
        a_other = Application(
            offer_id=o_other.id,
            student_id=s1.id,
            status=ApplicationStatus.RECUE,
            applied_at=now,
            updated_at=now,
        )
        db.add_all([a1, a2, a3, a_other])
        db.commit()
        c1_headers = _auth_header(c1_user)

    res = client.get("/companies/me/stats", headers=c1_headers)
    assert res.status_code == 200
    body = res.json()

    assert body["open_offers"] == 1
    assert body["closed_offers"] == 1
    assert body["total_applications"] == 3
    assert body["by_status"] == {
        "RECUE": 1,
        "EN_ETUDE": 0,
        "ENTRETIEN": 1,
        "ACCEPTEE": 1,
        "REFUSEE": 0,
    }
    assert len(body["last_7_days"]) == 7
    today_str = datetime.now(timezone.utc).date().isoformat()
    yesterday_str = (datetime.now(timezone.utc).date() - timedelta(days=1)).isoformat()
    day_map = {item["date"]: item["count"] for item in body["last_7_days"]}
    assert day_map[today_str] == 1
    assert day_map[yesterday_str] == 1
    assert sum(day_map.values()) == 2
    assert len(body["recent_applications"]) == 3
    assert body["recent_applications"][0]["student_name"] == "Amina Bensaid"


def test_company_stats_permissions_and_missing_profile(
    db_and_client: tuple[sessionmaker[Session], TestClient],
) -> None:
    TestingSession, client = db_and_client
    with TestingSession() as db:
        c_no_profile = _create_user(db, "noprof@dz.dz", Role.COMPANY)
        student = _create_user(db, "stu@dz.dz", Role.STUDENT)
        db.commit()
        c_headers = _auth_header(c_no_profile)
        s_headers = _auth_header(student)

    assert client.get("/companies/me/stats").status_code == 401
    assert client.get("/companies/me/stats", headers=s_headers).status_code == 403
    assert client.get("/companies/me/stats", headers=c_headers).status_code == 409


def test_application_detail_structure_github_cache_and_ownership(
    db_and_client: tuple[sessionmaker[Session], TestClient],
) -> None:
    TestingSession, client = db_and_client

    with TestingSession() as db:
        univ = University(name="USTHB", city="Alger")
        spec = Specialty(name="IA", field="Informatique")
        py = Skill(name="python")
        react = Skill(name="react")
        docker = Skill(name="docker")
        db.add_all([univ, spec, py, react, docker])
        db.flush()

        c1_user = _create_user(db, "c1@dz.dz", Role.COMPANY)
        c2_user = _create_user(db, "c2@dz.dz", Role.COMPANY)
        s_user = _create_user(db, "student.secret@dz.dz", Role.STUDENT)

        c1 = CompanyProfile(user_id=c1_user.id, name="TechDZ")
        c2 = CompanyProfile(user_id=c2_user.id, name="OtherCo")
        student = StudentProfile(
            user_id=s_user.id,
            first_name="Lina",
            last_name="Mansouri",
            university_id=univ.id,
            specialty_id=spec.id,
            github_username="lina-dev",
            bio="Passionnée par le backend.",
            skills=[py, docker],
        )
        db.add_all([c1, c2, student])
        db.flush()

        cv = CvEntry(
            student_id=student.id,
            type=CvEntryType.PROJECT,
            title="DZ-StageTrack",
            organization="USTHB",
            start_date=date(2025, 9, 1),
            description="Projet de fin d'études",
        )
        cache = GithubCache(
            student_id=student.id,
            username="lina-dev",
            repos=[
                {
                    "name": f"repo-{i}",
                    "description": "Desc",
                    "url": f"https://github.com/lina-dev/repo-{i}",
                    "language": "Python",
                    "stars": i,
                    "updated_at": f"2026-12-0{i + 1}T10:00:00Z",
                }
                for i in range(7)
            ],
            top_languages=[{"language": "Python", "count": 7}],
            fetched_at=datetime.now(timezone.utc),
        )
        offer = Offer(
            company_id=c1.id,
            title="Stage Python",
            description="Description stage python",
            duration_months=4,
            type=OfferType.STAGE,
            status=OfferStatus.OPEN,
            skills=[py, react],
        )
        db.add_all([cv, cache, offer])
        db.flush()

        application = Application(
            offer_id=offer.id,
            student_id=student.id,
            status=ApplicationStatus.EN_ETUDE,
            message="Très motivée !",
        )
        db.add(application)
        db.commit()

        app_id = application.id
        student_id = student.id
        c1_headers = _auth_header(c1_user)
        c2_headers = _auth_header(c2_user)
        s_headers = _auth_header(s_user)

    # Unauthorized / wrong role / wrong company / not found
    assert client.get(f"/applications/{app_id}").status_code == 401
    assert client.get(f"/applications/{app_id}", headers=s_headers).status_code == 403
    assert client.get(f"/applications/{app_id}", headers=c2_headers).status_code == 404
    assert client.get("/applications/999999", headers=c1_headers).status_code == 404

    res = client.get(f"/applications/{app_id}", headers=c1_headers)
    assert res.status_code == 200
    body = res.json()

    assert body["application"]["id"] == app_id
    assert body["application"]["status"] == "EN_ETUDE"
    assert body["application"]["message"] == "Très motivée !"
    assert body["offer"]["title"] == "Stage Python"
    assert body["student"]["first_name"] == "Lina"
    assert body["student"]["university_name"] == "USTHB"
    assert body["student"]["specialty_name"] == "IA"
    assert body["student"]["bio"] == "Passionnée par le backend."
    assert set(body["student"]["skills"]) == {"python", "docker"}
    assert len(body["student"]["cv_entries"]) == 1
    assert body["student"]["cv_entries"][0]["title"] == "DZ-StageTrack"
    assert body["match"] == {
        "score": 50,
        "matched": ["python"],
        "missing": ["react"],
    }
    assert body["student"]["github"] is not None
    assert body["student"]["github"]["username"] == "lina-dev"
    assert len(body["student"]["github"]["repos"]) == 5
    assert "email" not in body["student"]
    assert "user_id" not in body["student"]
    assert "student.secret@dz.dz" not in res.text

    # When github_username changes and no longer matches cache username, github is null
    with TestingSession() as db:
        st = db.get(StudentProfile, student_id)
        assert st is not None
        st.github_username = "new-username"
        db.commit()

    res_changed = client.get(f"/applications/{app_id}", headers=c1_headers)
    assert res_changed.status_code == 200
    assert res_changed.json()["student"]["github"] is None
