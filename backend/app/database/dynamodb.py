import boto3
from boto3.dynamodb.conditions import Attr
from typing import List, Dict, Any, Optional
from datetime import datetime
import uuid

from app.config import get_settings
from app.utils import logger, DatabaseException


class DynamoDBClient:
    """
    Thin wrapper around boto3 DynamoDB resource.
    Instantiated once per settings configuration.
    """

    def __init__(self):
        settings = get_settings()

        # Build boto3 kwargs from settings. Only pass explicit credentials when
        # they are provided — otherwise fall back to boto3's default credential
        # chain (env vars, ~/.aws/credentials, or an IAM role in production).
        resource_kwargs: Dict[str, Any] = {"region_name": settings.AWS_REGION}

        if settings.AWS_ACCESS_KEY_ID and settings.AWS_SECRET_ACCESS_KEY:
            resource_kwargs["aws_access_key_id"] = settings.AWS_ACCESS_KEY_ID
            resource_kwargs["aws_secret_access_key"] = settings.AWS_SECRET_ACCESS_KEY
            if settings.AWS_SESSION_TOKEN:
                resource_kwargs["aws_session_token"] = settings.AWS_SESSION_TOKEN

        # Optional local DynamoDB endpoint for offline development.
        if settings.DYNAMODB_ENDPOINT_URL:
            resource_kwargs["endpoint_url"] = settings.DYNAMODB_ENDPOINT_URL
            # DynamoDB Local ignores the *value* of credentials but still
            # validates their format, rejecting placeholder strings like
            # "your_access_key_here". Force known-good dummies so local dev works
            # regardless of what (if anything) is in .env.
            resource_kwargs["aws_access_key_id"] = "local"
            resource_kwargs["aws_secret_access_key"] = "local"
            resource_kwargs.pop("aws_session_token", None)

        self._resource = boto3.resource("dynamodb", **resource_kwargs)
        self._attendance_table_name = settings.DYNAMODB_ATTENDANCE_TABLE
        self._trust_table_name = settings.DYNAMODB_TRUST_TABLE
        self._employee_table_name = settings.DYNAMODB_EMPLOYEE_TABLE
        self._device_table_name = settings.DYNAMODB_DEVICE_TABLE
        self._audit_table_name = settings.DYNAMODB_AUDIT_TABLE
        self._fraud_table_name = settings.DYNAMODB_FRAUD_TABLE
        self._profile_table_name = settings.DYNAMODB_PROFILE_TABLE

    @property
    def attendance_table(self):
        return self._resource.Table(self._attendance_table_name)

    @property
    def trust_table(self):
        return self._resource.Table(self._trust_table_name)

    @property
    def employee_table(self):
        return self._resource.Table(self._employee_table_name)

    @property
    def device_table(self):
        return self._resource.Table(self._device_table_name)

    @property
    def audit_table(self):
        return self._resource.Table(self._audit_table_name)

    @property
    def fraud_table(self):
        return self._resource.Table(self._fraud_table_name)

    @property
    def identity_profile_table(self):
        return self._resource.Table(self._profile_table_name)


# Singleton instance — lazily created in dependency injection
_client: Optional[DynamoDBClient] = None


def get_dynamo_client() -> DynamoDBClient:
    """FastAPI dependency that returns a shared DynamoDB client."""
    global _client
    if _client is None:
        _client = DynamoDBClient()
    return _client
