from fastapi import APIRouter

from app.schemas import HealthResponse
from app.config import get_settings


router = APIRouter(tags=["Diagnostics"])


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint for monitoring and load balancers."""
    settings = get_settings()
    return HealthResponse(
        status="ok",
        message="NETRA AI Backend is online.",
        version=settings.APP_VERSION,
        environment=settings.ENVIRONMENT,
    )
