from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_role
from app.models.company_profile import CompanyProfile
from app.models.enums import Role
from app.models.user import User
from app.schemas.company import (
    CompanyProfileResponse,
    CompanyProfileUpsertRequest,
    CompanyStatsResponse,
)
from app.schemas.offer import OfferListResponse, OfferResponse
from app.services.company_service import (
    CompanyProfileNotFoundError,
    CompanyProfileRequiredError,
    get_company_profile,
    upsert_company_profile,
)
from app.services.company_stats_service import get_company_stats
from app.services.offer_service import list_company_offers

router = APIRouter(prefix="/companies", tags=["companies"])
require_company = require_role(Role.COMPANY)


@router.get("/me/profile", response_model=CompanyProfileResponse)
def read_my_company_profile(
    current_user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> CompanyProfile:
    try:
        return get_company_profile(db, current_user.id)
    except CompanyProfileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc


@router.put("/me/profile", response_model=CompanyProfileResponse)
def upsert_my_company_profile(
    data: CompanyProfileUpsertRequest,
    current_user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> CompanyProfile:
    return upsert_company_profile(db, current_user.id, data)


@router.get("/me/offers", response_model=OfferListResponse)
def read_my_company_offers(
    limit: int = Query(default=20, ge=1, le=50),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> OfferListResponse:
    try:
        offers, total = list_company_offers(
            db, current_user.id, limit=limit, offset=offset
        )
    except CompanyProfileRequiredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    return OfferListResponse(
        items=[OfferResponse.from_offer(offer) for offer in offers],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/me/stats", response_model=CompanyStatsResponse)
def read_my_company_stats(
    current_user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> CompanyStatsResponse:
    try:
        return get_company_stats(db, current_user.id)
    except CompanyProfileRequiredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
