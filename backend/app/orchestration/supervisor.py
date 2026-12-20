import json
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.agents.registry import agent_registry
from app.models import WorkflowRun
from app.orchestration.evidence import EvidenceFinding, reconcile_evidence


def run_coordinated_investigation(
    db: Session,
    *,
    investigation_id: str,
    user_id: int,
    organization: Optional[str],
    text: str,
) -> WorkflowRun:
    workflow_id = f"WF-{uuid.uuid4().hex[:12].upper()}"
    timestamps: Dict[str, str] = {"START": datetime.now(timezone.utc).isoformat()}
    node_logs: List[Dict[str, Any]] = []
    failed_agents: List[str] = []
    findings: List[EvidenceFinding] = []

    if len(text.strip()) < 10:
        err = "Input validation failed: complaint text must be at least 10 characters."
        state = {
            "workflow_id": workflow_id,
            "investigation_id": investigation_id,
            "execution_status": "FAILED",
            "current_step": "INPUT_VALIDATION",
            "error_details": err,
            "node_logs": [{"step": "INPUT_VALIDATION", "status": "FAILED", "message": err}],
            "timestamps": timestamps,
        }
        rec = WorkflowRun(
            workflow_id=workflow_id,
            investigation_id=investigation_id,
            user_id=user_id,
            organization=organization,
            execution_status="FAILED",
            current_step="INPUT_VALIDATION",
            error_details=err,
            state_json=json.dumps(state),
        )
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return rec

    # Stage 1: Complaint Intelligence Agent
    cmp_agent = agent_registry.get("complaint_agent")
    cmp_res = cmp_agent.execute({"text": text}, db=db)
    timestamps["STAGE_1_COMPLAINT"] = datetime.now(timezone.utc).isoformat()
    node_logs.append({"step": "COMPLAINT_AGENT", "status": cmp_res.status, "duration_ms": cmp_res.duration_ms})
    if cmp_res.status == "failed":
        failed_agents.append("complaint_agent")

    indicators = cmp_res.output.get("extracted_indicators", [])
    for idx, ind in enumerate(indicators):
        findings.append(
            EvidenceFinding(
                finding_id=f"F-CMP-{idx+1}",
                investigation_id=investigation_id,
                source_agent="complaint_agent",
                evidence_type=ind.get("type", "Indicator"),
                evidence_value=ind.get("value", ""),
                source_reference=investigation_id,
                verification_status="VERIFIED",
                confidence_score=0.9,
                explanation="Deterministically extracted from complaint text.",
            )
        )

    # Stage 2: Parallel Intelligence Collection (conditional routing)
    urls = [i["value"] for i in indicators if i.get("type") == "URL"]
    has_ip_or_dom = any(i.get("type") in ("IP", "Domain") for i in indicators)
    context = {
        "investigation_id": investigation_id,
        "user_id": user_id,
        "organization": organization,
        "identified_indicators": indicators,
    }

    url_out: Dict[str, Any] = {}
    threat_out: Dict[str, Any] = {}
    hist_out: Dict[str, Any] = {}

    def _run_url():
        return agent_registry.get("url_intelligence_agent").execute({"urls": urls}, context=context)

    def _run_threat():
        return agent_registry.get("threat_intelligence_agent").execute({"indicators": indicators}, context=context)

    def _run_hist():
        # Historical agent uses SQLAlchemy session; run safely
        return agent_registry.get("historical_intelligence_agent").execute(
            {"indicators": indicators}, db=db, context=context
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        fut_url = pool.submit(_run_url) if urls else None
        fut_threat = pool.submit(_run_threat) if has_ip_or_dom else None
        hist_res = _run_hist()

        if fut_url:
            url_res = fut_url.result()
            node_logs.append({"step": "URL_INTELLIGENCE_AGENT", "status": url_res.status, "duration_ms": url_res.duration_ms})
            if url_res.status == "failed":
                failed_agents.append("url_intelligence_agent")
            else:
                url_out = url_res.output
                for idx, a in enumerate(url_out.get("url_analyses", [])):
                    findings.append(
                        EvidenceFinding(
                            finding_id=f"F-URL-{idx+1}",
                            investigation_id=investigation_id,
                            source_agent="url_intelligence_agent",
                            evidence_type="URL",
                            evidence_value=a.get("url", ""),
                            source_reference="URLHeuristicParser",
                            verification_status="HEURISTIC",
                            confidence_score=0.75,
                            explanation=f"Risk level: {a.get('risk_level')}. Flags: {', '.join(a.get('risk_flags', [])) or 'None'}.",
                        )
                    )

        if fut_threat:
            threat_res = fut_threat.result()
            node_logs.append({"step": "THREAT_INTELLIGENCE_AGENT", "status": threat_res.status, "duration_ms": threat_res.duration_ms})
            if threat_res.status == "failed":
                failed_agents.append("threat_intelligence_agent")
            else:
                threat_out = threat_res.output

        node_logs.append({"step": "HISTORICAL_INTELLIGENCE_AGENT", "status": hist_res.status, "duration_ms": hist_res.duration_ms})
        if hist_res.status == "failed":
            failed_agents.append("historical_intelligence_agent")
        else:
            hist_out = hist_res.output

    timestamps["STAGE_2_PARALLEL_COLLECTION"] = datetime.now(timezone.utc).isoformat()

    # Stage 3: Correlation Agent
    corr_res = agent_registry.get("correlation_agent").execute(
        {
            "investigation_id": investigation_id,
            "indicators": indicators,
            "historical_matches": hist_out.get("matches", []),
        },
        context=context,
    )
    node_logs.append({"step": "CORRELATION_AGENT", "status": corr_res.status, "duration_ms": corr_res.duration_ms})
    if corr_res.status == "failed":
        failed_agents.append("correlation_agent")

    # Stage 4: Evidence Reconciliation
    reconciled = reconcile_evidence(findings)
    timestamps["STAGE_4_RECONCILIATION"] = datetime.now(timezone.utc).isoformat()

    # Stage 5: Intelligence Report Agent
    rpt_res = agent_registry.get("intelligence_report_agent").execute(
        {
            "complaint_output": cmp_res.output,
            "url_output": url_out,
            "threat_output": threat_out,
            "historical_output": hist_out,
            "correlation_output": corr_res.output,
            "failed_agents": failed_agents,
            "evidence_refs": [f["finding_id"] for f in reconciled["reconciled_findings"]],
        },
        context=context,
    )
    node_logs.append({"step": "INTELLIGENCE_REPORT_AGENT", "status": rpt_res.status, "duration_ms": rpt_res.duration_ms})
    timestamps["END"] = datetime.now(timezone.utc).isoformat()

    final_state = {
        "workflow_id": workflow_id,
        "investigation_id": investigation_id,
        "execution_status": "COMPLETED",
        "current_step": "RESULT_AGGREGATION",
        "identified_indicators": indicators,
        "reconciled_evidence": reconciled,
        "correlations": corr_res.output,
        "report": rpt_res.output.get("report", {}),
        "failed_agents": failed_agents,
        "node_logs": node_logs,
        "timestamps": timestamps,
    }

    rec = WorkflowRun(
        workflow_id=workflow_id,
        investigation_id=investigation_id,
        user_id=user_id,
        organization=organization,
        execution_status="COMPLETED",
        current_step="RESULT_AGGREGATION",
        error_details=None,
        state_json=json.dumps(final_state),
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec
