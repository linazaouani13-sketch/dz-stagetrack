import httpx
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_http_client, require_role
from app.models.cv_entry import CvEntry
from app.models.enums import Role
from app.models.skill import Skill
from app.models.student_profile import StudentProfile
from app.models.user import User
from app.schemas.github import GithubProfileResponse
from app.schemas.reference import SkillResponse
from app.schemas.student import (
    CvEntryResponse,
    CvEntryWriteRequest,
    SkillsUpdateRequest,
    StudentProfileResponse,
    StudentProfileUpsertRequest,
)
from app.services.github_service import (
    GithubCacheNotFoundError,
    GithubProfileNotFoundError,
    GithubServiceUnavailableError,
    GithubUsernameMissingError,
    get_cached_github,
    refresh_github,
)
from app.services.student_service import (
    CvEntryNotFoundError,
    InvalidReferenceError,
    InvalidSkillsError,
    ProfileNotFoundError,
    ProfileRequiredError,
    create_cv_entry,
    delete_cv_entry,
    get_student_profile,
    get_student_skills,
    list_cv_entries,
    replace_student_skills,
    update_cv_entry,
    upsert_student_profile,
)

router = APIRouter(prefix="/students", tags=["students"])
require_student = require_role(Role.STUDENT)


@router.get("/me/profile", response_model=StudentProfileResponse)
def read_my_profile(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> StudentProfile:
    try:
        return get_student_profile(db, current_user.id)
    except ProfileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc


@router.put("/me/profile", response_model=StudentProfileResponse)
def upsert_my_profile(
    data: StudentProfileUpsertRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> StudentProfile:
    try:
        return upsert_student_profile(db, current_user.id, data)
    except InvalidReferenceError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc


@router.get("/me/skills", response_model=list[SkillResponse])
def read_my_skills(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> list[Skill]:
    try:
        return get_student_skills(db, current_user.id)
    except ProfileRequiredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


@router.put("/me/skills", response_model=list[SkillResponse])
def update_my_skills(
    data: SkillsUpdateRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> list[Skill]:
    try:
        return replace_student_skills(db, current_user.id, data.skills)
    except ProfileRequiredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except InvalidSkillsError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc


@router.get("/me/cv", response_model=list[CvEntryResponse])
def read_my_cv(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> list[CvEntry]:
    try:
        return list_cv_entries(db, current_user.id)
    except ProfileRequiredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


@router.post(
    "/me/cv",
    response_model=CvEntryResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_my_cv_entry(
    data: CvEntryWriteRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> CvEntry:
    try:
        return create_cv_entry(db, current_user.id, data)
    except ProfileRequiredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


@router.put("/me/cv/{entry_id}", response_model=CvEntryResponse)
def edit_my_cv_entry(
    entry_id: int,
    data: CvEntryWriteRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> CvEntry:
    try:
        return update_cv_entry(db, current_user.id, entry_id, data)
    except ProfileRequiredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except CvEntryNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc


@router.delete(
    "/me/cv/{entry_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
def remove_my_cv_entry(
    entry_id: int,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> Response:
    try:
        delete_cv_entry(db, current_user.id, entry_id)
    except ProfileRequiredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except CvEntryNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/me/github/refresh", response_model=GithubProfileResponse)
def refresh_my_github(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
    client: httpx.Client = Depends(get_http_client),
) -> GithubProfileResponse:
    try:
        profile = get_student_profile(db, current_user.id)
    except ProfileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Student profile must be created first",
        ) from exc

    try:
        data = refresh_github(db, profile, client)
    except GithubUsernameMissingError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except GithubProfileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except GithubServiceUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    return GithubProfileResponse(**data)


@router.get("/me/github", response_model=GithubProfileResponse)
def read_my_github(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> GithubProfileResponse:
    try:
        profile = get_student_profile(db, current_user.id)
    except ProfileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Student profile must be created first",
        ) from exc

    try:
        data = get_cached_github(db, profile)
    except GithubUsernameMissingError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc
    except GithubCacheNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    return GithubProfileResponse(**data)
