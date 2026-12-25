import uuid
from fastapi import APIRouter
from typing import Dict, Any
from apps.api.schemas.common import ApiResponse

router = APIRouter(prefix="/elements", tags=["elements"])

@router.get("/{global_id}", response_model=ApiResponse[Dict[str, Any]])
def get_element(global_id: str):
    trace_id = str(uuid.uuid4())
    
    # Mock data as required for Phase 1
    mock_data = {
        "global_id": global_id,
        "name": "Mock Wall",
        "type": "IfcWall",
        "properties": {
            "LoadBearing": True,
            "FireRating": "2h"
        }
    }
    
    return ApiResponse(
        ok=True,
        data=mock_data,
        traceId=trace_id
    )
