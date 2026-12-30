from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import ApplicationStatus


class CompanyProfileUpsertRequest(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=2000)
    website: str | None = Field(default=None, max_length=255)
    city: str | None = Field(default=None, max_length=100)

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Company name cannot be blank")
        return cleaned

    @field_validator("website")
    @classmethod
    def validate_website(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if not (cleaned.startswith("http://") or cleaned.startswith("https://")):
            raise ValueError("Website must start with http:// or https://")
        return cleaned


class CompanyProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    name: str
    description: str | None = None
    website: str | None = None
    city: str | None = None


class DailyCount(BaseModel):
    date: str
    count: int


class RecentApplicationItem(BaseModel):
    id: int
    student_name: str
    offer_id: int
    offer_title: str
    status: ApplicationStatus
    applied_at: datetime


class CompanyStatsResponse(BaseModel):
    open_offers: int
    closed_offers: int
    total_applications: int
    by_status: dict[ApplicationStatus, int]
    last_7_days: list[DailyCount]
    recent_applications: list[RecentApplicationItem]
