"""Pydantic schemas for audit log entries and historical metrics."""

from datetime import datetime
from typing import Any, Dict, List, Optional
import json
from pydantic import BaseModel, ConfigDict, field_validator


class AuditLogResponse(BaseModel):
    """Safe public representation of an audit log entry."""
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: Optional[str] = None
    action: str
    status: str
    timestamp: datetime
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    details: Optional[Dict[str, Any]] = None

    @field_validator("timestamp", mode="after")
    @classmethod
    def ensure_utc(cls, v: datetime) -> datetime:
        """Ensure timestamp is timezone-aware UTC for unambiguous ISO-8601 serialization."""
        if v.tzinfo is None:
            from datetime import timezone
            return v.replace(tzinfo=timezone.utc)
        from datetime import timezone
        return v.astimezone(timezone.utc)

    @field_validator("details", mode="before")
    @classmethod
    def parse_details_json(cls, v: Any) -> Optional[Dict[str, Any]]:
        """Parse raw JSON text details string into a dictionary if needed."""
        if isinstance(v, str):
            try:
                return json.loads(v)
            except Exception:
                return {"raw": v}
        return v


class AuditLogPaginatedResponse(BaseModel):
    """Paginated collection of audit log entries for history views."""
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    pages: int


class AuditSummaryResponse(BaseModel):
    """Real operation statistics for the authenticated user."""
    total_operations: int
    successful_operations: int
    failed_operations: int
    images_encoded: int
    images_decoded: int
    images_analyzed: int
