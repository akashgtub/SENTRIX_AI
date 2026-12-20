import json
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, WorkflowRun
from app.orchestration.supervisor import run_coordinated_investigation
from app.security import require_investigator_or_admin
from app.services.pdf_report import generate_investigation_pdf

router = APIRouter(prefix="/api/investigations", tags=["investigation-analysis"])


class AnalyzeRequest(BaseModel):
    text: str = Field(default="")


def _get_latest_run(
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


@router.post("/{investigation_id}/analyze", status_code=201)
def analyze_investigation(
    investigation_id: str,
    payload: AnalyzeRequest,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    run = run_coordinated_investigation(
        db,
        investigation_id=investigation_id,
        user_id=current_user.id,
        organization=current_user.organization,
        text=payload.text,
    )
    return {
        "workflow_id": run.workflow_id,
        "investigation_id": run.investigation_id,
        "execution_status": run.execution_status,
        "current_step": run.current_step,
        "error_details": run.error_details,
        "state": json.loads(run.state_json),
    }


@router.get("/{investigation_id}/analysis")
def get_analysis(
    investigation_id: str,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    run = _get_latest_run(investigation_id, current_user, db)
    return json.loads(run.state_json)


@router.get("/{investigation_id}/evidence")
def get_evidence(
    investigation_id: str,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    run = _get_latest_run(investigation_id, current_user, db)
    state = json.loads(run.state_json)
    return state.get("reconciled_evidence", {})


@router.get("/{investigation_id}/correlations")
def get_correlations(
    investigation_id: str,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    run = _get_latest_run(investigation_id, current_user, db)
    state = json.loads(run.state_json)
    return state.get("correlations", {})


@router.get("/{investigation_id}/report")
def get_report(
    investigation_id: str,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    run = _get_latest_run(investigation_id, current_user, db)
    state = json.loads(run.state_json)
    return state.get("report", {})


@router.get("/{investigation_id}/report/pdf")
def export_report_pdf(
    investigation_id: str,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    run = _get_latest_run(investigation_id, current_user, db)
    state = json.loads(run.state_json)
    pdf_bytes = generate_investigation_pdf(investigation_id, state)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{investigation_id}_report.pdf"'
        },
    )
