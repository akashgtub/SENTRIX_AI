from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class EvidenceFinding(BaseModel):
    finding_id: str
    investigation_id: str
    source_agent: str
    evidence_type: str
    evidence_value: str
    source_reference: str
    observation_timestamp: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )
    verification_status: str = "HEURISTIC"  # VERIFIED | HEURISTIC | SIMULATED | UNVERIFIED
    confidence_score: float = 0.5
    explanation: str = ""
    supporting_evidence: List[str] = Field(default_factory=list)
    contradicting_evidence: List[str] = Field(default_factory=list)


def reconcile_evidence(findings: List[EvidenceFinding]) -> Dict[str, Any]:
    """
    Deduplicate findings by (evidence_type, normalized_value, source_reference),
    detect contradictory assessments, and compute bounded analytical confidence.
    """
    deduped: Dict[tuple, EvidenceFinding] = {}
    by_value: Dict[str, List[EvidenceFinding]] = {}

    for f in findings:
        norm_val = f.evidence_value.strip().lower()
        key = (f.evidence_type, norm_val, f.source_reference)
        if key not in deduped:
            deduped[key] = f
            by_value.setdefault(norm_val, []).append(f)

    contradictions: List[Dict[str, Any]] = []
    for val, group in by_value.items():
        statuses = {g.verification_status for g in group}
        explanations = " ".join(g.explanation.lower() for g in group)
        if ("clean" in explanations or "benign" in explanations) and (
            "malicious" in explanations or "suspicious" in explanations
        ):
            contradictions.append(
                {
                    "evidence_value": val,
                    "sources": [g.source_agent for g in group],
                    "note": "Conflicting assessments detected across sources; human review required.",
                }
            )
            for g in group:
                g.contradicting_evidence.append("Conflicting assessment in another source.")

    unique_findings = list(deduped.values())
    # Never blindly average or inflate from duplicates; cap heuristic confidence at 0.85
    if not unique_findings:
        overall_confidence = 0.0
    else:
        max_conf = max(f.confidence_score for f in unique_findings)
        overall_confidence = min(max_conf, 0.85) if not contradictions else min(max_conf, 0.55)

    return {
        "reconciled_findings": [f.model_dump() for f in unique_findings],
        "total_unique_findings": len(unique_findings),
        "duplicates_removed": len(findings) - len(unique_findings),
        "contradictions": contradictions,
        "overall_confidence": round(overall_confidence, 2),
    }
