"""FastAPI application entry point with middleware, exception handlers, and lifespan."""

import time
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.router import api_v1_router
from app.core.config import get_settings
from app.core.exceptions import AppException
from app.core.logging import configure_logging, get_logger, request_id_ctx
from app.db.database import SessionLocal
from app.db.seed import seed_demo_schemes
from app.schemas.common import error_response, success_response


settings = get_settings()
configure_logging("DEBUG" if settings.DEBUG else "INFO")
logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.upload_path.mkdir(parents=True, exist_ok=True)
    try:
        with SessionLocal() as db:
            inserted = seed_demo_schemes(db)
            if inserted:
                logger.info("Seeded %d DEMO_RULES scholarship schemes", inserted)
    except Exception as exc:
        logger.warning("Startup seed skipped (DB may not be migrated yet): %s", type(exc).__name__)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "Independent pre-submission document and scholarship verification backend for "
        "Maharashtra students. Not an official Maharashtra Government or MahaDBT service."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
    expose_headers=["X-Request-ID", "Content-Disposition"],
)


@app.middleware("http")
async def request_context_middleware(request: Request, call_next):
    req_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
    token = request_id_ctx.set(req_id)
    start = time.perf_counter()
    try:
        response = await call_next(request)
    finally:
        duration_ms = round((time.perf_counter() - start) * 1000, 2)
        request_id_ctx.reset(token)
    response.headers["X-Request-ID"] = req_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    logger.info(
        "HTTP request completed",
        extra={
            "method": request.method,
            "path": request.url.path,
            "status_code": response.status_code,
            "duration_ms": duration_ms,
        },
    )
    return response


@app.exception_handler(AppException)
async def app_exception_handler(request: Request, exc: AppException):
    return JSONResponse(
        status_code=exc.status_code,
        content=error_response(exc.message, exc.errors),
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    formatted_errors = []
    for err in exc.errors():
        loc = [str(part) for part in err.get("loc", []) if part not in {"body", "query", "path"}]
        field = ".".join(loc) if loc else None
        formatted_errors.append(
            {
                "field": field,
                "code": "VALIDATION_ERROR",
                "message": err.get("msg", "Invalid input"),
            }
        )
    return JSONResponse(
        status_code=422,
        content=error_response("Validation failed", formatted_errors),
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content=error_response(
            str(exc.detail) if exc.detail else "HTTP error",
            [{"field": None, "code": f"HTTP_{exc.status_code}", "message": str(exc.detail)}],
        ),
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled server exception")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content=error_response(
            "An unexpected internal error occurred.",
            [{"field": None, "code": "INTERNAL_SERVER_ERROR", "message": "Internal server error"}],
        ),
    )


@app.get("/")
def root():
    return success_response(
        "ScholarSure Backend API",
        {
            "service": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "api_prefix": settings.API_V1_PREFIX,
            "docs_url": "/docs",
        },
    )


app.include_router(api_v1_router, prefix=settings.API_V1_PREFIX)
