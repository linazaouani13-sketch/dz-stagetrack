from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.cv_entry import CvEntry
from app.models.skill import Skill
from app.models.specialty import Specialty
from app.models.student_profile import StudentProfile
from app.models.university import University
from app.schemas.student import CvEntryWriteRequest, StudentProfileUpsertRequest
from app.services.skill_utils import (
    MAX_SKILL_NAME_LENGTH,
    MAX_SKILLS_PER_STUDENT,
    InvalidSkillsError,
    get_or_create_skills,
    normalize_skills,
)

__all__ = [
    "MAX_SKILLS_PER_STUDENT",
    "MAX_SKILL_NAME_LENGTH",
    "InvalidSkillsError",
    "normalize_skills",
]


class ProfileNotFoundError(Exception):
    """Raised when a student profile does not exist yet."""


class ProfileRequiredError(Exception):
    """Raised when an operation requires an existing student profile."""


class InvalidReferenceError(Exception):
    """Raised when a referenced university or specialty does not exist."""


class CvEntryNotFoundError(Exception):
    """Raised when a CV entry does not exist or belongs to another student."""


def get_student_profile(db: Session, user_id: int) -> StudentProfile:
    profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user_id))
    if profile is None:
        raise ProfileNotFoundError("Student profile not found")
    return profile


def _require_student_profile(db: Session, user_id: int) -> StudentProfile:
    profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user_id))
    if profile is None:
        raise ProfileRequiredError("Student profile must be created first")
    return profile


def upsert_student_profile(
    db: Session,
    user_id: int,
    data: StudentProfileUpsertRequest,
) -> StudentProfile:
    university = db.get(University, data.university_id)
    if university is None:
        raise InvalidReferenceError("University not found")

    specialty = db.get(Specialty, data.specialty_id)
    if specialty is None:
        raise InvalidReferenceError("Specialty not found")

    profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user_id))
    if profile is None:
        profile = StudentProfile(
            user_id=user_id,
            first_name=data.first_name,
            last_name=data.last_name,
            university_id=data.university_id,
            specialty_id=data.specialty_id,
            github_username=data.github_username,
            bio=data.bio,
        )
        db.add(profile)
    else:
        profile.first_name = data.first_name
        profile.last_name = data.last_name
        profile.university_id = data.university_id
        profile.specialty_id = data.specialty_id
        profile.github_username = data.github_username
        profile.bio = data.bio

    db.commit()
    db.refresh(profile)
    return profile


def get_student_skills(db: Session, user_id: int) -> list[Skill]:
    profile = _require_student_profile(db, user_id)
    return list(profile.skills)


def replace_student_skills(
    db: Session,
    user_id: int,
    raw_skills: Sequence[str],
) -> list[Skill]:
    profile = _require_student_profile(db, user_id)
    skill_names = normalize_skills(raw_skills)

    profile.skills = get_or_create_skills(db, skill_names)
    db.commit()
    db.refresh(profile)
    return list(profile.skills)


def list_cv_entries(db: Session, user_id: int) -> list[CvEntry]:
    profile = _require_student_profile(db, user_id)
    query = (
        select(CvEntry)
        .where(CvEntry.student_id == profile.id)
        .order_by(CvEntry.start_date.desc(), CvEntry.id.desc())
    )
    return list(db.scalars(query).all())


def _get_owned_cv_entry(db: Session, profile_id: int, entry_id: int) -> CvEntry:
    entry = db.scalar(
        select(CvEntry).where(
            CvEntry.id == entry_id,
            CvEntry.student_id == profile_id,
        )
    )
    if entry is None:
        raise CvEntryNotFoundError("CV entry not found")
    return entry


def create_cv_entry(
    db: Session,
    user_id: int,
    data: CvEntryWriteRequest,
) -> CvEntry:
    profile = _require_student_profile(db, user_id)
    entry = CvEntry(
        student_id=profile.id,
        type=data.type,
        title=data.title,
        organization=data.organization,
        start_date=data.start_date,
        end_date=data.end_date,
        description=data.description,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


def update_cv_entry(
    db: Session,
    user_id: int,
    entry_id: int,
    data: CvEntryWriteRequest,
) -> CvEntry:
    profile = _require_student_profile(db, user_id)
    entry = _get_owned_cv_entry(db, profile.id, entry_id)
    entry.type = data.type
    entry.title = data.title
    entry.organization = data.organization
    entry.start_date = data.start_date
    entry.end_date = data.end_date
    entry.description = data.description
    db.commit()
    db.refresh(entry)
    return entry


def delete_cv_entry(db: Session, user_id: int, entry_id: int) -> None:
    profile = _require_student_profile(db, user_id)
    entry = _get_owned_cv_entry(db, profile.id, entry_id)
    db.delete(entry)
    db.commit()
