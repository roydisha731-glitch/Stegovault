"""Audit logging service for recording security and steganography operations."""

import json
import logging
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import Request
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.rate_limit import get_client_ip as _trusted_client_ip
from app.models.audit import AuditLog

logger = logging.getLogger("stegovault.audit")

MAX_IP_ADDRESS_LEN = 45
MAX_USER_AGENT_LEN = 255


class AuditService:
    @staticmethod
    def get_client_ip(request: Optional[Request]) -> Optional[str]:
        """Extract client IP via the centralized proxy-aware helper (truncated to 45 chars)."""
        if not request:
            return None
        ip = _trusted_client_ip(request)
        return ip[:MAX_IP_ADDRESS_LEN] if ip else None

    @staticmethod
    def get_user_agent(request: Optional[Request]) -> Optional[str]:
        """Extract User-Agent header safely truncated to column length (255 chars)."""
        if not request:
            return None
        ua = request.headers.get("User-Agent")
        if not ua:
            return None
        return ua[:MAX_USER_AGENT_LEN]

    @classmethod
    def log_action(
        cls,
        db: Session,
        user_id: Optional[str],
        action: str,
        status: str,
        request: Optional[Request] = None,
        details: Optional[Dict[str, Any]] = None,
    ) -> Optional[AuditLog]:
        """Create a new audit log entry securely and resiliently.

        Truncates untrusted header fields to prevent PostgreSQL varchar overflow
        errors and rolls back cleanly if audit persistence fails so the primary
        user operation is never broken by an auxiliary logging failure.
        """
        ip_address = cls.get_client_ip(request) if request else None
        user_agent = cls.get_user_agent(request) if request else None
        now_utc = datetime.now(timezone.utc)

        log_entry = AuditLog(
            user_id=user_id,
            action=(action or "UNKNOWN")[:50],
            status=(status or "UNKNOWN")[:20],
            timestamp=now_utc,
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps(details) if details else None,
        )

        try:
            db.add(log_entry)
            db.commit()
            db.refresh(log_entry)
            return log_entry
        except Exception as err:
            db.rollback()
            logger.warning("Failed to persist audit log entry (%s): %s", action, type(err).__name__)
            return None

    @staticmethod
    def get_user_logs(
        db: Session,
        user_id: str,
        skip: int = 0,
        limit: int = 20,
    ):
        """Retrieve paginated audit logs for a specific user, ordered chronologically newest first."""
        query = (
            db.query(AuditLog)
            .filter(AuditLog.user_id == user_id)
            .order_by(AuditLog.timestamp.desc(), AuditLog.id.desc())
        )
        total = query.count()
        logs = query.offset(skip).limit(limit).all()
        return logs, total

    @staticmethod
    def get_user_summary(db: Session, user_id: str) -> Dict[str, int]:
        """Get summary statistics for a user's operations."""
        status_counts = (
            db.query(AuditLog.status, func.count(AuditLog.id))
            .filter(AuditLog.user_id == user_id)
            .group_by(AuditLog.status)
            .all()
        )

        action_counts = (
            db.query(AuditLog.action, func.count(AuditLog.id))
            .filter(
                AuditLog.user_id == user_id,
                AuditLog.status == "SUCCESS",
            )
            .group_by(AuditLog.action)
            .all()
        )

        action_dict = {action: count for action, count in action_counts}

        total = 0
        successful = 0
        failed = 0

        for log_status, count in status_counts:
            total += count
            if log_status == "SUCCESS":
                successful = count
            elif log_status == "FAILURE":
                failed = count

        return {
            "total_operations": total,
            "successful_operations": successful,
            "failed_operations": failed,
            "images_encoded": action_dict.get("ENCODE", 0),
            "images_decoded": action_dict.get("DECODE", 0),
            "images_analyzed": action_dict.get("ANALYZE", 0),
        }
