from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.agents.base import BaseAgent


class ThreatIntelligenceAgent(BaseAgent):
    agent_id = "threat_intelligence_agent"
    name = "Threat Intelligence Agent"
    description = "Assesses IPs, domains, URLs, and emails using local heuristics and pluggable threat feeds."

    def _run(
        self,
        input_data: Dict[str, Any],
        db: Optional[Session] = None,
        context: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        indicators: List[Dict[str, str]] = list(input_data.get("indicators", []))
        if not indicators and context:
            indicators = list(context.get("identified_indicators", []))

        assessments = []
        for ind in indicators:
            assessments.append(
                {
                    "indicator": ind.get("value"),
                    "type": ind.get("type"),
                    "provider": "LocalHeuristicProvider",
                    "simulated": True,
                    "classification": "Suspicious — Pending External Feed",
                    "evidence_note": "No verified external threat feed hit; requires human review.",
                }
            )

        return {
            "output": {
                "assessments": assessments,
                "total_assessed": len(assessments),
            },
            "confidence": 0.6,
            "evidence_refs": [a["indicator"] or "" for a in assessments],
            "inference_mode": "deterministic",
        }
