from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.models import Complaint, DigitalIndicator, EvidenceItem, User


def build_correlation_graph(
    db: Session,
    *,
    current_user: User,
    indicator_type: Optional[str] = None,
    min_confidence: float = 0.0,
) -> Dict[str, Any]:
    """
    Build an evidence-backed correlation graph from SQLite records
    while enforcing organization and owner isolation.
    """
    q_cmp = db.query(Complaint, User).join(User, Complaint.submitted_by_id == User.id)
    q_ev = db.query(EvidenceItem)

    if current_user.role != "ADMIN":
        if current_user.organization:
            q_cmp = q_cmp.filter(User.organization == current_user.organization)
            q_ev = q_ev.filter(EvidenceItem.organization == current_user.organization)
        else:
            q_cmp = q_cmp.filter(Complaint.submitted_by_id == current_user.id)
            q_ev = q_ev.filter(EvidenceItem.owner_id == current_user.id)

    complaints = q_cmp.all()
    evidence_items = q_ev.all()

    nodes: Dict[str, Dict[str, Any]] = {}
    edges: List[Dict[str, Any]] = []
    indicator_to_complaints: Dict[str, List[str]] = {}

    for cmp, _ in complaints:
        cmp_node_id = f"CMP:{cmp.id}"
        nodes[cmp_node_id] = {
            "id": cmp_node_id,
            "node_type": "Investigation",
            "label": f"{cmp.id}: {cmp.title}",
            "confidence_score": 1.0,
            "verification_status": "VERIFIED",
            "source_attribution": "SENTRIX Internal Case Archive",
            "evidence_ref": cmp.id,
        }

        inds = (
            db.query(DigitalIndicator)
            .filter(DigitalIndicator.complaint_id == cmp.id)
            .all()
        )
        for ind in inds:
            if indicator_type and indicator_type != "All" and ind.indicator_type != indicator_type:
                continue
            ind_node_id = f"IND:{ind.indicator_type}:{ind.normalized_value}"
            if ind_node_id not in nodes:
                nodes[ind_node_id] = {
                    "id": ind_node_id,
                    "node_type": ind.indicator_type,
                    "label": ind.value,
                    "confidence_score": 0.9,
                    "verification_status": "VERIFIED",
                    "source_attribution": ind.source,
                    "evidence_ref": ind.evidence_ref,
                }
            edges.append(
                {
                    "id": f"E:{cmp_node_id}->{ind_node_id}",
                    "source": cmp_node_id,
                    "target": ind_node_id,
                    "relationship_type": "contains",
                    "confidence_score": 0.9,
                    "verification_status": "VERIFIED",
                    "explanation": f"Indicator {ind.value} was extracted from {cmp.id}.",
                    "supporting_evidence": ind.evidence_ref,
                    "source_attribution": ind.source,
                }
            )
            indicator_to_complaints.setdefault(ind_node_id, []).append(cmp.id)

    # Evidence SHA-256 hash nodes
    for ev in evidence_items:
        if indicator_type and indicator_type not in ("All", "FileHash", "Evidence"):
            continue
        ev_node_id = f"EV:{ev.id}"
        nodes[ev_node_id] = {
            "id": ev_node_id,
            "node_type": "FileHash",
            "label": f"{ev.id} (SHA-256: {ev.sha256_hash[:12]}...)",
            "confidence_score": 1.0,
            "verification_status": "VERIFIED",
            "source_attribution": ev.source_attribution,
            "evidence_ref": ev.id,
        }

    # Shared indicator inferred relationships across complaints
    for ind_node_id, cmp_ids in indicator_to_complaints.items():
        unique_cmps = sorted(set(cmp_ids))
        if len(unique_cmps) > 1:
            for i in range(len(unique_cmps) - 1):
                src = f"CMP:{unique_cmps[i]}"
                tgt = f"CMP:{unique_cmps[i+1]}"
                edges.append(
                    {
                        "id": f"E:SHARED:{src}->{tgt}:{ind_node_id}",
                        "source": src,
                        "target": tgt,
                        "relationship_type": "shared_indicator",
                        "confidence_score": 0.7,
                        "verification_status": "INFERRED",
                        "explanation": f"Both {unique_cmps[i]} and {unique_cmps[i+1]} reference {ind_node_id}. Potential relationship only.",
                        "supporting_evidence": ind_node_id,
                        "source_attribution": "SENTRIX Correlation Engine",
                    }
                )

    filtered_edges = [e for e in edges if e["confidence_score"] >= min_confidence]
    return {
        "nodes": list(nodes.values()),
        "edges": filtered_edges,
        "total_nodes": len(nodes),
        "total_edges": len(filtered_edges),
    }
