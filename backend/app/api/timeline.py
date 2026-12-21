from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.security import require_investigator_or_admin
from app.services.timeline_service import build_forensics_timeline

router = APIRouter(prefix="/api/timeline", tags=["timeline"])


@router.get("/events")
def get_timeline_events(
    category: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    order: str = Query(default="desc", pattern="^(asc|desc)$"),
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    return build_forensics_timeline(
        db,
        current_user=current_user,
        category=category,
        severity=severity,
        order=order,
    )
