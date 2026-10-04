import json
from datetime import datetime, timezone
from typing import Optional, Dict, Any

from fastapi import Request
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.audit import AuditLog

class AuditService:
    @staticmethod
    def get_client_ip(request: Request) -> Optional[str]:
        if not request:
            return None
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            return forwarded.split(",")[0].strip()
        return request.client.host if request.client else None

    @staticmethod
    def get_user_agent(request: Request) -> Optional[str]:
        if not request:
            return None
        return request.headers.get("User-Agent")

    @classmethod
    def log_action(
        cls,
        db: Session,
        user_id: int,
        action: str,
        status: str,
        request: Optional[Request] = None,
        details: Optional[Dict[str, Any]] = None
    ) -> AuditLog:
        """
        Create a new audit log entry securely.
        
        Args:
            db: Database session
            user_id: The ID of the user performing the action
            action: The action being performed (e.g., 'LOGIN', 'ENCODE')
            status: 'SUCCESS' or 'FAILURE'
            request: The FastAPI request object (to extract IP and User-Agent)
            details: Additional safe metadata (no sensitive data)
        """
        ip_address = cls.get_client_ip(request) if request else None
        user_agent = cls.get_user_agent(request) if request else None
        
        log_entry = AuditLog(
            user_id=user_id,
            action=action,
            status=status,
            ip_address=ip_address,
            user_agent=user_agent,
            details=json.dumps(details) if details else None
        )
        
        db.add(log_entry)
        db.commit()
        db.refresh(log_entry)
        return log_entry
        
    @staticmethod
    def get_user_logs(
        db: Session,
        user_id: int,
        skip: int = 0,
        limit: int = 20
    ):
        """Retrieve paginated audit logs for a specific user."""
        query = db.query(AuditLog).filter(AuditLog.user_id == user_id).order_by(AuditLog.timestamp.desc())
        total = query.count()
        logs = query.offset(skip).limit(limit).all()
        return logs, total
        
    @staticmethod
    def get_user_summary(db: Session, user_id: int) -> Dict[str, int]:
        """Get summary statistics for a user's operations."""
        status_counts = db.query(
            AuditLog.status, 
            func.count(AuditLog.id)
        ).filter(
            AuditLog.user_id == user_id
        ).group_by(
            AuditLog.status
        ).all()
        
        action_counts = db.query(
            AuditLog.action,
            func.count(AuditLog.id)
        ).filter(
            AuditLog.user_id == user_id,
            AuditLog.status == "SUCCESS"
        ).group_by(
            AuditLog.action
        ).all()
        
        action_dict = {action: count for action, count in action_counts}
        
        total = 0
        successful = 0
        failed = 0
        
        for status, count in status_counts:
            total += count
            if status == "SUCCESS":
                successful = count
            elif status == "FAILURE":
                failed = count
                
        return {
            "total_operations": total,
            "successful_operations": successful,
            "failed_operations": failed,
            "images_encoded": action_dict.get("ENCODE", 0),
            "images_decoded": action_dict.get("DECODE", 0),
            "images_analyzed": action_dict.get("ANALYZE", 0)
        }
