from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.agents.base import BaseAgent
from app.providers.manager import provider_manager


class ThreatIntelligenceAgent(BaseAgent):
    agent_id = "threat_intelligence_agent"
    name = "Threat Intelligence Agent"
    description = "Assesses IPs, domains, URLs, and emails using live or local threat intelligence providers."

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
            ind_type = ind.get("type", "")
            val = ind.get("value", "")
            provider_results = provider_manager.lookup_indicator(ind_type, val)
            assessments.append(
                {
                    "indicator": val,
                    "type": ind_type,
                    "provider_results": provider_results,
                    "classification": "Assessed — Requires Human Review",
                }
            )

        return {
            "output": {
                "assessments": assessments,
                "total_assessed": len(assessments),
            },
            "confidence": 0.75 if assessments else 0.5,
            "evidence_refs": [a["indicator"] or "" for a in assessments],
            "inference_mode": "deterministic",
        }
