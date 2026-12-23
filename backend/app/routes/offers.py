from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_role
from app.models.enums import OfferType, Role
from app.models.user import User
from app.schemas.offer import (
    OfferListResponse,
    OfferResponse,
    OfferStatusUpdateRequest,
    OfferWriteRequest,
)
from app.services.company_service import CompanyProfileRequiredError
from app.services.offer_service import (
    InvalidUniversityReferenceError,
    OfferNotFoundError,
    create_offer,
    get_public_offer,
    list_public_offers,
    update_offer,
    update_offer_status,
)
from app.services.skill_utils import InvalidSkillsError

router = APIRouter(prefix="/offers", tags=["offers"])
require_company = require_role(Role.COMPANY)


@router.post(
    "",
    response_model=OfferResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_company_offer(
    data: OfferWriteRequest,
    current_user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> OfferResponse:
    try:
        offer = create_offer(db, current_user.id, data)
    except CompanyProfileRequiredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except (InvalidSkillsError, InvalidUniversityReferenceError) as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc
    return OfferResponse.from_offer(offer)


@router.put("/{offer_id}", response_model=OfferResponse)
def edit_company_offer(
    offer_id: int,
    data: OfferWriteRequest,
    current_user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> OfferResponse:
    try:
        offer = update_offer(db, current_user.id, offer_id, data)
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
    except (InvalidSkillsError, InvalidUniversityReferenceError) as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc
    return OfferResponse.from_offer(offer)


@router.patch("/{offer_id}/status", response_model=OfferResponse)
def change_company_offer_status(
    offer_id: int,
    data: OfferStatusUpdateRequest,
    current_user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> OfferResponse:
    try:
        offer = update_offer_status(db, current_user.id, offer_id, data.status)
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
    return OfferResponse.from_offer(offer)


@router.get("", response_model=OfferListResponse)
def browse_offers(
    q: str | None = Query(default=None, max_length=150),
    offer_type: OfferType | None = Query(default=None, alias="type"),
    location: str | None = Query(default=None, max_length=100),
    skill: str | None = Query(default=None, max_length=40),
    limit: int = Query(default=20, ge=1, le=50),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> OfferListResponse:
    offers, total = list_public_offers(
        db,
        q=q,
        offer_type=offer_type,
        location=location,
        skill=skill,
        limit=limit,
        offset=offset,
    )
    return OfferListResponse(
        items=[OfferResponse.from_offer(offer) for offer in offers],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/{offer_id}", response_model=OfferResponse)
def read_offer(
    offer_id: int,
    db: Session = Depends(get_db),
) -> OfferResponse:
    try:
        offer = get_public_offer(db, offer_id)
    except OfferNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return OfferResponse.from_offer(offer)
