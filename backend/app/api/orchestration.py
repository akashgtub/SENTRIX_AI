import json
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, WorkflowRun
from app.orchestration.runner import run_workflow
from app.security import require_investigator_or_admin

router = APIRouter(prefix="/api/orchestration", tags=["orchestration"])


class OrchestrationRunRequest(BaseModel):
    investigation_id: str = Field(min_length=2, max_length=64)
    text: str = Field(default="")
    simulate_collection_failure: bool = False


def _get_authorized_run(
    workflow_id: str, current_user: User, db: Session
) -> WorkflowRun:
    run = (
        db.query(WorkflowRun)
        .filter(WorkflowRun.workflow_id == workflow_id)
        .first()
    )
    if not run:
        raise HTTPException(status_code=404, detail="Workflow not found.")
    if current_user.role != "ADMIN" and run.user_id != current_user.id:
        raise HTTPException(
            status_code=403, detail="Not authorized to access this workflow."
        )
    return run


@router.post("/run", status_code=201)
def trigger_workflow(
    payload: OrchestrationRunRequest,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    run = run_workflow(
        db,
        investigation_id=payload.investigation_id,
        user_id=current_user.id,
        organization=current_user.organization,
        input_data={
            "text": payload.text,
            "simulate_collection_failure": payload.simulate_collection_failure,
        },
    )
    state = json.loads(run.state_json)
    return {
        "workflow_id": run.workflow_id,
        "investigation_id": run.investigation_id,
        "execution_status": run.execution_status,
        "current_step": run.current_step,
        "error_details": run.error_details,
        "state": state,
    }


@router.get("/runs")
def list_workflows(
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
) -> List[Dict[str, Any]]:
    q = db.query(WorkflowRun)
    if current_user.role != "ADMIN":
        q = q.filter(WorkflowRun.user_id == current_user.id)
    runs = q.order_by(WorkflowRun.created_at.desc()).limit(50).all()
    return [
        {
            "workflow_id": r.workflow_id,
            "investigation_id": r.investigation_id,
            "user_id": r.user_id,
            "execution_status": r.execution_status,
            "current_step": r.current_step,
            "error_details": r.error_details,
            "created_at": r.created_at.isoformat(),
        }
        for r in runs
    ]


@router.get("/{workflow_id}")
def get_workflow(
    workflow_id: str,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    run = _get_authorized_run(workflow_id, current_user, db)
    return {
        "workflow_id": run.workflow_id,
        "investigation_id": run.investigation_id,
        "execution_status": run.execution_status,
        "current_step": run.current_step,
        "error_details": run.error_details,
        "state": json.loads(run.state_json),
    }


@router.get("/{workflow_id}/status")
def get_workflow_status(
    workflow_id: str,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    run = _get_authorized_run(workflow_id, current_user, db)
    return {
        "workflow_id": run.workflow_id,
        "execution_status": run.execution_status,
        "current_step": run.current_step,
        "error_details": run.error_details,
    }


@router.get("/{workflow_id}/history")
def get_workflow_history(
    workflow_id: str,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    run = _get_authorized_run(workflow_id, current_user, db)
    state = json.loads(run.state_json)
    return {
        "workflow_id": run.workflow_id,
        "node_logs": state.get("node_logs", []),
        "timestamps": state.get("timestamps", {}),
    }
