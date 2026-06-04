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
        self._resource = boto3.resource(
            "dynamodb",
            region_name=settings.AWS_REGION,
        )
        self._attendance_table_name = settings.DYNAMODB_ATTENDANCE_TABLE
        self._trust_table_name = settings.DYNAMODB_TRUST_TABLE
        self._employee_table_name = settings.DYNAMODB_EMPLOYEE_TABLE
        self._device_table_name = settings.DYNAMODB_DEVICE_TABLE
        self._audit_table_name = settings.DYNAMODB_AUDIT_TABLE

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


# Singleton instance — lazily created in dependency injection
_client: Optional[DynamoDBClient] = None


def get_dynamo_client() -> DynamoDBClient:
    """FastAPI dependency that returns a shared DynamoDB client."""
    global _client
    if _client is None:
        _client = DynamoDBClient()
    return _client
