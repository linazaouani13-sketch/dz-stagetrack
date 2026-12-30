from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.models.user import User
from app.schemas.auth import RegisterRequest

INVALID_CREDENTIALS_MESSAGE = "Invalid email or password"


class EmailAlreadyRegisteredError(Exception):
    """Raised when attempting to register with an email that already exists."""


class InvalidCredentialsError(Exception):
    """Raised when login credentials are invalid."""


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def register_user(db: Session, data: RegisterRequest) -> User:
    normalized_email = _normalize_email(str(data.email))

    existing_user = db.scalar(select(User).where(User.email == normalized_email))
    if existing_user is not None:
        raise EmailAlreadyRegisteredError("Email is already registered")

    user = User(
        email=normalized_email,
        password_hash=hash_password(data.password),
        role=data.role,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise EmailAlreadyRegisteredError("Email is already registered") from exc

    db.refresh(user)
    return user


def authenticate_user(db: Session, email: str, password: str) -> User:
    normalized_email = _normalize_email(email)
    user = db.scalar(select(User).where(User.email == normalized_email))

    if (
        user is None
        or user.password_hash is None
        or not verify_password(password, user.password_hash)
    ):
        raise InvalidCredentialsError(INVALID_CREDENTIALS_MESSAGE)

    return user
