from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.application import Application
from app.models.company_profile import CompanyProfile
from app.models.cv_entry import CvEntry
from app.models.enums import Role
from app.models.offer import Offer
from app.models.specialty import Specialty
from app.models.student_profile import StudentProfile
from app.models.university import University
from app.models.user import User
from app.services.reference_import_service import (
    collapse_spaces,
    import_specialties_from_file,
    import_universities_from_file,
)
from app.services.skill_utils import get_or_create_skills, normalize_skills
from scripts.seed_data import (
    APPLICATIONS,
    COMPANIES,
    DEMO_PASSWORD,
    OFFERS,
    STUDENTS,
)

DATA_DIR = Path(__file__).resolve().parent.parent / "app" / "data"


@dataclass
class EntityCount:
    created: int = 0
    skipped: int = 0


@dataclass
class SeedReport:
    universities: EntityCount = field(default_factory=EntityCount)
    specialties: EntityCount = field(default_factory=EntityCount)
    users: EntityCount = field(default_factory=EntityCount)
    companies: EntityCount = field(default_factory=EntityCount)
    students: EntityCount = field(default_factory=EntityCount)
    cv_entries: EntityCount = field(default_factory=EntityCount)
    offers: EntityCount = field(default_factory=EntityCount)
    applications: EntityCount = field(default_factory=EntityCount)


def _get_or_create_user(
    db: Session,
    email: str,
    role: Role,
    password_hash: str,
    report: SeedReport,
) -> User:
    user = db.scalar(select(User).where(User.email == email))
    if user is not None:
        report.users.skipped += 1
        return user

    user = User(email=email, password_hash=password_hash, role=role)
    db.add(user)
    db.flush()
    report.users.created += 1
    return user


def _resolve_university(
    universities_by_name: dict[str, University], name: str
) -> University:
    key = collapse_spaces(name).lower()
    university = universities_by_name.get(key)
    if university is None:
        raise ValueError(
            f"University '{name}' not found in database after reference import"
        )
    return university


def _resolve_specialty(
    specialties_by_name: dict[str, Specialty], name: str
) -> Specialty:
    key = collapse_spaces(name).lower()
    specialty = specialties_by_name.get(key)
    if specialty is None:
        raise ValueError(
            f"Specialty '{name}' not found in database after reference import"
        )
    return specialty


