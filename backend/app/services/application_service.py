from datetime import date, datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.application import Application
from app.models.enums import ApplicationStatus
from app.models.offer import Offer
from app.models.student_profile import StudentProfile
from app.schemas.application import (
    ApplicationDetailApplication,
    ApplicationDetailCvEntry,
    ApplicationDetailGithub,
    ApplicationDetailOffer,
    ApplicationDetailResponse,
    ApplicationDetailStudent,
)
from app.schemas.github import GithubLanguage, GithubRepo
from app.schemas.offer import MatchResponse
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


def get_company_application_detail(
    db: Session,
    user_id: int,
    application_id: int,
) -> ApplicationDetailResponse:
    company = require_company_profile(db, user_id)

    application = db.scalar(
        select(Application)
        .options(
            joinedload(Application.offer).selectinload(Offer.skills),
            joinedload(Application.student).joinedload(StudentProfile.university),
            joinedload(Application.student).joinedload(StudentProfile.specialty),
            joinedload(Application.student).selectinload(StudentProfile.skills),
            joinedload(Application.student).selectinload(StudentProfile.cv_entries),
            joinedload(Application.student).joinedload(StudentProfile.github_cache),
        )
        .where(Application.id == application_id)
    )
    if application is None or application.offer.company_id != company.id:
        raise ApplicationNotFoundError("Application not found")

    student = application.student
    offer = application.offer

    match = compute_match(
        [skill.name for skill in student.skills],
        [skill.name for skill in offer.skills],
    )

    github_data: ApplicationDetailGithub | None = None
    cache = student.github_cache
    if (
        cache is not None
        and student.github_username
        and cache.username == student.github_username
    ):
        sorted_repos = sorted(
            list(cache.repos or []),
            key=lambda repo: str(repo.get("updated_at") or ""),
            reverse=True,
        )[:5]
        github_data = ApplicationDetailGithub(
            username=cache.username,
            profile_url=f"https://github.com/{cache.username}",
            top_languages=[
                GithubLanguage.model_validate(lang)
                for lang in (cache.top_languages or [])
            ],
            repos=[GithubRepo.model_validate(repo) for repo in sorted_repos],
            fetched_at=cache.fetched_at,
        )

    return ApplicationDetailResponse(
        application=ApplicationDetailApplication(
            id=application.id,
            status=application.status,
            message=application.message,
            applied_at=application.applied_at,
            updated_at=application.updated_at,
        ),
        offer=ApplicationDetailOffer(
            id=offer.id,
            title=offer.title,
            type=offer.type,
            status=offer.status,
        ),
        student=ApplicationDetailStudent(
            id=student.id,
            first_name=student.first_name,
            last_name=student.last_name,
            university_name=student.university.name,
            specialty_name=student.specialty.name,
            bio=student.bio,
            skills=[skill.name for skill in student.skills],
            cv_entries=[
                ApplicationDetailCvEntry.model_validate(entry)
                for entry in student.cv_entries
            ],
            github=github_data,
        ),
        match=MatchResponse.model_validate(match),
    )
