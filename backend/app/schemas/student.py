import re
from datetime import date

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.enums import CvEntryType
from app.schemas.reference import SkillResponse, SpecialtyResponse, UniversityResponse

_GITHUB_USERNAME_RE = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$")


def validate_github_username(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if cleaned.startswith("@"):
        cleaned = cleaned[1:]
    if not _GITHUB_USERNAME_RE.match(cleaned):
        raise ValueError(
            "Invalid GitHub username: must be 1-39 characters using letters, "
            "digits, and single hyphens, without starting or ending with a hyphen"
        )
    return cleaned


class StudentProfileUpsertRequest(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    university_id: int
    specialty_id: int
    github_username: str | None = None
    bio: str | None = Field(default=None, max_length=1000)

    @field_validator("first_name", "last_name")
    @classmethod
    def strip_required_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned

    @field_validator("github_username")
    @classmethod
    def check_github_username(cls, value: str | None) -> str | None:
        return validate_github_username(value)


class StudentProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    first_name: str
    last_name: str
    university_id: int
    specialty_id: int
    university: UniversityResponse
    specialty: SpecialtyResponse
    github_username: str | None = None
    bio: str | None = None
    skills: list[SkillResponse] = Field(default_factory=list)


class SkillsUpdateRequest(BaseModel):
    skills: list[str]


class CvEntryWriteRequest(BaseModel):
    type: CvEntryType
    title: str = Field(min_length=1, max_length=200)
    organization: str | None = Field(default=None, max_length=200)
    start_date: date
    end_date: date | None = None
    description: str | None = Field(default=None, max_length=2000)

    @field_validator("title")
    @classmethod
    def strip_title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Title cannot be blank")
        return cleaned

    @model_validator(mode="after")
    def validate_date_order(self) -> "CvEntryWriteRequest":
        if self.end_date is not None and self.end_date < self.start_date:
            raise ValueError("end_date must be greater than or equal to start_date")
        return self


class CvEntryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    student_id: int
    type: CvEntryType
    title: str
    organization: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    description: str | None = None
