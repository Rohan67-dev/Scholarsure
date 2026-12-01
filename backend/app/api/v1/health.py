"""Health check endpoints verifying application, database, and OCR readiness."""

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.database import check_database_connection, get_db
from app.processors.ocr_processor import get_ocr_provider
from app.schemas.common import error_response, success_response


router = APIRouter(prefix="/health", tags=["Health"])


@router.get("")
def health_check(db: Session = Depends(get_db)):
    settings = get_settings()
    db_ok = check_database_connection(db)
    ocr_ok = get_ocr_provider().is_available()

    overall_status = "healthy" if db_ok else "degraded"
    payload = {
        "status": overall_status,
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
        "database": "connected" if db_ok else "unavailable",
        "ocr": {
            "provider": settings.OCR_PROVIDER,
            "available": ocr_ok,
            "configured_language": settings.OCR_LANGUAGE,
        },
        "ai_provider": settings.AI_PROVIDER,
    }
    if not db_ok:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=error_response(
                "Service degraded: database connectivity check failed.",
                errors=[{"field": "database", "code": "DATABASE_UNAVAILABLE", "message": "Database unreachable"}],
            ),
        )
    return success_response("Service is healthy", payload)


@router.get("/database")
def database_health(db: Session = Depends(get_db)):
    db_ok = check_database_connection(db)
    if not db_ok:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=error_response(
                "Database connection failed",
                errors=[{"field": "database", "code": "DATABASE_UNAVAILABLE", "message": "Database unreachable"}],
            ),
        )
    return success_response("Database connection is healthy", {"database": "connected"})

