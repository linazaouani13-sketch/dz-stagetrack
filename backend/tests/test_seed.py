from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import verify_password
from app.models import (
    Application,
    ApplicationStatus,
    CompanyProfile,
    Offer,
    StudentProfile,
    User,
)
from app.services.matching import compute_match
from scripts.seed import run_seed
from scripts.seed_data import DEMO_PASSWORD
from tests.test_models import db_session  # noqa: F401


def test_run_seed_is_idempotent(db_session: Session) -> None:  # noqa: F811
    first = run_seed(db_session)
    assert first.companies.created == 3
    assert first.students.created == 5
    assert first.offers.created == 6
    assert first.applications.created == 9

    second = run_seed(db_session)
    assert second.universities.created == 0
    assert second.specialties.created == 0
    assert second.users.created == 0
    assert second.companies.created == 0
    assert second.students.created == 0
    assert second.cv_entries.created == 0
    assert second.offers.created == 0
    assert second.applications.created == 0

    assert len(db_session.scalars(select(CompanyProfile)).all()) == 3
    assert len(db_session.scalars(select(StudentProfile)).all()) == 5
    assert len(db_session.scalars(select(Offer)).all()) == 6
    assert len(db_session.scalars(select(Application)).all()) == 9


def test_seed_application_statuses_and_university_restrictions(
    db_session: Session,  # noqa: F811
) -> None:
    run_seed(db_session)
    applications = db_session.scalars(select(Application)).all()

    statuses = {app.status for app in applications}
    assert statuses == set(ApplicationStatus)

    for application in applications:
        restricted = application.offer.restricted_universities
        if restricted:
            allowed_ids = {uni.id for uni in restricted}
            assert application.student.university_id in allowed_ids


def test_seed_passwords_emails_skills_and_matching(
    db_session: Session,  # noqa: F811
) -> None:
    run_seed(db_session)

    users = db_session.scalars(select(User)).all()
    emails = [user.email for user in users]
    assert len(emails) == len(set(emails)) == 8

    for user in users:
        assert user.password_hash != DEMO_PASSWORD
        assert verify_password(DEMO_PASSWORD, user.password_hash)

    student1_user = db_session.scalar(
        select(User).where(User.email == "student1@demo.dz")
    )
    assert student1_user is not None
    student1 = student1_user.student_profile
    assert student1 is not None

    student1_skills = [skill.name for skill in student1.skills]
    assert set(student1_skills) == {"python", "react", "sql", "git"}

    offer1 = db_session.scalar(
        select(Offer).where(Offer.title == "Développeur web full-stack")
    )
    offer2 = db_session.scalar(
        select(Offer).where(Offer.title == "PFE Génie Logiciel : plateforme de gestion")
    )
    assert offer1 is not None
    assert offer2 is not None

    match_o1 = compute_match(student1_skills, [s.name for s in offer1.skills])
    match_o2 = compute_match(student1_skills, [s.name for s in offer2.skills])
    assert match_o1.score == 75
    assert match_o2.score == 100
