"""Authentication endpoints."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.rate_limit import enforce_auth_rate_limit
from app.db.database import get_db
from app.models.user import User
from app.schemas.auth import (
    AuthUserSummary,
    ForgotPasswordRequest,
    LoginRequest,
    LogoutRequest,
    RefreshTokenRequest,
    RegisterRequest,
    ResendOTPRequest,
    ResetPasswordRequest,
    VerifyEmailRequest,
)
from app.schemas.common import success_response
from app.services.auth_service import AuthService


router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(enforce_auth_rate_limit)],
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    tokens = AuthService(db).register(payload)
    return success_response(
        "Account registered successfully. Please check your email for the verification code.",
        tokens.model_dump(mode="json"),
    )


@router.post("/login", dependencies=[Depends(enforce_auth_rate_limit)])
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    tokens = AuthService(db).login(payload)
    return success_response("Login successful", tokens.model_dump(mode="json"))


@router.post("/refresh", dependencies=[Depends(enforce_auth_rate_limit)])
def refresh_token(payload: RefreshTokenRequest, db: Session = Depends(get_db)):
    tokens = AuthService(db).refresh_access_token(payload)
    return success_response("Access token refreshed", tokens.model_dump(mode="json"))


@router.post("/logout")
def logout(
    payload: LogoutRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    AuthService(db).logout(current_user, payload.refresh_token if payload else None)
    return success_response("Logged out successfully", None)


@router.post("/verify-email", dependencies=[Depends(enforce_auth_rate_limit)])
def verify_email(payload: VerifyEmailRequest, db: Session = Depends(get_db)):
    user_summary = AuthService(db).verify_email(payload)
    return success_response("Email verified successfully", user_summary.model_dump(mode="json"))


@router.post("/resend-otp", dependencies=[Depends(enforce_auth_rate_limit)])
def resend_otp(payload: ResendOTPRequest, db: Session = Depends(get_db)):
    AuthService(db).resend_otp(payload)
    return success_response(
        "If an eligible account exists, a new verification code has been sent.",
        None,
    )


@router.post("/forgot-password", dependencies=[Depends(enforce_auth_rate_limit)])
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    AuthService(db).forgot_password(payload)
    return success_response(
        "If an account with that email exists, a password reset code has been sent.",
        None,
    )


@router.post("/reset-password", dependencies=[Depends(enforce_auth_rate_limit)])
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    AuthService(db).reset_password(payload)
    return success_response("Password reset successfully. Please log in with your new password.", None)


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    summary = AuthUserSummary(
        id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        phone=current_user.phone,
        email_verified=current_user.email_verified,
        account_status=current_user.account_status,
        created_at=current_user.created_at,
    )
    return success_response("Authenticated user retrieved", summary.model_dump(mode="json"))

