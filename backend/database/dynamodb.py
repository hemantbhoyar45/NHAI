import boto3
from boto3.dynamodb.conditions import Attr
from typing import List, Dict, Any, Optional
import os
import uuid
from datetime import datetime
import logging

# Ensure unified stdout tracking
logger = logging.getLogger(__name__)

# Initialize robust DynamoDB Object targeting active environment regions natively (Default: Mumbai)
dynamodb = boto3.resource(
    'dynamodb', 
    region_name=os.getenv('AWS_REGION', 'ap-south-1')
)

# Reference standard deployment table nomenclature
ATTENDANCE_TABLE_NAME = os.getenv('DYNAMODB_TABLENAME', 'NetraDB_AttendanceLogs')

def insert_attendance(payload: Dict[str, Any]) -> str:
    """
    Processes single or batch biometric mappings pushing attributes safely into AWS DynamoDB architectures.
    """
    try:
        table = dynamodb.Table(ATTENDANCE_TABLE_NAME)
        
        # Inject standard UUIDs mapping primary ID keys securely if unavailable
        tracking_id = payload.get('id', str(uuid.uuid4()))
        
        item = {
            'id': str(tracking_id),
            'emp_id': payload.get('emp_id', 'UNKNOWN'),
            'timestamp': payload.get('timestamp', datetime.utcnow().isoformat()),
            'location': payload.get('location', 'N/A'),
            'trust_risk': payload.get('trust_risk', 'Low'),
            'cloud_sync_time': datetime.utcnow().isoformat()
        }
        
        table.put_item(Item=item)
        logger.info(f"[DynamoDB] Successfully mapped payload ID {item['id']} actively onto remote tables.")
        return item['id']
        
    except Exception as error_msg:
        logger.error(f"[DynamoDB] FATAL transmission interruption during PutItem: {str(error_msg)}")
        raise error_msg

def fetch_attendance(emp_id: Optional[str] = None, limit: int = 50) -> List[Dict[str, Any]]:
    """
    Retrieves explicitly filtered telemetry logs mapping securely to requested parameters.
    """
    try:
        table = dynamodb.Table(ATTENDANCE_TABLE_NAME)
        
        # Note for MVP: Scans implemented over GSI query constraints for Hackathon simplicity
        if emp_id:
            logger.info(f"[DynamoDB] Analyzing tables filtering directly over ID: {emp_id}")
            response = table.scan(
                FilterExpression=Attr('emp_id').eq(emp_id),
                Limit=limit
            )
        else:
            logger.info(f"[DynamoDB] Pulling global telemetry un-filtered (Limit: {limit})")
            response = table.scan(Limit=limit)
            
        items = response.get('Items', [])
        logger.info(f"[DynamoDB] Cloud analysis resolved capturing {len(items)} total artifacts natively.")
        
        return items
        
    except Exception as error_msg:
        logger.error(f"[DynamoDB] Error extracting telemetry logs: {str(error_msg)}")
        raise error_msg
