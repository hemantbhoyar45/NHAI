from pydantic_settings import BaseSettings
from typing import List
from functools import lru_cache


class Settings(BaseSettings):
    """
    Centralized environment configuration loaded from .env file.
    All settings are validated at startup via Pydantic.
    """

    # Application
    APP_NAME: str = "NETRA AI Backend"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # CORS
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://localhost:8081,http://localhost:5173"

    # AWS
    AWS_REGION: str = "ap-south-1"
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_SESSION_TOKEN: str = ""
    # Optional: point to a local DynamoDB (e.g. http://localhost:8001) for offline dev.
    # Leave empty to use the real AWS DynamoDB service.
    DYNAMODB_ENDPOINT_URL: str = ""
    DYNAMODB_ATTENDANCE_TABLE: str = "NetraDB_AttendanceLogs"
    DYNAMODB_TRUST_TABLE: str = "NetraDB_TrustScores"
    DYNAMODB_EMPLOYEE_TABLE: str = "NetraDB_Employees"
    DYNAMODB_DEVICE_TABLE: str = "NetraDB_Devices"
    DYNAMODB_AUDIT_TABLE: str = "NetraDB_AuditLogs"
    DYNAMODB_FRAUD_TABLE: str = "NetraDB_FraudFlags"
    DYNAMODB_PROFILE_TABLE: str = "NetraDB_IdentityProfiles"

    # Security
    API_SECRET_KEY: str = "change_me_in_production_32char_min"

    @property
    def cors_origins(self) -> List[str]:
        """Parse comma-separated CORS origins into a list."""
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",")]

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": True,
    }


@lru_cache()
def get_settings() -> Settings:
    """Cached singleton for application settings."""
    return Settings()
