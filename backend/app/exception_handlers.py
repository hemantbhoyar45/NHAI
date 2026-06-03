"""
Global exception handlers registered on the FastAPI app.
Catches both custom AppExceptions and unhandled errors,
returning consistent JSON error responses.
"""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.utils import logger
from app.utils.exceptions import AppException


def register_exception_handlers(app: FastAPI) -> None:
    """Attach all global exception handlers to the app instance."""

    @app.exception_handler(AppException)
    async def app_exception_handler(request: Request, exc: AppException):
        logger.error(f"AppException [{exc.error_code}]: {exc.detail}")
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "detail": exc.detail,
                "error_code": exc.error_code,
            },
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception):
        logger.error(f"Unhandled exception: {type(exc).__name__}: {exc}")
        return JSONResponse(
            status_code=500,
            content={
                "detail": "An unexpected internal server error occurred.",
                "error_code": "INTERNAL_ERROR",
            },
        )
