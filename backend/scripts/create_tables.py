"""
Create the NetraDB_* DynamoDB tables.

Works against whatever the backend's settings point to:
  - Real AWS DynamoDB   (AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY set)
  - DynamoDB Local      (DYNAMODB_ENDPOINT_URL set, e.g. http://localhost:8001)

Run from the backend/ directory:
    python -m scripts.create_tables

Idempotent: tables that already exist are skipped.
"""
from app.database.dynamodb import get_dynamo_client
from app.config import get_settings

# table_name -> partition key attribute (all string keys, no sort keys in Phase 1/2)
TABLES = {
    "DYNAMODB_ATTENDANCE_TABLE": "id",
    "DYNAMODB_TRUST_TABLE": "log_id",
    "DYNAMODB_EMPLOYEE_TABLE": "employee_id",
    "DYNAMODB_DEVICE_TABLE": "device_id",
    "DYNAMODB_AUDIT_TABLE": "audit_id",
    "DYNAMODB_FRAUD_TABLE": "flag_id",
    "DYNAMODB_PROFILE_TABLE": "employee_id",
}


def main() -> None:
    settings = get_settings()
    resource = get_dynamo_client()._resource

    target = settings.DYNAMODB_ENDPOINT_URL or f"AWS {settings.AWS_REGION}"
    print(f"Creating tables against: {target}\n")

    for setting_attr, pk in TABLES.items():
        table_name = getattr(settings, setting_attr)
        try:
            resource.create_table(
                TableName=table_name,
                KeySchema=[{"AttributeName": pk, "KeyType": "HASH"}],
                AttributeDefinitions=[{"AttributeName": pk, "AttributeType": "S"}],
                BillingMode="PAY_PER_REQUEST",
            )
            print(f"  created  {table_name} (PK: {pk})")
        except resource.meta.client.exceptions.ResourceInUseException:
            print(f"  exists   {table_name} (skipped)")

    print("\nDone.")


if __name__ == "__main__":
    main()
