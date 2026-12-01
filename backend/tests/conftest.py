"""Pytest fixtures for ScholarSure backend unit and API integration tests."""

import os
import tempfile
from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

# Configure test environment before importing app modules
_TEMP_DIR = tempfile.mkdtemp(prefix="scholarsure_test_")
_TEST_DB_PATH = Path(_TEMP_DIR) / "test_scholarsure.db"
_TEST_DB_URL = f"sqlite:///{_TEST_DB_PATH.as_posix()}"

os.environ["ENVIRONMENT"] = "test"
os.environ["DATABASE_URL"] = _TEST_DB_URL
os.environ["UPLOAD_DIR"] = str(Path(_TEMP_DIR) / "uploads")
os.environ["EMAIL_PROVIDER"] = "mock"
os.environ["OCR_PROVIDER"] = "mock"
os.environ["AI_PROVIDER"] = "none"
os.environ["RATE_LIMIT_ENABLED"] = "true"
os.environ["JWT_SECRET_KEY"] = "test-jwt-secret-key-at-least-32-characters-long"
os.environ["OTP_SECRET_KEY"] = "test-otp-secret-key-at-least-32-characters-long"

from app.core.config import get_settings  # noqa: E402
from app.core.rate_limit import rate_limiter  # noqa: E402
from app.db import database as db_module  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.seed import seed_demo_schemes  # noqa: E402
import app.models  # noqa: E402, F401
from app import main as main_module  # noqa: E402
from app.services.email_service import MockEmailProvider, get_email_provider  # noqa: E402

get_settings.cache_clear()

test_engine = create_engine(
    _TEST_DB_URL,
    connect_args={"check_same_thread": False},
)
TestSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine, class_=Session)

db_module.engine = test_engine
db_module.SessionLocal = TestSessionLocal
main_module.SessionLocal = TestSessionLocal
app = main_module.app


def override_get_db() -> Generator[Session, None, None]:
    db = TestSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[db_module.get_db] = override_get_db


@pytest.fixture(autouse=True)
def reset_database_and_state() -> Generator[None, None, None]:
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    with TestSessionLocal() as db:
        seed_demo_schemes(db)
    rate_limiter.reset()
    provider = get_email_provider()
    if isinstance(provider, MockEmailProvider):
        provider.outbox.clear()
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    with TestSessionLocal() as session:
        yield session


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
    with TestClient(app) as test_client:
        yield test_client
