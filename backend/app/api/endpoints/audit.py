from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_current_active_user
from app.services.audit import AuditService
from app.schemas.audit import AuditLogPaginatedResponse, AuditSummaryResponse
from app.models.user import User

router = APIRouter()

@router.get("/", response_model=AuditLogPaginatedResponse)
def get_audit_logs(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Retrieve audit logs for the authenticated user.
    """
    logs, total = AuditService.get_user_logs(db, current_user.id, skip, limit)
    import math
    return {
        "items": logs,
        "total": total,
        "page": (skip // limit) + 1,
        "page_size": limit,
        "pages": max(1, math.ceil(total / limit))
    }

@router.get("/summary", response_model=AuditSummaryResponse)
def get_audit_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Retrieve a summary of audit logs for the authenticated user.
    """
    summary = AuditService.get_user_summary(db, current_user.id)
    return summary
