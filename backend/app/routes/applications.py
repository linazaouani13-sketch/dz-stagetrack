from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_role
from app.models.enums import ApplicationStatus, Role
from app.models.user import User
from app.schemas.application import (
    ApplicationCreateRequest,
    ApplicationDetailResponse,
    ApplicationResponse,
    ApplicationStatusUpdateRequest,
    CompanyApplicationItemResponse,
    CompanyApplicationListResponse,
    StudentApplicationItemResponse,
    StudentApplicationListResponse,
)
from app.services.application_rules import IllegalTransitionError
from app.services.application_service import (
    ApplicationNotFoundError,
    DuplicateApplicationError,
    StudentProfileRequiredError,
    UniversityNotAllowedError,
    create_application,
    get_company_application_detail,
    list_offer_applications,
    list_student_applications,
    update_application_status,
)
from app.services.company_service import CompanyProfileRequiredError
from app.services.offer_service import OfferNotFoundError

router = APIRouter(tags=["applications"])
require_student = require_role(Role.STUDENT)
require_company = require_role(Role.COMPANY)


@router.post(
    "/offers/{offer_id}/applications",
    response_model=ApplicationResponse,
    status_code=status.HTTP_201_CREATED,
)
def apply_to_offer(
    offer_id: int,
    data: ApplicationCreateRequest | None = None,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> ApplicationResponse:
    message = data.message if data is not None else None
    try:
        application = create_application(db, current_user.id, offer_id, message=message)
    except (StudentProfileRequiredError, DuplicateApplicationError) as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except OfferNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except UniversityNotAllowedError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc
    return ApplicationResponse.model_validate(application)


@router.get(
    "/students/me/applications",
    response_model=StudentApplicationListResponse,
)
def get_my_applications(
    limit: int = Query(default=20, ge=1, le=50),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> StudentApplicationListResponse:
    try:
        applications, total = list_student_applications(
            db, current_user.id, limit=limit, offset=offset
        )
    except StudentProfileRequiredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    return StudentApplicationListResponse(
        items=[
            StudentApplicationItemResponse.from_application(app) for app in applications
        ],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/offers/{offer_id}/applications",
    response_model=CompanyApplicationListResponse,
)
def get_offer_applications(
    offer_id: int,
    status_filter: ApplicationStatus | None = Query(default=None, alias="status"),
    limit: int = Query(default=20, ge=1, le=50),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> CompanyApplicationListResponse:
    try:
        applications, total = list_offer_applications(
            db,
            current_user.id,
            offer_id,
            status_filter=status_filter,
            limit=limit,
            offset=offset,
        )
    except CompanyProfileRequiredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except OfferNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return CompanyApplicationListResponse(
        items=[
            CompanyApplicationItemResponse.from_application(app, match=match)
            for app, match in applications
        ],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.patch(
    "/applications/{application_id}/status",
    response_model=ApplicationResponse,
)
def change_application_status(
    application_id: int,
    data: ApplicationStatusUpdateRequest,
    current_user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> ApplicationResponse:
    try:
        application = update_application_status(
            db, current_user.id, application_id, data.status
        )
    except CompanyProfileRequiredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except ApplicationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except IllegalTransitionError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    return ApplicationResponse.model_validate(application)


@router.get(
    "/applications/{application_id}",
    response_model=ApplicationDetailResponse,
)
def read_company_application_detail(
    application_id: int,
    current_user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> ApplicationDetailResponse:
    try:
        return get_company_application_detail(db, current_user.id, application_id)
    except CompanyProfileRequiredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except ApplicationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
