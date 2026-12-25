import os
import uuid
from fastapi import APIRouter, File, UploadFile, HTTPException
from typing import Dict, Any
from apps.api.schemas.common import ApiResponse, ErrorDetail

router = APIRouter(prefix="/models", tags=["models"])

UPLOAD_DIR = "/tmp/aicad_uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/upload", response_model=ApiResponse[Dict[str, Any]])
async def upload_model(file: UploadFile = File(...)):
    if not file.filename.lower().endswith('.ifc'):
        raise HTTPException(status_code=400, detail="Only .ifc files are allowed")
    
    trace_id = str(uuid.uuid4())
    file_id = str(uuid.uuid4())
    file_path = os.path.join(UPLOAD_DIR, f"{file_id}_{file.filename}")
    
    try:
        content = await file.read()
        with open(file_path, "wb") as f:
            f.write(content)
            
        # Trigger processing pipeline
        from apps.api.domain.processing import trigger_processing_pipeline
        trigger_processing_pipeline(file_path, file_id)
            
    except Exception as e:
        return ApiResponse(
            ok=False,
            error=ErrorDetail(code="UPLOAD_FAILED", message=str(e)),
            traceId=trace_id
        )
    
    return ApiResponse(
        ok=True,
        data={
            "file_id": file_id,
            "filename": file.filename,
            "status": "UPLOADED"
        },
        traceId=trace_id
    )
