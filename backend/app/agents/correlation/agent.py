from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.agents.base import BaseAgent


class CorrelationAgent(BaseAgent):
    agent_id = "correlation_agent"
    name = "Correlation Agent"
    description = "Constructs relationship graphs from shared indicators without assuming common attribution."

    def _run(
        self,
        input_data: Dict[str, Any],
        db: Optional[Session] = None,
        context: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        inv_id = (context or {}).get("investigation_id", input_data.get("investigation_id", "INV-CURRENT"))
        indicators: List[Dict[str, str]] = (context or {}).get(
            "identified_indicators", input_data.get("indicators", [])
        )
        hist_matches: List[Dict[str, Any]] = input_data.get("historical_matches", [])

        nodes = [{"id": inv_id, "type": "Investigation", "label": inv_id}]
        edges = []

        for idx, ind in enumerate(indicators):
            ind_id = f"IND-{idx+1}"
            nodes.append(
                {
                    "id": ind_id,
                    "type": ind.get("type", "Indicator"),
                    "label": ind.get("value", ""),
                }
            )
            edges.append(
                {
                    "source": inv_id,
                    "target": ind_id,
                    "relationship": "contains",
                }
            )

        for m in hist_matches:
            cmp_id = m.get("complaint_id")
            if cmp_id and not any(n["id"] == cmp_id for n in nodes):
                nodes.append({"id": cmp_id, "type": "HistoricalComplaint", "label": cmp_id})
                edges.append(
                    {
                        "source": inv_id,
                        "target": cmp_id,
                        "relationship": "potential_shared_indicator",
                    }
                )

        return {
            "output": {
                "nodes": nodes,
                "edges": edges,
                "explanation": "Shared indicators represent potential relationships, not proof of a common perpetrator.",
            },
            "confidence": 0.78 if hist_matches else 0.65,
            "evidence_refs": [m.get("complaint_id", "") for m in hist_matches],
            "inference_mode": "deterministic",
        }
