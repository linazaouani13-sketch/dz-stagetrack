from datetime import date, datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.application import Application
from app.models.enums import ApplicationStatus
from app.models.offer import Offer
from app.models.student_profile import StudentProfile
from app.services.application_rules import assert_can_transition
from app.services.company_service import require_company_profile
from app.services.matching import MatchResult, compute_match
from app.services.offer_rules import is_accepting_applications, is_open_to
from app.services.offer_service import OfferNotFoundError


class StudentProfileRequiredError(Exception):
    """Raised when a student tries to act without having created a profile."""


class UniversityNotAllowedError(Exception):
    """Raised when a student's university is not eligible for an offer."""


class DuplicateApplicationError(Exception):
    """Raised when a student has already applied to the same offer."""


class ApplicationNotFoundError(Exception):
    """Raised when an application does not exist or is not owned by the company."""


def _require_student_profile(db: Session, user_id: int) -> StudentProfile:
    student = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user_id))
    if student is None:
        raise StudentProfileRequiredError("Create your profile first")
    return student


def create_application(
    db: Session,
    user_id: int,
    offer_id: int,
    message: str | None = None,
    today: date | None = None,
) -> Application:
    # a) Student must have a profile
    student = _require_student_profile(db, user_id)

    # b) Offer must exist, be OPEN, and its deadline must not have passed
    offer = db.scalar(
        select(Offer)
        .options(selectinload(Offer.restricted_universities))
        .where(Offer.id == offer_id)
    )
    current_date = today or date.today()
    if offer is None or not is_accepting_applications(
        offer.status, offer.deadline, current_date
    ):
        raise OfferNotFoundError("Offer not found")

    # c) Student's university must be allowed
    allowed_university_ids = [u.id for u in offer.restricted_universities]
    if not is_open_to(allowed_university_ids, student.university_id):
        raise UniversityNotAllowedError(
            "Your university is not eligible for this offer"
        )

    # d) No existing application for this offer by this student
    existing = db.scalar(
        select(Application.id).where(
            Application.offer_id == offer.id,
            Application.student_id == student.id,
        )
    )
    if existing is not None:
        raise DuplicateApplicationError("You have already applied to this offer")

    application = Application(
        offer_id=offer.id,
        student_id=student.id,
        status=ApplicationStatus.RECUE,
        message=message,
    )
    db.add(application)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise DuplicateApplicationError(
            "You have already applied to this offer"
        ) from exc

    db.refresh(application)
    return application


def list_student_applications(
    db: Session,
    user_id: int,
    limit: int = 20,
    offset: int = 0,
) -> tuple[list[Application], int]:
    student = _require_student_profile(db, user_id)

    total = db.scalar(
        select(func.count(Application.id)).where(Application.student_id == student.id)
    )
    query = (
        select(Application)
        .options(joinedload(Application.offer).joinedload(Offer.company))
        .where(Application.student_id == student.id)
        .order_by(Application.applied_at.desc(), Application.id.desc())
        .limit(limit)
        .offset(offset)
    )
    items = list(db.scalars(query).unique().all())
    return items, int(total or 0)


def list_offer_applications(
    db: Session,
    user_id: int,
    offer_id: int,
    status_filter: ApplicationStatus | None = None,
    limit: int = 20,
    offset: int = 0,
) -> tuple[list[tuple[Application, MatchResult]], int]:
    company = require_company_profile(db, user_id)

    owned_offer = db.scalar(
        select(Offer)
        .options(selectinload(Offer.skills))
        .where(Offer.id == offer_id, Offer.company_id == company.id)
    )
    if owned_offer is None:
        raise OfferNotFoundError("Offer not found")

    filters = [Application.offer_id == owned_offer.id]
    if status_filter is not None:
        filters.append(Application.status == status_filter)

    total = db.scalar(select(func.count(Application.id)).where(*filters))
    query = (
        select(Application)
        .options(
            joinedload(Application.student).joinedload(StudentProfile.university),
            joinedload(Application.student).joinedload(StudentProfile.specialty),
            joinedload(Application.student).selectinload(StudentProfile.skills),
        )
        .where(*filters)
        .order_by(Application.applied_at.desc(), Application.id.desc())
        .limit(limit)
        .offset(offset)
    )
    applications = list(db.scalars(query).unique().all())
    offer_skill_names = [skill.name for skill in owned_offer.skills]
    items = [
        (
            app,
            compute_match(
                [skill.name for skill in app.student.skills],
                offer_skill_names,
            ),
        )
        for app in applications
    ]
    return items, int(total or 0)


def update_application_status(
    db: Session,
    user_id: int,
    application_id: int,
    new_status: ApplicationStatus,
) -> Application:
    company = require_company_profile(db, user_id)

    # Lock the application row before reading and checking its status transition
    application = db.scalar(
        select(Application).where(Application.id == application_id).with_for_update()
    )
    if application is None:
        raise ApplicationNotFoundError("Application not found")

    owner_company_id = db.scalar(
        select(Offer.company_id).where(Offer.id == application.offer_id)
    )
    if owner_company_id != company.id:
        raise ApplicationNotFoundError("Application not found")

    assert_can_transition(application.status, new_status)

    application.status = new_status
    application.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(application)
    return application
