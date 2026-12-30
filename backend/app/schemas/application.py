from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.application import Application
from app.models.enums import ApplicationStatus, CvEntryType, OfferStatus, OfferType
from app.schemas.github import GithubLanguage, GithubRepo
from app.schemas.offer import MatchResponse
from app.services.matching import MatchResult


class ApplicationCreateRequest(BaseModel):
    message: str | None = Field(default=None, max_length=1000)

    @field_validator("message")
    @classmethod
    def clean_message(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class ApplicationStatusUpdateRequest(BaseModel):
    status: ApplicationStatus


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    offer_id: int
    student_id: int
    status: ApplicationStatus
    message: str | None = None
    applied_at: datetime
    updated_at: datetime


class ApplicationOfferSummary(BaseModel):
    id: int
    title: str
    type: OfferType
    company_name: str


class StudentApplicationItemResponse(BaseModel):
    id: int
    status: ApplicationStatus
    applied_at: datetime
    updated_at: datetime
    offer: ApplicationOfferSummary

    @classmethod
    def from_application(
        cls, application: Application
    ) -> "StudentApplicationItemResponse":
        return cls(
            id=application.id,
            status=application.status,
            applied_at=application.applied_at,
            updated_at=application.updated_at,
            offer=ApplicationOfferSummary(
                id=application.offer.id,
                title=application.offer.title,
                type=application.offer.type,
                company_name=application.offer.company.name,
            ),
        )


class StudentApplicationListResponse(BaseModel):
    items: list[StudentApplicationItemResponse]
    total: int
    limit: int
    offset: int


class ApplicationStudentSummary(BaseModel):
    id: int
    first_name: str
    last_name: str
    university_name: str
    specialty_name: str
    skills: list[str]


class CompanyApplicationItemResponse(BaseModel):
    id: int
    status: ApplicationStatus
    message: str | None = None
    applied_at: datetime
    student: ApplicationStudentSummary
    match: MatchResponse

    @classmethod
    def from_application(
        cls,
        application: Application,
        match: MatchResult,
    ) -> "CompanyApplicationItemResponse":
        student = application.student
        return cls(
            id=application.id,
            status=application.status,
            message=application.message,
            applied_at=application.applied_at,
            student=ApplicationStudentSummary(
                id=student.id,
                first_name=student.first_name,
                last_name=student.last_name,
                university_name=student.university.name,
                specialty_name=student.specialty.name,
                skills=[skill.name for skill in student.skills],
            ),
            match=MatchResponse.model_validate(match),
        )


class CompanyApplicationListResponse(BaseModel):
    items: list[CompanyApplicationItemResponse]
    total: int
    limit: int
    offset: int


class ApplicationDetailApplication(BaseModel):
    id: int
    status: ApplicationStatus
    message: str | None = None
    applied_at: datetime
    updated_at: datetime


class ApplicationDetailOffer(BaseModel):
    id: int
    title: str
    type: OfferType
    status: OfferStatus


class ApplicationDetailCvEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    type: CvEntryType
    title: str
    organization: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    description: str | None = None


class ApplicationDetailGithub(BaseModel):
    username: str
    profile_url: str
    top_languages: list[GithubLanguage]
    repos: list[GithubRepo]
    fetched_at: datetime


class ApplicationDetailStudent(BaseModel):
    id: int
    first_name: str
    last_name: str
    university_name: str
    specialty_name: str
    bio: str | None = None
    skills: list[str]
    cv_entries: list[ApplicationDetailCvEntry]
    github: ApplicationDetailGithub | None = None


class ApplicationDetailResponse(BaseModel):
    application: ApplicationDetailApplication
    offer: ApplicationDetailOffer
    student: ApplicationDetailStudent
    match: MatchResponse
