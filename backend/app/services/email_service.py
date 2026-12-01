"""Email provider abstraction with Mock (dev/test) and SMTP implementations."""

import smtplib
from abc import ABC, abstractmethod
from dataclasses import dataclass
from email.message import EmailMessage

from app.core.config import get_settings
from app.core.logging import get_logger


logger = get_logger(__name__)


@dataclass
class SentEmail:
    recipient: str
    subject: str
    purpose: str
    body_text: str


class EmailProvider(ABC):
    """Abstract interface for sending transactional emails."""

    @abstractmethod
    def send_otp_email(self, recipient: str, full_name: str, otp: str, purpose: str, expire_minutes: int) -> None:
        """Send an OTP verification or password-reset email."""


class MockEmailProvider(EmailProvider):
    """In-memory mock email provider for development and automated tests.

    Note: Never logs OTP values; stores delivered messages in an in-memory outbox
    accessible only inside test/dev code.
    """

    def __init__(self) -> None:
        self.outbox: list[SentEmail] = []

    def send_otp_email(self, recipient: str, full_name: str, otp: str, purpose: str, expire_minutes: int) -> None:
        subject = (
            "Verify your ScholarSure email"
            if purpose == "verify_email"
            else "Reset your ScholarSure password"
        )
        body = (
            f"Hello {full_name},\n\n"
            f"Your one-time verification code is: {otp}\n"
            f"This code expires in {expire_minutes} minutes.\n\n"
            "If you did not request this, please ignore this message."
        )
        self.outbox.append(SentEmail(recipient=recipient, subject=subject, purpose=purpose, body_text=body))
        logger.info("Mock email queued", extra={"user_id": recipient})


class SMTPEmailProvider(EmailProvider):
    """Production SMTP email provider."""

    def send_otp_email(self, recipient: str, full_name: str, otp: str, purpose: str, expire_minutes: int) -> None:
        settings = get_settings()
        if not settings.SMTP_HOST:
            raise RuntimeError("SMTP_HOST must be configured when EMAIL_PROVIDER=smtp")

        subject = (
            "Verify your ScholarSure email"
            if purpose == "verify_email"
            else "Reset your ScholarSure password"
        )
        msg = EmailMessage()
        msg["From"] = settings.EMAIL_FROM
        msg["To"] = recipient
        msg["Subject"] = subject
        msg.set_content(
            f"Hello {full_name},\n\n"
            f"Your ScholarSure one-time verification code is: {otp}\n"
            f"It expires in {expire_minutes} minutes.\n"
        )

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            if settings.SMTP_USERNAME and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.send_message(msg)
        logger.info("SMTP OTP email dispatched")


_mock_provider_singleton = MockEmailProvider()


def get_email_provider() -> EmailProvider:
    settings = get_settings()
    if settings.EMAIL_PROVIDER == "smtp":
        return SMTPEmailProvider()
    return _mock_provider_singleton

