"""Authentication, session token, and OTP business logic."""

from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.constants import AccountStatus
from app.core.exceptions import (
    AppException,
    AuthenticationError,
    ConflictError,
    PermissionDeniedError,
    RateLimitError,
    ValidationAppError,
)
from app.core.logging import get_logger
from app.core.security import (
    create_access_token,
    generate_otp,
    generate_refresh_token,
    hash_otp,
    hash_password,
    hash_token,
    validate_password_strength,
    verify_otp_hash,
    verify_password,
)
from app.models.email_otp import EmailOTP
from app.models.refresh_token import RefreshToken
from app.models.student_profile import StudentProfile
from app.models.user import User
from app.repositories.profile_repository import ProfileRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import (
    AuthTokensData,
    AuthUserSummary,
    ForgotPasswordRequest,
    LoginRequest,
    RefreshTokenRequest,
    RegisterRequest,
    ResendOTPRequest,
    ResetPasswordRequest,
    VerifyEmailRequest,
)
from app.services.email_service import EmailProvider, get_email_provider


logger = get_logger(__name__)


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


class AuthService:
    def __init__(self, db: Session, email_provider: EmailProvider | None = None) -> None:
        self.db = db
        self.settings = get_settings()
        self.user_repo = UserRepository(db)
        self.profile_repo = ProfileRepository(db)
        self.email_provider = email_provider or get_email_provider()

    def _issue_tokens(self, user: User) -> AuthTokensData:
        access_token, _ = create_access_token(str(user.id), user.email)
        raw_refresh = generate_refresh_token()
        refresh_record = RefreshToken(
            user_id=user.id,
            token_hash=hash_token(raw_refresh),
            expires_at=datetime.now(timezone.utc)
            + timedelta(days=self.settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS),
        )
        self.user_repo.save_refresh_token(refresh_record)
        return AuthTokensData(
            access_token=access_token,
            refresh_token=raw_refresh,
            token_type="bearer",
            expires_in=self.settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            user=AuthUserSummary(
                id=user.id,
                full_name=user.full_name,
                email=user.email,
                phone=user.phone,
                email_verified=user.email_verified,
                account_status=user.account_status,
                created_at=user.created_at,
            ),
        )

    def _create_and_send_otp(self, user: User, purpose: str, enforce_cooldown: bool = True) -> None:
        latest = self.user_repo.get_latest_otp(user.id, purpose)
        now = datetime.now(timezone.utc)
        if enforce_cooldown and latest is not None and latest.consumed_at is None:
            elapsed = (now - _as_utc(latest.created_at)).total_seconds()
            if elapsed < self.settings.OTP_RESEND_COOLDOWN_SECONDS:
                wait_seconds = int(self.settings.OTP_RESEND_COOLDOWN_SECONDS - elapsed) + 1
                raise RateLimitError(
                    f"Please wait {wait_seconds} seconds before requesting another verification code."
                )

        self.user_repo.invalidate_pending_otps(user.id, purpose)
        otp = generate_otp(6)
        otp_record = EmailOTP(
            user_id=user.id,
            purpose=purpose,
            otp_hash=hash_otp(str(user.id), purpose, otp),
            expires_at=now + timedelta(minutes=self.settings.OTP_EXPIRE_MINUTES),
            max_attempts=self.settings.OTP_MAX_ATTEMPTS,
        )
        self.user_repo.create_email_otp(otp_record)
        self.email_provider.send_otp_email(
            recipient=user.email,
            full_name=user.full_name,
            otp=otp,
            purpose=purpose,
            expire_minutes=self.settings.OTP_EXPIRE_MINUTES,
        )

    def register(self, payload: RegisterRequest) -> AuthTokensData:
        validate_password_strength(payload.password)

        existing = self.user_repo.get_by_email(payload.email)
        if existing is not None:
            raise ConflictError(
                message="An account with this email address already exists.",
                code="EMAIL_ALREADY_REGISTERED",
                field="email",
            )

        user = User(
            full_name=payload.full_name,
            email=payload.email,
            phone=payload.phone,
            password_hash=hash_password(payload.password),
            email_verified=False,
            account_status=AccountStatus.ACTIVE.value,
        )
        self.user_repo.create(user)

        profile = StudentProfile(user_id=user.id, state="Maharashtra")
        self.profile_repo.create(profile)

        self._create_and_send_otp(user, purpose="verify_email", enforce_cooldown=False)
        tokens = self._issue_tokens(user)
        self.db.commit()
        self.db.refresh(user)
        logger.info("User registered", extra={"user_id": str(user.id)})
        return tokens

    def login(self, payload: LoginRequest) -> AuthTokensData:
        user = self.user_repo.get_by_email(payload.email)
        if user is None or not verify_password(payload.password, user.password_hash):
            raise AuthenticationError(
                message="Invalid email or password.",
                code="INVALID_CREDENTIALS",
            )
        if user.account_status != AccountStatus.ACTIVE.value:
            raise PermissionDeniedError(
                message="Your account is currently inactive or suspended.",
                code="ACCOUNT_INACTIVE",
            )
        tokens = self._issue_tokens(user)
        self.db.commit()
        logger.info("User logged in", extra={"user_id": str(user.id)})
        return tokens

    def refresh_access_token(self, payload: RefreshTokenRequest) -> AuthTokensData:
        token_record = self.user_repo.get_refresh_token_by_hash(hash_token(payload.refresh_token))
        if token_record is None or token_record.revoked_at is not None:
            raise AuthenticationError(
                message="Invalid or revoked refresh token.",
                code="INVALID_REFRESH_TOKEN",
            )
        if _as_utc(token_record.expires_at) <= datetime.now(timezone.utc):
            raise AuthenticationError(
                message="Refresh token has expired.",
                code="REFRESH_TOKEN_EXPIRED",
            )

        user = self.user_repo.get_by_id(token_record.user_id)
        if user is None or user.account_status != AccountStatus.ACTIVE.value:
            raise AuthenticationError(
                message="User account unavailable.",
                code="USER_UNAVAILABLE",
            )

        # Rotate refresh token
        token_record.revoked_at = datetime.now(timezone.utc)
        tokens = self._issue_tokens(user)
        self.db.commit()
        return tokens

    def logout(self, user: User, refresh_token: str | None = None) -> None:
        if refresh_token:
            token_record = self.user_repo.get_refresh_token_by_hash(hash_token(refresh_token))
            if token_record is not None and token_record.user_id == user.id:
                token_record.revoked_at = datetime.now(timezone.utc)
        else:
            self.user_repo.revoke_all_refresh_tokens(user.id)
        self.db.commit()
        logger.info("User logged out", extra={"user_id": str(user.id)})

    def _validate_otp(self, user: User, purpose: str, otp: str) -> EmailOTP:
        otp_record = self.user_repo.get_latest_otp(user.id, purpose)
        if otp_record is None or otp_record.consumed_at is not None:
            raise ValidationAppError(
                message="No active verification code found. Please request a new one.",
                code="OTP_NOT_FOUND",
                field="otp",
            )
        if _as_utc(otp_record.expires_at) <= datetime.now(timezone.utc):
            raise ValidationAppError(
                message="Verification code has expired. Please request a new one.",
                code="OTP_EXPIRED",
                field="otp",
            )
        if otp_record.attempts >= otp_record.max_attempts:
            raise AppException(
                message="Maximum OTP verification attempts exceeded. Please request a new code.",
                status_code=429,
                code="OTP_MAX_ATTEMPTS_EXCEEDED",
                field="otp",
            )

        otp_record.attempts += 1
        if not verify_otp_hash(str(user.id), purpose, otp, otp_record.otp_hash):
            self.db.commit()
            raise ValidationAppError(
                message="Invalid verification code.",
                code="INVALID_OTP",
                field="otp",
            )

        otp_record.consumed_at = datetime.now(timezone.utc)
        return otp_record

    def verify_email(self, payload: VerifyEmailRequest) -> AuthUserSummary:
        user = self.user_repo.get_by_email(payload.email)
        if user is None:
            raise ValidationAppError(
                message="Invalid verification code or email.",
                code="INVALID_OTP",
                field="otp",
            )
        self._validate_otp(user, "verify_email", payload.otp)
        user.email_verified = True
        self.db.commit()
        self.db.refresh(user)
        logger.info("Email verified", extra={"user_id": str(user.id)})
        return AuthUserSummary(
            id=user.id,
            full_name=user.full_name,
            email=user.email,
            phone=user.phone,
            email_verified=user.email_verified,
            account_status=user.account_status,
            created_at=user.created_at,
        )

    def resend_otp(self, payload: ResendOTPRequest) -> None:
        user = self.user_repo.get_by_email(payload.email)
        if user is None:
            # Do not reveal account existence
            return
        if payload.purpose == "verify_email" and user.email_verified:
            raise AppException(
                message="Email address is already verified.",
                status_code=400,
                code="ALREADY_VERIFIED",
                field="email",
            )
        self._create_and_send_otp(user, purpose=payload.purpose, enforce_cooldown=True)
        self.db.commit()

    def forgot_password(self, payload: ForgotPasswordRequest) -> None:
        user = self.user_repo.get_by_email(payload.email)
        if user is None:
            return
        self._create_and_send_otp(user, purpose="reset_password", enforce_cooldown=True)
        self.db.commit()

    def reset_password(self, payload: ResetPasswordRequest) -> None:
        validate_password_strength(payload.new_password)
        user = self.user_repo.get_by_email(payload.email)
        if user is None:
            raise ValidationAppError(
                message="Invalid reset code or email.",
                code="INVALID_OTP",
                field="otp",
            )
        self._validate_otp(user, "reset_password", payload.otp)
        user.password_hash = hash_password(payload.new_password)
        self.user_repo.revoke_all_refresh_tokens(user.id)
        self.db.commit()
        logger.info("Password reset completed", extra={"user_id": str(user.id)})

