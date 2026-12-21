import json
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AuditLog, FindingReview, User, WorkflowRun
from app.security import require_investigator_or_admin

router = APIRouter(prefix="/api/explainable", tags=["explainable-ai"])


class FindingReviewRequest(BaseModel):
    decision: str = Field(pattern="^(ACCEPTED|REJECTED|NEEDS_REVIEW)$")
    reason: str = Field(min_length=3, max_length=500)
    notes: Optional[str] = None


def _get_authorized_run(
    investigation_id: str, current_user: User, db: Session
) -> WorkflowRun:
    run = (
        db.query(WorkflowRun)
        .filter(WorkflowRun.investigation_id == investigation_id)
        .order_by(WorkflowRun.created_at.desc())
        .first()
    )
    if not run:
        raise HTTPException(
            status_code=404, detail="No analysis found for this investigation."
        )
    if current_user.role != "ADMIN" and run.user_id != current_user.id:
        raise HTTPException(
            status_code=403, detail="Not authorized to access this investigation."
        )
    return run


@router.get("/{investigation_id}/findings")
def get_explainable_findings(
    investigation_id: str,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    run = _get_authorized_run(investigation_id, current_user, db)
    state = json.loads(run.state_json)
    reconciled = state.get("reconciled_evidence", {})
    raw_findings = reconciled.get("reconciled_findings", [])

    reviews = (
        db.query(FindingReview)
        .filter(FindingReview.investigation_id == investigation_id)
        .order_by(FindingReview.created_at.desc())
        .all()
    )

    return {
        "investigation_id": investigation_id,
        "workflow_id": run.workflow_id,
        "overall_confidence": reconciled.get("overall_confidence", 0.0),
        "contradictions": reconciled.get("contradictions", []),
        "findings": raw_findings,
        "human_reviews": [
            {
                "id": r.id,
                "finding_id": r.finding_id,
                "reviewer_email": r.reviewer_email,
                "decision": r.decision,
                "reason": r.reason,
                "notes": r.notes,
                "created_at": r.created_at.isoformat(),
            }
            for r in reviews
        ],
    }


@router.post("/{investigation_id}/findings/{finding_id}/review", status_code=201)
def review_finding(
    investigation_id: str,
    finding_id: str,
    payload: FindingReviewRequest,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    _get_authorized_run(investigation_id, current_user, db)

    review = FindingReview(
        finding_id=finding_id,
        investigation_id=investigation_id,
        reviewer_id=current_user.id,
        reviewer_email=current_user.email,
        decision=payload.decision,
        reason=payload.reason,
        notes=payload.notes,
    )
    db.add(review)
    db.add(
        AuditLog(
            actor_email=current_user.email,
            actor_role=current_user.role,
            action="REVIEW_FINDING",
            target=f"{investigation_id}:{finding_id}",
            details=f"{payload.decision}: {payload.reason}",
        )
    )
    db.commit()
    db.refresh(review)
    return {
        "id": review.id,
        "finding_id": review.finding_id,
        "decision": review.decision,
        "reviewer_email": review.reviewer_email,
    }
