"""
NETRA AI Backend — Application Entry Point

Run with:
    uvicorn main:app --reload
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.utils import logger
from app.api import api_v1_router
from app.exception_handlers import register_exception_handlers

def create_app() -> FastAPI:
    """Application factory — builds and configures the FastAPI instance."""
    settings = get_settings()

    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description="Backend infrastructure for NETRA AI — biometric attendance, liveness verification, and trust scoring.",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    # ── CORS ──
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ── Exception Handlers ──
    register_exception_handlers(app)

    # ── Routers ──
    app.include_router(api_v1_router)

    # ── Lifecycle Events ──
    @app.on_event("startup")
    async def on_startup():
        logger.info(f"[STARTUP] {settings.APP_NAME} v{settings.APP_VERSION} starting in [{settings.ENVIRONMENT}] mode")
        logger.info(f"[CORS] Allowed origins: {settings.cors_origins}")

    @app.on_event("shutdown")
    async def on_shutdown():
        logger.info("[SHUTDOWN] Application shutting down")

    return app


# Uvicorn entry point
app = create_app()
