"""
Helpers for moving Python values in and out of DynamoDB.

boto3's resource API rejects Python `float` (it requires `Decimal`) on writes,
and returns `Decimal` on reads — which Pydantic v2 then serializes as a JSON
*string*. These two helpers normalize both directions.
"""
from decimal import Decimal
import json
from typing import Any


def to_dynamo(obj: Any) -> Any:
    """Recursively convert floats to Decimal for a DynamoDB write.
    Uses a JSON round-trip so nested dicts/lists are handled; `default=str`
    safely stringifies any stray non-JSON types (datetime, enum)."""
    return json.loads(json.dumps(obj, default=str), parse_float=Decimal)


def from_dynamo(obj: Any) -> Any:
    """Recursively convert DynamoDB Decimals back to int/float so the value
    serializes to a JSON number rather than a string."""
    if isinstance(obj, list):
        return [from_dynamo(v) for v in obj]
    if isinstance(obj, dict):
        return {k: from_dynamo(v) for k, v in obj.items()}
    if isinstance(obj, Decimal):
        return int(obj) if obj % 1 == 0 else float(obj)
    return obj
