from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import OfferStatus, OfferType
from app.models.offer import Offer
from app.services.matching import MatchResult


class OfferWriteRequest(BaseModel):
    title: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=10, max_length=5000)
    location: str | None = Field(default=None, max_length=100)
    duration_months: int = Field(ge=1, le=12)
    type: OfferType
    deadline: date | None = None
    skills: list[str] = Field(default_factory=list)
    university_ids: list[int] = Field(default_factory=list)

    @field_validator("title", "description")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned

    @field_validator("deadline")
    @classmethod
    def validate_deadline_not_past(cls, value: date | None) -> date | None:
        if value is not None and value < date.today():
            raise ValueError("Deadline must be today or later")
        return value


class OfferStatusUpdateRequest(BaseModel):
    status: OfferStatus


class OfferCompanySummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    name: str
    city: str | None = None


class OfferUniversitySummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class MatchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    score: int | None = None
    matched: list[str]
    missing: list[str]


class OfferResponse(BaseModel):
    id: int
    company_id: int
    title: str
    description: str
    location: str | None = None
    duration_months: int | None = None
    type: OfferType
    status: OfferStatus
    deadline: date | None = None
    created_at: datetime
    company: OfferCompanySummary
    skills: list[str]
    restricted_universities: list[OfferUniversitySummary]
    match: MatchResponse | None = None

    @classmethod
    def from_offer(
        cls,
        offer: Offer,
        match: MatchResult | None = None,
    ) -> "OfferResponse":
        return cls(
            id=offer.id,
            company_id=offer.company_id,
            title=offer.title,
            description=offer.description,
            location=offer.location,
            duration_months=offer.duration_months,
            type=offer.type,
            status=offer.status,
            deadline=offer.deadline,
            created_at=offer.created_at,
            company=OfferCompanySummary.model_validate(offer.company),
            skills=[skill.name for skill in offer.skills],
            restricted_universities=[
                OfferUniversitySummary.model_validate(u)
                for u in offer.restricted_universities
            ],
            match=(MatchResponse.model_validate(match) if match is not None else None),
        )


class OfferListResponse(BaseModel):
    items: list[OfferResponse]
    total: int
    limit: int
    offset: int
