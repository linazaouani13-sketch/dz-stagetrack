from dataclasses import dataclass
from typing import Any, Callable

from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.enums import Role
from app.models.user import User


class InvalidGoogleTokenError(Exception):
    """Raised when a Google ID token is invalid, expired, or unverified."""


class AccountNotFoundError(Exception):
    """Raised when no account exists for a Google identity and no role was provided."""


@dataclass(frozen=True)
class GoogleIdentity:
    sub: str
    email: str
    email_verified: bool
    given_name: str | None = None
    family_name: str | None = None


def verify_google_credential(
    credential: str,
    client_id: str,
    verifier: Callable[[str, str], dict[str, Any]] | None = None,
) -> GoogleIdentity:
    try:
        if verifier is None:
            payload = id_token.verify_oauth2_token(
                credential,
                google_requests.Request(),
                client_id,
            )
        else:
            payload = verifier(credential, client_id)
    except Exception as exc:
        raise InvalidGoogleTokenError("Jeton Google invalide.") from exc

    if not isinstance(payload, dict):
        raise InvalidGoogleTokenError("Jeton Google invalide.")

    sub = str(payload.get("sub") or "").strip()
    email = str(payload.get("email") or "").strip().lower()
    email_verified = payload.get("email_verified") is True

    if not sub or not email or not email_verified:
        raise InvalidGoogleTokenError("Jeton Google invalide.")

    return GoogleIdentity(
        sub=sub,
        email=email,
        email_verified=email_verified,
        given_name=payload.get("given_name"),
        family_name=payload.get("family_name"),
    )


def login_with_google(
    db: Session,
    identity: GoogleIdentity,
    role: Role | None = None,
) -> User:
    existing_by_google = db.scalar(select(User).where(User.google_id == identity.sub))
    if existing_by_google is not None:
        return existing_by_google

    normalized_email = identity.email.strip().lower()
    existing_by_email = db.scalar(select(User).where(User.email == normalized_email))
    if existing_by_email is not None:
        existing_by_email.google_id = identity.sub
        db.commit()
        db.refresh(existing_by_email)
        return existing_by_email

    if role is None:
        raise AccountNotFoundError(
            "Aucun compte associé à cet e-mail. "
            "Créez un compte en choisissant votre profil."
        )

    if role not in (Role.STUDENT, Role.COMPANY):
        raise ValueError("Unsupported role")

    user = User(
        email=normalized_email,
        password_hash=None,
        google_id=identity.sub,
        role=role,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise InvalidGoogleTokenError("Conflit lors de la création du compte.") from exc

    db.refresh(user)
    return user
