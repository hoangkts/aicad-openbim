import uuid
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, HTTPException, Query
from apps.api.schemas.common import ApiResponse, ErrorDetail
from apps.api.schemas.issues import Issue, IssueStatus, IssuePriority

router = APIRouter(prefix="/issues", tags=["issues"])

# Mock database
MOCK_ISSUES = [
    Issue(
        id="issue-101",
        title="Wall intersection clash",
        description="Two walls are intersecting unexpectedly in the lobby.",
        status=IssueStatus.OPEN,
        priority=IssuePriority.HIGH,
        model_version_id="mv-001",
        rule_id="rule-clash-01",
        assigned_to="user-1",
        global_id="3fE_VqFjP2n8nN$P1vD0cT",
        viewpoint=None,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    ),
    Issue(
        id="issue-102",
        title="Missing Fire Rating",
        description="Door element is missing the required FireRating property.",
        status=IssueStatus.RESOLVED,
        priority=IssuePriority.MEDIUM,
        model_version_id="mv-001",
        rule_id="rule-prop-fire",
        assigned_to="user-2",
        global_id="1xO_A$mFP4V8zF$W7uY9bA",
        viewpoint=None,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
]

@router.get("", response_model=ApiResponse[List[Issue]])
async def get_issues(
    model_version_id: Optional[str] = Query(None, description="Filter by model version ID"),
    status: Optional[IssueStatus] = Query(None, description="Filter by status"),
    priority: Optional[IssuePriority] = Query(None, description="Filter by priority")
):
    trace_id = str(uuid.uuid4())
    
    filtered_issues = MOCK_ISSUES
    if model_version_id:
        filtered_issues = [i for i in filtered_issues if i.model_version_id == model_version_id]
    if status:
        filtered_issues = [i for i in filtered_issues if i.status == status]
    if priority:
        filtered_issues = [i for i in filtered_issues if i.priority == priority]
        
    return ApiResponse(
        ok=True,
        data=filtered_issues,
        meta={"total": len(filtered_issues)},
        traceId=trace_id
    )

@router.get("/{issue_id}", response_model=ApiResponse[Issue])
async def get_issue_by_id(issue_id: str):
    trace_id = str(uuid.uuid4())
    
    issue = next((i for i in MOCK_ISSUES if i.id == issue_id), None)
    
    if not issue:
        return ApiResponse(
            ok=False,
            error=ErrorDetail(code="ISSUE_NOT_FOUND", message=f"Issue with id {issue_id} not found"),
            traceId=trace_id
        )
        
    return ApiResponse(
        ok=True,
        data=issue,
        traceId=trace_id
    )
