from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.agents.base import BaseAgent
from app.models import Complaint, DigitalIndicator, User


class HistoricalIntelligenceAgent(BaseAgent):
    agent_id = "historical_intelligence_agent"
    name = "Historical Intelligence Agent"
    description = "Searches SQLite historical complaints and indicators while enforcing organization isolation."

    def _run(
        self,
        input_data: Dict[str, Any],
        db: Optional[Session] = None,
        context: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        indicators: List[Dict[str, str]] = list(input_data.get("indicators", []))
        if not indicators and context:
            indicators = list(context.get("identified_indicators", []))

        if db is None:
            return {
                "output": {"matches": [], "note": "No database session provided."},
                "confidence": 0.0,
                "evidence_refs": [],
                "inference_mode": "deterministic",
            }

        user_id = context.get("user_id") if context else input_data.get("user_id")
        organization = context.get("organization") if context else input_data.get("organization")

        norm_values = [ind.get("normalized", "") for ind in indicators if ind.get("normalized")]
        matches = []
        if norm_values:
            q = (
                db.query(DigitalIndicator, Complaint, User)
                .join(Complaint, DigitalIndicator.complaint_id == Complaint.id)
                .join(User, Complaint.submitted_by_id == User.id)
                .filter(DigitalIndicator.normalized_value.in_(norm_values))
            )
            if organization:
                q = q.filter(User.organization == organization)
            elif user_id is not None:
                q = q.filter(Complaint.submitted_by_id == user_id)

            for ind, cmp, _ in q.limit(25).all():
                matches.append(
                    {
                        "complaint_id": cmp.id,
                        "title": cmp.title,
                        "matched_indicator": ind.value,
                        "indicator_type": ind.indicator_type,
                        "observation_date": ind.observation_date or cmp.reported_date,
                        "origin": "Internal Historical Complaint",
                    }
                )

        return {
            "output": {"matches": matches, "total_matches": len(matches)},
            "confidence": 0.9 if matches else 0.7,
            "evidence_refs": [m["complaint_id"] for m in matches],
            "inference_mode": "deterministic",
        }
