from collections.abc import Generator

import pytest
from sqlalchemy import create_engine, event, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

from app.core.database import Base
from app.models import (
    Application,
    ApplicationStatus,
    CompanyProfile,
    Offer,
    OfferStatus,
    OfferType,
    Role,
    Skill,
    Specialty,
    StudentProfile,
    University,
    User,
)


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    engine = create_engine("sqlite:///:memory:", future=True)

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    session = TestingSession()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


def test_create_and_read_student_profile(db_session: Session) -> None:
    university = University(name="USTHB", city="Algiers")
    specialty = Specialty(name="Software Engineering", field="Computer Science")
    skill = Skill(name="  FastAPI  ")
    user = User(
        email="student@example.dz",
        password_hash="hashed-password",
        role=Role.STUDENT,
    )
    student = StudentProfile(
        user=user,
        first_name="Amina",
        last_name="Benali",
        university=university,
        specialty=specialty,
        github_username="amina-dev",
        bio="CS student",
        skills=[skill],
    )

    db_session.add(student)
    db_session.commit()
    db_session.expire_all()

    loaded_user = db_session.scalar(
        select(User).where(User.email == "student@example.dz")
    )
    assert loaded_user is not None
    assert loaded_user.role == Role.STUDENT
    assert loaded_user.created_at is not None

    loaded_profile = loaded_user.student_profile
    assert loaded_profile is not None
    assert loaded_profile.first_name == "Amina"
    assert loaded_profile.university.name == "USTHB"
    assert loaded_profile.specialty.name == "Software Engineering"
    assert [s.name for s in loaded_profile.skills] == ["fastapi"]


def test_duplicate_application_raises_integrity_error(db_session: Session) -> None:
    university = University(name="ESI", city="Algiers")
    specialty = Specialty(name="Computer Systems", field="Computer Science")
    student_user = User(
        email="student2@example.dz",
        password_hash="hashed-password",
        role=Role.STUDENT,
    )
    student = StudentProfile(
        user=student_user,
        first_name="Karim",
        last_name="Haddad",
        university=university,
        specialty=specialty,
    )
    company_user = User(
        email="hr@company.dz",
        password_hash="hashed-password",
        role=Role.COMPANY,
    )
    company = CompanyProfile(user=company_user, name="Tech DZ", city="Algiers")
    offer = Offer(
        company=company,
        title="Backend Intern",
        description="Build FastAPI services",
        type=OfferType.STAGE,
        status=OfferStatus.OPEN,
    )

    db_session.add_all([student, offer])
    db_session.commit()

    first_application = Application(
        offer_id=offer.id,
        student_id=student.id,
        status=ApplicationStatus.RECUE,
        message="First application",
    )
    db_session.add(first_application)
    db_session.commit()

    duplicate_application = Application(
        offer_id=offer.id,
        student_id=student.id,
        status=ApplicationStatus.RECUE,
        message="Duplicate application",
    )
    db_session.add(duplicate_application)

    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()
