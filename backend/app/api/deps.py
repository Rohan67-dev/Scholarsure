"""Shared FastAPI dependencies for authentication and database access."""

from uuid import UUID

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.constants import AccountStatus
from app.core.exceptions import AuthenticationError, PermissionDeniedError
from app.core.security import decode_access_token
from app.db.database import get_db
from app.models.user import User
from app.repositories.user_repository import UserRepository


bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Validate Bearer JWT and return the authenticated active User."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise AuthenticationError(
            message="Missing or invalid Authorization Bearer header",
            code="UNAUTHORIZED",
        )

    payload = decode_access_token(credentials.credentials)
    try:
        user_id = UUID(str(payload["sub"]))
    except ValueError as exc:
        raise AuthenticationError(
            message="Invalid user identifier in token",
            code="INVALID_TOKEN",
        ) from exc

    user = UserRepository(db).get_by_id(user_id)
    if user is None:
        raise AuthenticationError(
            message="Authenticated user no longer exists",
            code="USER_NOT_FOUND",
        )
    if user.account_status != AccountStatus.ACTIVE.value:
        raise PermissionDeniedError(
            message="Account is inactive or suspended",
            code="ACCOUNT_INACTIVE",
        )
    return user

