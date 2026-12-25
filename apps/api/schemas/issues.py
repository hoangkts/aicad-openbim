from typing import Optional, List, Dict, Any
from pydantic import BaseModel
from enum import Enum
from datetime import datetime

class IssueStatus(str, Enum):
    OPEN = "OPEN"
    ASSIGNED = "ASSIGNED"
    IN_PROGRESS = "IN_PROGRESS"
    RESOLVED = "RESOLVED"
    VERIFIED = "VERIFIED"
    CLOSED = "CLOSED"

class IssuePriority(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class Viewpoint(BaseModel):
    camera_position: Dict[str, float]
    camera_direction: Dict[str, float]
    selected_elements: List[str]

class IssueBase(BaseModel):
    title: str
    description: Optional[str] = None
    status: IssueStatus = IssueStatus.OPEN
    priority: IssuePriority = IssuePriority.MEDIUM
    model_version_id: str
    rule_id: Optional[str] = None
    assigned_to: Optional[str] = None
    global_id: Optional[str] = None
    viewpoint: Optional[Viewpoint] = None

class IssueCreate(IssueBase):
    pass

class Issue(IssueBase):
    id: str
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True
