from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.company_profile import CompanyProfile
from app.schemas.company import CompanyProfileUpsertRequest


class CompanyProfileNotFoundError(Exception):
    """Raised when a company profile does not exist yet."""


class CompanyProfileRequiredError(Exception):
    """Raised when an operation requires an existing company profile."""


def get_company_profile(db: Session, user_id: int) -> CompanyProfile:
    profile = db.scalar(select(CompanyProfile).where(CompanyProfile.user_id == user_id))
    if profile is None:
        raise CompanyProfileNotFoundError("Company profile not found")
    return profile


def require_company_profile(db: Session, user_id: int) -> CompanyProfile:
    profile = db.scalar(select(CompanyProfile).where(CompanyProfile.user_id == user_id))
    if profile is None:
        raise CompanyProfileRequiredError("Company profile must be created first")
    return profile


def upsert_company_profile(
    db: Session,
    user_id: int,
    data: CompanyProfileUpsertRequest,
) -> CompanyProfile:
    profile = db.scalar(select(CompanyProfile).where(CompanyProfile.user_id == user_id))
    if profile is None:
        profile = CompanyProfile(
            user_id=user_id,
            name=data.name,
            description=data.description,
            website=data.website,
            city=data.city,
        )
        db.add(profile)
    else:
        profile.name = data.name
        profile.description = data.description
        profile.website = data.website
        profile.city = data.city

    db.commit()
    db.refresh(profile)
    return profile
