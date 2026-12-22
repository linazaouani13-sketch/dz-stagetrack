from datetime import datetime, timedelta, timezone

import jwt
import pytest

from app.core.config import get_settings
from app.core.security import (
    ALGORITHM,
    InvalidTokenError,
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.models.enums import Role


def test_password_hash_differs_and_verifies() -> None:
    plain = "StrongPass123!"
    hashed = hash_password(plain)

    assert hashed != plain
    assert verify_password(plain, hashed) is True


def test_wrong_password_fails_verification() -> None:
    hashed = hash_password("StrongPass123!")

    assert verify_password("WrongPassword!", hashed) is False


def test_valid_token_decodes_expected_claims() -> None:
    token = create_access_token(user_id=42, role=Role.STUDENT)
    payload = decode_access_token(token)

    assert payload["sub"] == "42"
    assert payload["role"] == Role.STUDENT.value
    assert "iat" in payload
    assert "exp" in payload


def test_expired_token_is_rejected() -> None:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expired_payload = {
        "sub": "42",
        "role": Role.STUDENT.value,
        "iat": now - timedelta(minutes=10),
        "exp": now - timedelta(minutes=1),
    }
    expired_token = jwt.encode(
        expired_payload, settings.jwt_secret_key, algorithm=ALGORITHM
    )

    with pytest.raises(InvalidTokenError):
        decode_access_token(expired_token)


def test_tampered_token_is_rejected() -> None:
    token = create_access_token(user_id=42, role=Role.COMPANY)
    header, payload, signature = token.split(".")
    tampered_signature = signature[:-1] + ("A" if signature[-1] != "A" else "B")
    tampered_token = f"{header}.{payload}.{tampered_signature}"

    with pytest.raises(InvalidTokenError):
        decode_access_token(tampered_token)
