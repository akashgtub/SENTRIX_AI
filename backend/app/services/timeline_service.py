from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.models import (
    ChainOfCustodyEvent,
    Complaint,
    DigitalIndicator,
    EvidenceItem,
    User,
    WorkflowRun,
)


def build_forensics_timeline(
    db: Session,
    *,
    current_user: User,
    category: Optional[str] = None,
    severity: Optional[str] = None,
    order: str = "desc",
) -> List[Dict[str, Any]]:
    events: List[Dict[str, Any]] = []

    q_cmp = db.query(Complaint, User).join(User, Complaint.submitted_by_id == User.id)
    q_ev = db.query(EvidenceItem)
    q_wf = db.query(WorkflowRun)

    if current_user.role != "ADMIN":
        if current_user.organization:
            q_cmp = q_cmp.filter(User.organization == current_user.organization)
            q_ev = q_ev.filter(EvidenceItem.organization == current_user.organization)
            q_wf = q_wf.filter(WorkflowRun.organization == current_user.organization)
        else:
            q_cmp = q_cmp.filter(Complaint.submitted_by_id == current_user.id)
            q_ev = q_ev.filter(EvidenceItem.owner_id == current_user.id)
            q_wf = q_wf.filter(WorkflowRun.user_id == current_user.id)

    for cmp, submitter in q_cmp.all():
        events.append(
            {
                "id": f"TL-CMP-{cmp.id}",
                "timestamp": cmp.created_at.isoformat(),
                "category": "Complaint Submission",
                "severity": "Medium",
                "title": f"Complaint {cmp.id} Logged",
                "description": cmp.title,
                "source_attribution": "SENTRIX Intake",
                "actor": submitter.email,
                "evidence_ref": cmp.id,
                "observed": True,
            }
        )
        for ind in db.query(DigitalIndicator).filter(DigitalIndicator.complaint_id == cmp.id).all():
            events.append(
                {
                    "id": f"TL-IND-{ind.id}",
                    "timestamp": ind.created_at.isoformat(),
                    "category": "Indicator Discovery",
                    "severity": "Medium",
                    "title": f"{ind.indicator_type} Discovered: {ind.value}",
                    "description": f"Extracted from {cmp.id}",
                    "source_attribution": ind.source,
                    "actor": "Complaint Agent",
                    "evidence_ref": ind.evidence_ref,
                    "observed": True,
                }
            )

    for ev in q_ev.all():
        for ce in (
            db.query(ChainOfCustodyEvent)
            .filter(ChainOfCustodyEvent.evidence_id == ev.id)
            .all()
        ):
            sev = "High" if ce.notes and "TAMPER" in ce.notes else "Low"
            events.append(
                {
                    "id": f"TL-CUST-{ce.id}",
                    "timestamp": ce.created_at.isoformat(),
                    "category": f"Evidence {ce.action_type.title()}",
                    "severity": sev,
                    "title": f"Evidence {ev.id} — {ce.action_type}",
                    "description": ce.notes or "Chain of custody event",
                    "source_attribution": ev.source_attribution,
                    "actor": ce.actor_email,
                    "evidence_ref": ev.id,
                    "observed": True,
                }
            )

    for wf in q_wf.all():
        events.append(
            {
                "id": f"TL-WF-{wf.workflow_id}",
                "timestamp": wf.created_at.isoformat(),
                "category": "AI Agent Execution",
                "severity": "High" if wf.execution_status == "FAILED" else "Low",
                "title": f"Workflow {wf.workflow_id} ({wf.execution_status})",
                "description": f"Investigation {wf.investigation_id} — Stage: {wf.current_step}",
                "source_attribution": "LangGraph Orchestrator",
                "actor": "Multi-Agent Supervisor",
                "evidence_ref": wf.workflow_id,
                "observed": True,
            }
        )

    if category and category != "All":
        events = [e for e in events if e["category"] == category]
    if severity and severity != "All":
        events = [e for e in events if e["severity"] == severity]

    events.sort(key=lambda e: e["timestamp"], reverse=(order == "desc"))
    return events
