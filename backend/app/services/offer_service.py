from collections.abc import Sequence
from datetime import date

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.enums import OfferStatus, OfferType, Role
from app.models.offer import Offer
from app.models.skill import Skill
from app.models.student_profile import StudentProfile
from app.models.university import University
from app.models.user import User
from app.schemas.offer import OfferWriteRequest
from app.services.company_service import require_company_profile
from app.services.matching import MatchResult, compute_match
from app.services.reference_import_service import collapse_spaces
from app.services.skill_utils import get_or_create_skills, normalize_skills

MAX_SKILLS_PER_OFFER = 15


class OfferNotFoundError(Exception):
    """Raised when an offer does not exist, is not accessible, or is closed."""


class InvalidUniversityReferenceError(Exception):
    """Raised when one or more referenced universities do not exist."""


def _offer_eager_options() -> tuple:
    return (
        joinedload(Offer.company),
        selectinload(Offer.skills),
        selectinload(Offer.restricted_universities),
    )


def _resolve_universities(
    db: Session,
    university_ids: Sequence[int],
) -> list[University]:
    if not university_ids:
        return []

    unique_ids = list(dict.fromkeys(university_ids))
    universities = list(
        db.scalars(select(University).where(University.id.in_(unique_ids))).all()
    )
    if len(universities) != len(unique_ids):
        raise InvalidUniversityReferenceError("One or more universities were not found")
    return universities


def _get_owned_offer(db: Session, company_id: int, offer_id: int) -> Offer:
    offer = db.scalar(
        select(Offer)
        .options(*_offer_eager_options())
        .where(Offer.id == offer_id, Offer.company_id == company_id)
    )
    if offer is None:
        raise OfferNotFoundError("Offer not found")
    return offer


def create_offer(db: Session, user_id: int, data: OfferWriteRequest) -> Offer:
    company = require_company_profile(db, user_id)
    skill_names = normalize_skills(data.skills, max_skills=MAX_SKILLS_PER_OFFER)
    universities = _resolve_universities(db, data.university_ids)

    offer = Offer(
        company_id=company.id,
        title=data.title,
        description=data.description,
        location=data.location,
        duration_months=data.duration_months,
        type=data.type,
        status=OfferStatus.OPEN,
        deadline=data.deadline,
    )
    offer.skills = get_or_create_skills(db, skill_names)
    offer.restricted_universities = universities

    db.add(offer)
    db.commit()
    return _get_owned_offer(db, company.id, offer.id)


def update_offer(
    db: Session,
    user_id: int,
    offer_id: int,
    data: OfferWriteRequest,
) -> Offer:
    company = require_company_profile(db, user_id)
    offer = _get_owned_offer(db, company.id, offer_id)
    skill_names = normalize_skills(data.skills, max_skills=MAX_SKILLS_PER_OFFER)
    universities = _resolve_universities(db, data.university_ids)

    offer.title = data.title
    offer.description = data.description
    offer.location = data.location
    offer.duration_months = data.duration_months
    offer.type = data.type
    offer.deadline = data.deadline
    offer.skills = get_or_create_skills(db, skill_names)
    offer.restricted_universities = universities

    db.commit()
    return _get_owned_offer(db, company.id, offer.id)


def update_offer_status(
    db: Session,
    user_id: int,
    offer_id: int,
    new_status: OfferStatus,
) -> Offer:
    company = require_company_profile(db, user_id)
    offer = _get_owned_offer(db, company.id, offer_id)
    offer.status = new_status
    db.commit()
    return _get_owned_offer(db, company.id, offer.id)


def list_company_offers(
    db: Session,
    user_id: int,
    limit: int = 20,
    offset: int = 0,
) -> tuple[list[Offer], int]:
    company = require_company_profile(db, user_id)

    total = db.scalar(
        select(func.count(Offer.id)).where(Offer.company_id == company.id)
    )
    query = (
        select(Offer)
        .options(*_offer_eager_options())
        .where(Offer.company_id == company.id)
        .order_by(Offer.created_at.desc(), Offer.id.desc())
        .limit(limit)
        .offset(offset)
    )
    items = list(db.scalars(query).unique().all())
    return items, int(total or 0)


def list_public_offers(
    db: Session,
    q: str | None = None,
    offer_type: OfferType | None = None,
    location: str | None = None,
    skill: str | None = None,
    limit: int = 20,
    offset: int = 0,
    today: date | None = None,
) -> tuple[list[Offer], int]:
    current_date = today or date.today()
    filters = [
        Offer.status == OfferStatus.OPEN,
        or_(Offer.deadline.is_(None), Offer.deadline >= current_date),
    ]

    if q is not None and q.strip():
        filters.append(Offer.title.ilike(f"%{q.strip()}%"))
    if offer_type is not None:
        filters.append(Offer.type == offer_type)
    if location is not None and location.strip():
        filters.append(Offer.location.ilike(f"%{location.strip()}%"))
    if skill is not None and skill.strip():
        normalized_skill = collapse_spaces(skill).lower()
        filters.append(Offer.skills.any(Skill.name == normalized_skill))

    total = db.scalar(select(func.count(Offer.id)).where(*filters))
    query = (
        select(Offer)
        .options(*_offer_eager_options())
        .where(*filters)
        .order_by(Offer.created_at.desc(), Offer.id.desc())
        .limit(limit)
        .offset(offset)
    )
    items = list(db.scalars(query).unique().all())
    return items, int(total or 0)


def get_public_offer(
    db: Session,
    offer_id: int,
    today: date | None = None,
) -> Offer:
    current_date = today or date.today()
    offer = db.scalar(
        select(Offer)
        .options(*_offer_eager_options())
        .where(
            Offer.id == offer_id,
            Offer.status == OfferStatus.OPEN,
            or_(Offer.deadline.is_(None), Offer.deadline >= current_date),
        )
    )
    if offer is None:
        raise OfferNotFoundError("Offer not found")
    return offer


def _get_student_skill_names(db: Session, user: User | None) -> list[str] | None:
    if user is None or user.role != Role.STUDENT:
        return None
    profile = db.scalar(
        select(StudentProfile)
        .options(selectinload(StudentProfile.skills))
        .where(StudentProfile.user_id == user.id)
    )
    if profile is None:
        return None
    return [skill.name for skill in profile.skills]


def _compute_offer_match(
    offer: Offer,
    student_skills: list[str] | None,
) -> MatchResult | None:
    if student_skills is None:
        return None
    return compute_match(student_skills, [skill.name for skill in offer.skills])


def list_public_offers_with_match(
    db: Session,
    q: str | None = None,
    offer_type: OfferType | None = None,
    location: str | None = None,
    skill: str | None = None,
    limit: int = 20,
    offset: int = 0,
    today: date | None = None,
    current_user: User | None = None,
) -> tuple[list[tuple[Offer, MatchResult | None]], int]:
    offers, total = list_public_offers(
        db,
        q=q,
        offer_type=offer_type,
        location=location,
        skill=skill,
        limit=limit,
        offset=offset,
        today=today,
    )
    student_skills = _get_student_skill_names(db, current_user)
    items = [(offer, _compute_offer_match(offer, student_skills)) for offer in offers]
    return items, total


def get_public_offer_with_match(
    db: Session,
    offer_id: int,
    today: date | None = None,
    current_user: User | None = None,
) -> tuple[Offer, MatchResult | None]:
    offer = get_public_offer(db, offer_id, today=today)
    student_skills = _get_student_skill_names(db, current_user)
    return offer, _compute_offer_match(offer, student_skills)