def run_seed(db: Session) -> SeedReport:
    """Idempotently populate reference data and demo accounts/offers/applications."""
    report = SeedReport()

    uni_report = import_universities_from_file(db, DATA_DIR / "universities.json")
    report.universities = EntityCount(
        created=uni_report.inserted, skipped=uni_report.skipped
    )

    spec_report = import_specialties_from_file(db, DATA_DIR / "specialties.csv")
    report.specialties = EntityCount(
        created=spec_report.inserted, skipped=spec_report.skipped
    )

    universities_by_name = {
        collapse_spaces(u.name).lower(): u for u in db.scalars(select(University)).all()
    }
    specialties_by_name = {
        collapse_spaces(s.name).lower(): s for s in db.scalars(select(Specialty)).all()
    }

    password_hash = hash_password(DEMO_PASSWORD)

    companies_by_email: dict[str, CompanyProfile] = {}
    for item in COMPANIES:
        user = _get_or_create_user(
            db, item["email"], Role.COMPANY, password_hash, report
        )
        company = db.scalar(
            select(CompanyProfile).where(CompanyProfile.user_id == user.id)
        )
        if company is not None:
            report.companies.skipped += 1
        else:
            company = CompanyProfile(
                user_id=user.id,
                name=item["name"],
                city=item["city"],
                website=item["website"],
                description=item["description"],
            )
            db.add(company)
            db.flush()
            report.companies.created += 1
        companies_by_email[item["email"]] = company

    students_by_email: dict[str, StudentProfile] = {}
    for item in STUDENTS:
        email = str(item["email"])
        university = _resolve_university(universities_by_name, str(item["university"]))
        specialty = _resolve_specialty(specialties_by_name, str(item["specialty"]))
        user = _get_or_create_user(db, email, Role.STUDENT, password_hash, report)
        student = db.scalar(
            select(StudentProfile).where(StudentProfile.user_id == user.id)
        )
        if student is not None:
            report.students.skipped += 1
        else:
            raw_skills = list(item["skills"])  # type: ignore[arg-type]
            skill_names = normalize_skills(raw_skills)
            student = StudentProfile(
                user_id=user.id,
                first_name=str(item["first_name"]),
                last_name=str(item["last_name"]),
                university_id=university.id,
                specialty_id=specialty.id,
                github_username=(
                    str(item["github_username"])
                    if item["github_username"] is not None
                    else None
                ),
                bio=str(item["bio"]),
            )
            student.skills = get_or_create_skills(db, skill_names)
            db.add(student)
            db.flush()
            report.students.created += 1

        students_by_email[email] = student

        cv_entries: list[dict[str, object]] = list(item["cv_entries"])  # type: ignore[arg-type]
        for entry_data in cv_entries:
            title = str(entry_data["title"])
            existing_cv = db.scalar(
                select(CvEntry).where(
                    CvEntry.student_id == student.id, CvEntry.title == title
                )
            )
            if existing_cv is not None:
                report.cv_entries.skipped += 1
                continue

            cv_entry = CvEntry(
                student_id=student.id,
                type=entry_data["type"],
                title=title,
                organization=str(entry_data["organization"]),
                start_date=entry_data["start_date"],
                end_date=entry_data["end_date"],
                description=str(entry_data["description"]),
            )
            db.add(cv_entry)
            report.cv_entries.created += 1

    today = date.today()
    offers_by_key: dict[str, Offer] = {}
    for item in OFFERS:
        company = companies_by_email[str(item["company_email"])]
        title = str(item["title"])
        offer = db.scalar(
            select(Offer).where(Offer.company_id == company.id, Offer.title == title)
        )
        if offer is not None:
            report.offers.skipped += 1
        else:
            raw_skills = list(item["skills"])  # type: ignore[arg-type]
            skill_names = normalize_skills(raw_skills)
            restricted_names: list[str] = list(item["restricted_universities"])  # type: ignore[arg-type]
            restricted_unis = [
                _resolve_university(universities_by_name, uni_name)
                for uni_name in restricted_names
            ]
            offset_days = int(item["deadline_offset_days"])  # type: ignore[arg-type]
            offer = Offer(
                company_id=company.id,
                title=title,
                description=str(item["description"]),
                location=str(item["location"]),
                duration_months=int(item["duration_months"]),  # type: ignore[arg-type]
                type=item["type"],
                status=item["status"],
                deadline=today + timedelta(days=offset_days),
            )
            offer.skills = get_or_create_skills(db, skill_names)
            offer.restricted_universities = restricted_unis
            db.add(offer)
            db.flush()
            report.offers.created += 1

        offers_by_key[str(item["key"])] = offer

    now = datetime.now(timezone.utc)
    for item in APPLICATIONS:
        student = students_by_email[str(item["student_email"])]
        offer = offers_by_key[str(item["offer_key"])]

        if offer.restricted_universities:
            allowed_uni_ids = {u.id for u in offer.restricted_universities}
            if student.university_id not in allowed_uni_ids:
                raise ValueError(
                    f"Application blocked: student '{item['student_email']}' "
                    f"university is not allowed for offer '{offer.title}'"
                )

        existing_app = db.scalar(
            select(Application).where(
                Application.offer_id == offer.id,
                Application.student_id == student.id,
            )
        )
        if existing_app is not None:
            report.applications.skipped += 1
            continue

        applied_days_ago = int(item["applied_days_ago"])  # type: ignore[arg-type]
        updated_days_ago = int(item["updated_days_ago"])  # type: ignore[arg-type]
        applied_at = now - timedelta(days=applied_days_ago)
        updated_at = now - timedelta(days=updated_days_ago)

        application = Application(
            offer_id=offer.id,
            student_id=student.id,
            status=item["status"],
            message=str(item["message"]),
            applied_at=applied_at,
            updated_at=updated_at,
        )
        db.add(application)
        report.applications.created += 1

    db.commit()
    return report


def _print_report(report: SeedReport) -> None:
    print("Seed report:")
    entities = [
        ("universities", report.universities),
        ("specialties", report.specialties),
        ("users", report.users),
        ("companies", report.companies),
        ("students", report.students),
        ("cv_entries", report.cv_entries),
        ("offers", report.offers),
        ("applications", report.applications),
    ]
    for name, counts in entities:
        print(f"  {name:<14} created={counts.created} skipped={counts.skipped}")


def _print_demo_accounts() -> None:
    print("\nDemo accounts:")
    print(f"  {'Email':<22} {'Role':<10} {'Password'}")
    print(f"  {'-' * 22} {'-' * 10} {'-' * 10}")
    for item in COMPANIES:
        print(f"  {item['email']:<22} {'COMPANY':<10} {DEMO_PASSWORD}")
    for item in STUDENTS:
        email = str(item["email"])
        print(f"  {email:<22} {'STUDENT':<10} {DEMO_PASSWORD}")


def main() -> None:
    db = SessionLocal()
    try:
        report = run_seed(db)
    finally:
        db.close()

    _print_report(report)
    _print_demo_accounts()


if __name__ == "__main__":
    main()
