from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.agents.registry import agent_registry
from app.database import get_db
from app.models import AgentExecution, Investigation, User
from app.providers.manager import provider_manager
from app.security import require_investigator_or_admin

router = APIRouter(prefix="/api/agents", tags=["agents"])


class AgentExecuteRequest(BaseModel):
    input_data: Dict[str, Any] = Field(default_factory=dict)


@router.get("")
def list_agents(_: User = Depends(require_investigator_or_admin)):
    return agent_registry.list_metadata()


@router.get("/health")
def agents_health(_: User = Depends(require_investigator_or_admin)):
    return agent_registry.health()


@router.get("/providers/health")
def providers_health(_: User = Depends(require_investigator_or_admin)):
    return provider_manager.health()


@router.get("/executions")
def list_agent_executions(
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    q = db.query(AgentExecution).join(Investigation)
    if current_user.role != "ADMIN":
        q = q.filter(Investigation.assigned_to_id == current_user.id)
    rows = q.order_by(AgentExecution.id.desc()).limit(100).all()
    return [
        {
            "id": r.id,
            "investigation_id": r.investigation_id,
            "agent_name": r.agent_name,
            "status": r.status,
            "confidence": r.confidence,
            "error": r.error,
        }
        for r in rows
    ]


@router.get("/executions/{execution_id}")
def get_agent_execution(
    execution_id: int,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    row = db.query(AgentExecution).filter(AgentExecution.id == execution_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Execution record not found.")
    inv = db.query(Investigation).filter(Investigation.id == row.investigation_id).first()
    if current_user.role != "ADMIN" and (not inv or inv.assigned_to_id != current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to access this execution.")
    return {
        "id": row.id,
        "investigation_id": row.investigation_id,
        "agent_name": row.agent_name,
        "status": row.status,
        "execution_result": row.execution_result,
        "confidence": row.confidence,
        "error": row.error,
    }


@router.get("/{agent_id}")
def get_agent(agent_id: str, _: User = Depends(require_investigator_or_admin)):
    agent = agent_registry.get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found.")
    return {
        "agent_id": agent.agent_id,
        "name": agent.name,
        "description": agent.description,
        "version": agent.version,
    }


@router.post("/{agent_id}/execute")
def execute_agent(
    agent_id: str,
    payload: AgentExecuteRequest,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    agent = agent_registry.get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found.")
    result = agent.execute(
        payload.input_data,
        db=db,
        context={
            "user_id": current_user.id,
            "organization": current_user.organization,
        },
    )
    return result.model_dump()
