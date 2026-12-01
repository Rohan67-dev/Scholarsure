"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Typed application settings."""

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    APP_NAME: str = "ScholarSure Backend"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: Literal["development", "test", "staging", "production"] = "development"
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"

    # Database
    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/scholarsure"
    DB_ECHO: bool = False

    # Security & JWT
    JWT_SECRET_KEY: str = "dev-insecure-secret-key-change-me-in-production-64chars"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    OTP_SECRET_KEY: str = "dev-insecure-otp-key-change-me-in-production"
    OTP_EXPIRE_MINUTES: int = 10
    OTP_MAX_ATTEMPTS: int = 5
    OTP_RESEND_COOLDOWN_SECONDS: int = 60

    # Storage
    STORAGE_BACKEND: Literal["local"] = "local"
    UPLOAD_DIR: str = str(BASE_DIR / "uploads")
    MAX_UPLOAD_SIZE_MB: int = 10
    MAX_PDF_PAGES: int = 15

    # CORS
    ALLOWED_ORIGINS: str = (
        "http://localhost:3000,http://localhost:5173,"
        "http://127.0.0.1:3000,http://127.0.0.1:5173"
    )

    # OCR
    OCR_PROVIDER: Literal["tesseract", "mock"] = "tesseract"
    OCR_LANGUAGE: str = "eng+mar"
    TESSERACT_PATH: str = ""
    OCR_CONFIDENCE_THRESHOLD: float = 60.0
    MIN_IMAGE_WIDTH: int = 400
    MIN_IMAGE_HEIGHT: int = 400

    # Email
    EMAIL_PROVIDER: Literal["mock", "smtp"] = "mock"
    EMAIL_FROM: str = "noreply@scholarsure.local"
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_USE_TLS: bool = True

    # AI Enhancement (optional)
    AI_PROVIDER: Literal["none", "openai_compatible"] = "none"
    AI_API_KEY: str = ""
    AI_BASE_URL: str = ""
    AI_MODEL: str = ""
    AI_TIMEOUT_SECONDS: int = 15

    # Rate Limiting
    RATE_LIMIT_ENABLED: bool = True
    AUTH_RATE_LIMIT_MAX_REQUESTS: int = 20
    AUTH_RATE_LIMIT_WINDOW_SECONDS: int = 60

    # Verification scoring weights (configurable)
    SCORE_MISSING_REQUIRED_DOC_PENALTY: float = 18.0
    SCORE_CRITICAL_ISSUE_PENALTY: float = 20.0
    SCORE_HIGH_ISSUE_PENALTY: float = 12.0
    SCORE_MEDIUM_ISSUE_PENALTY: float = 6.0
    SCORE_LOW_ISSUE_PENALTY: float = 2.0
    SCORE_EXPIRED_CERT_PENALTY: float = 15.0
    SCORE_LOW_OCR_PENALTY: float = 8.0
    SCORE_LOW_QUALITY_PENALTY: float = 8.0

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        """Normalize postgres:// URLs (e.g., from Neon) for SQLAlchemy 2.x."""
        if isinstance(value, str) and value.startswith("postgres://"):
            return "postgresql+psycopg2://" + value[len("postgres://") :]
        return value

    @property
    def allowed_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",") if origin.strip()]

    @property
    def max_upload_size_bytes(self) -> int:
        return self.MAX_UPLOAD_SIZE_MB * 1024 * 1024

    @property
    def upload_path(self) -> Path:
        path = Path(self.UPLOAD_DIR)
        if not path.is_absolute():
            path = (BASE_DIR / path).resolve()
        return path


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()

