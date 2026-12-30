from typing import Any, Callable

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import create_access_token
from app.models.user import User
from app.schemas.auth import (
    GoogleLoginRequest,
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)
from app.services.auth_service import (
    EmailAlreadyRegisteredError,
    InvalidCredentialsError,
    authenticate_user,
    register_user,
)
from app.services.google_auth_service import (
    AccountNotFoundError,
    InvalidGoogleTokenError,
    login_with_google,
    verify_google_credential,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def get_google_verifier() -> Callable[[str, str], dict[str, Any]] | None:
    return None


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(data: RegisterRequest, db: Session = Depends(get_db)) -> User:
    try:
        return register_user(db, data)
    except EmailAlreadyRegisteredError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


@router.post("/login", response_model=TokenResponse, status_code=status.HTTP_200_OK)
def login(data: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    try:
        user = authenticate_user(db, str(data.email), data.password)
    except InvalidCredentialsError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    access_token = create_access_token(user_id=user.id, role=user.role)
    return TokenResponse(access_token=access_token)


@router.post("/google", response_model=TokenResponse, status_code=status.HTTP_200_OK)
def google_login(
    data: GoogleLoginRequest,
    db: Session = Depends(get_db),
    verifier: Callable[[str, str], dict[str, Any]] | None = Depends(
        get_google_verifier
    ),
) -> TokenResponse:
    settings = get_settings()
    if not settings.google_client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Connexion Google non configurée.",
        )

    try:
        identity = verify_google_credential(
            data.credential,
            settings.google_client_id,
            verifier=verifier,
        )
        user = login_with_google(db, identity, data.role)
    except InvalidGoogleTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Jeton Google invalide.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    except AccountNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

    access_token = create_access_token(user_id=user.id, role=user.role)
    return TokenResponse(access_token=access_token)


@router.get("/me", response_model=UserResponse, status_code=status.HTTP_200_OK)
def me(current_user: User = Depends(get_current_user)) -> User:
    return current_user
