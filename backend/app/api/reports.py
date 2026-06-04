from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import FileResponse
from typing import Dict, Any, List
from pydantic import BaseModel
import uuid
import csv
import os
import tempfile
from app.repositories.attendance_repo import AttendanceRepository
from app.api.dependencies import get_attendance_repo

class ReportRequest(BaseModel):
    date_from: str
    date_to: str
    report_type: str

class ReportResponse(BaseModel):
    download_url: str
    status: str

router = APIRouter(prefix="/reports", tags=["Reports"])

# In-memory mapping of report_id to file path for local download (hackathon friendly)
_report_storage: Dict[str, str] = {}

@router.post("", response_model=ReportResponse)
async def generate_report(
    request: ReportRequest,
    repo: AttendanceRepository = Depends(get_attendance_repo)
):
    """
    Generate a real CSV report of attendance records.
    Returns a local download URL.
    """
    try:
        # 1. Fetch records (Scan for MVP, though normally would query by date)
        # Note: If no DynamoDB is connected, this relies on the mock implementation
        items = repo.fetch_all(limit=500)
        
        # 2. Generate CSV
        report_id = str(uuid.uuid4())
        fd, path = tempfile.mkstemp(suffix=".csv", prefix=f"{request.report_type}_")
        
        with os.fdopen(fd, 'w', newline='') as csvfile:
            writer = csv.writer(csvfile)
            # Header
            writer.writerow(['Record ID', 'Employee ID', 'Device ID', 'Timestamp', 'Lat', 'Lng', 'Trust Score', 'Sync Status'])
            
            for item in items:
                geo = item.get('geo', {})
                writer.writerow([
                    item.get('record_id', ''),
                    item.get('employee_id', ''),
                    item.get('device_id', ''),
                    item.get('timestamp', ''),
                    geo.get('lat', ''),
                    geo.get('lng', ''),
                    item.get('trust_score', ''),
                    item.get('sync_status', '')
                ])
                
        # 3. Store path for download endpoint
        _report_storage[report_id] = path
        
        # Generate local download URL (assumes backend runs on localhost:8000)
        # In a real cloud setup, this would be an S3 presigned URL
        download_url = f"/api/v1/reports/download/{report_id}"
        
        return ReportResponse(
            download_url=download_url,
            status="generated"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate report: {e}")

@router.get("/download/{report_id}")
async def download_report(report_id: str):
    """
    Download a previously generated report.
    """
    if report_id not in _report_storage:
        raise HTTPException(status_code=404, detail="Report not found or expired")
    
    file_path = _report_storage[report_id]
    return FileResponse(path=file_path, filename=f"report_{report_id}.csv", media_type='text/csv')
