from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.agents.base import BaseAgent


class IntelligenceReportAgent(BaseAgent):
    agent_id = "intelligence_report_agent"
    name = "Intelligence Report Agent"
    description = "Synthesizes outputs from all five upstream agents into a 10-section structured report."

    def _run(
        self,
        input_data: Dict[str, Any],
        db: Optional[Session] = None,
        context: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        failed_agents: List[str] = input_data.get("failed_agents", [])
        complaint_out = input_data.get("complaint_output", {})
        url_out = input_data.get("url_output", {})
        threat_out = input_data.get("threat_output", {})
        hist_out = input_data.get("historical_output", {})
        corr_out = input_data.get("correlation_output", {})

        limitations = [
            "AI-generated findings require human investigator validation.",
            "External threat intelligence feeds are simulated in Milestone 3B.",
        ]
        if failed_agents:
            limitations.append(
                f"Incomplete analysis: upstream agent(s) failed: {', '.join(failed_agents)}."
            )

        report = {
            "1_executive_summary": complaint_out.get("summary", "Investigation summary unavailable."),
            "2_incident_overview": {
                "category": complaint_out.get("incident_category", "Unknown"),
                "investigation_id": (context or {}).get("investigation_id", "N/A"),
            },
            "3_extracted_indicators": complaint_out.get("extracted_indicators", []),
            "4_url_analysis": url_out.get("url_analyses", []),
            "5_threat_assessment": threat_out.get("assessments", []),
            "6_historical_matches": hist_out.get("matches", []),
            "7_correlation_findings": corr_out,
            "8_evidence_references": input_data.get("evidence_refs", []),
            "9_confidence_and_limitations": limitations,
            "10_recommended_next_steps": complaint_out.get("investigation_leads", []),
        }

        return {
            "output": {"report": report, "incomplete": len(failed_agents) > 0},
            "confidence": 0.7 if failed_agents else 0.85,
            "evidence_refs": input_data.get("evidence_refs", []),
            "inference_mode": "deterministic",
        }
