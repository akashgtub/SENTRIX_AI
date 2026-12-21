from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.security import require_investigator_or_admin
from app.services.correlation_engine import build_correlation_graph

router = APIRouter(prefix="/api/correlation", tags=["correlation"])


@router.get("/graph")
def get_correlation_graph(
    indicator_type: Optional[str] = Query(default=None),
    min_confidence: float = Query(default=0.0, ge=0.0, le=1.0),
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    return build_correlation_graph(
        db,
        current_user=current_user,
        indicator_type=indicator_type,
        min_confidence=min_confidence,
    )
