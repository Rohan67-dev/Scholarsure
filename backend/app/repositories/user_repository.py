"""User, refresh token, and email OTP data access repository."""

from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import desc, select, update
from sqlalchemy.orm import Session

from app.models.email_otp import EmailOTP
from app.models.refresh_token import RefreshToken
from app.models.user import User


class UserRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, user_id: UUID) -> User | None:
        return self.db.get(User, user_id)

    def get_by_email(self, email: str) -> User | None:
        stmt = select(User).where(User.email == email)
        return self.db.scalar(stmt)

    def create(self, user: User) -> User:
        self.db.add(user)
        self.db.flush()
        return user

    def save_refresh_token(self, token: RefreshToken) -> RefreshToken:
        self.db.add(token)
        self.db.flush()
        return token

    def get_refresh_token_by_hash(self, token_hash: str) -> RefreshToken | None:
        stmt = select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        return self.db.scalar(stmt)

    def revoke_all_refresh_tokens(self, user_id: UUID) -> None:
        now = datetime.now(timezone.utc)
        stmt = (
            update(RefreshToken)
            .where(RefreshToken.user_id == user_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=now)
        )
        self.db.execute(stmt)

    def create_email_otp(self, otp: EmailOTP) -> EmailOTP:
        self.db.add(otp)
        self.db.flush()
        return otp

    def get_latest_otp(self, user_id: UUID, purpose: str) -> EmailOTP | None:
        stmt = (
            select(EmailOTP)
            .where(EmailOTP.user_id == user_id, EmailOTP.purpose == purpose)
            .order_by(desc(EmailOTP.created_at))
            .limit(1)
        )
        return self.db.scalar(stmt)

    def invalidate_pending_otps(self, user_id: UUID, purpose: str) -> None:
        now = datetime.now(timezone.utc)
        stmt = (
            update(EmailOTP)
            .where(
                EmailOTP.user_id == user_id,
                EmailOTP.purpose == purpose,
                EmailOTP.consumed_at.is_(None),
            )
            .values(consumed_at=now)
        )
        self.db.execute(stmt)

