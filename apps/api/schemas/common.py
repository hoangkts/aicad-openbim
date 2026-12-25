from typing import Any, Dict, Generic, List, Optional, TypeVar
from pydantic import BaseModel

T = TypeVar("T")

class ErrorDetail(BaseModel):
    code: str
    message: str
    details: Optional[Any] = None
    action: Optional[str] = None

class ApiResponse(BaseModel, Generic[T]):
    ok: bool
    data: Optional[T] = None
    meta: Optional[Dict[str, Any]] = None
    warnings: Optional[List[str]] = None
    error: Optional[ErrorDetail] = None
    traceId: str
