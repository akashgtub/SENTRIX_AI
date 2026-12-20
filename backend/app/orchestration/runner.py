import json
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from sqlalchemy.orm import Session

from app.models import WorkflowRun
from app.orchestration.graph import build_orchestration_graph
from app.orchestration.state import OrchestrationState


def run_workflow(
    db: Session,
    *,
    investigation_id: str,
    user_id: int,
    organization: Optional[str],
    input_data: Dict[str, Any],
) -> WorkflowRun:
    workflow_id = f"WF-{uuid.uuid4().hex[:12].upper()}"
    initial_state: OrchestrationState = {
        "workflow_id": workflow_id,
        "investigation_id": investigation_id,
        "user_id": user_id,
        "organization": organization,
        "input_data": input_data,
        "collected_intelligence": [],
        "processed_data": {},
        "analysis_results": {},
        "identified_indicators": [],
        "execution_status": "RUNNING",
        "current_step": "START",
        "error_details": None,
        "timestamps": {"START": datetime.now(timezone.utc).isoformat()},
        "node_logs": [],
    }

    graph = build_orchestration_graph()
    config = {"configurable": {"thread_id": workflow_id}}
    final_state = graph.invoke(initial_state, config=config)

    record = WorkflowRun(
        workflow_id=workflow_id,
        investigation_id=investigation_id,
        user_id=user_id,
        organization=organization,
        execution_status=final_state.get("execution_status", "FAILED"),
        current_step=final_state.get("current_step", "END"),
        error_details=final_state.get("error_details"),
        state_json=json.dumps(final_state),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record
