# Database package
from app.database.dynamodb import DynamoDBClient, get_dynamo_client

__all__ = ["DynamoDBClient", "get_dynamo_client"]
