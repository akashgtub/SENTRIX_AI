import re
from typing import Any, Dict, Optional

from sqlalchemy.orm import Session

from app.agents.base import BaseAgent
from app.agents.llm.ollama_client import OllamaClient
from app.services.extractor import extract_indicators

PHONE_REGEX = re.compile(r"\+?\d[\d\s\-()]{7,15}\d")


class ComplaintIntelligenceAgent(BaseAgent):
    agent_id = "complaint_agent"
    name = "Complaint Intelligence Agent"
    description = "Extracts entities, digital indicators, categories, and investigation leads from complaints."

    def _run(
        self,
        input_data: Dict[str, Any],
        db: Optional[Session] = None,
        context: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        text = str(input_data.get("text", "")).strip()
        if not text:
            raise ValueError("Complaint text is required.")

        indicators = extract_indicators(text)
        phones = PHONE_REGEX.findall(text)

        lower = text.lower()
        if "phish" in lower or "credential" in lower or "login" in lower:
            category = "Credential Phishing"
        elif "payroll" in lower or "invoice" in lower or "wire" in lower:
            category = "Financial Fraud / BEC"
        elif "ransom" in lower or "malware" in lower:
            category = "Malware / Ransomware"
        else:
            category = "General Cyber Incident"

        ollama = OllamaClient()
        llm_out = ollama.generate_json(
            "You are a cybercrime complaint triage analyst. Summarize the complaint in JSON with keys: summary, leads (list of strings).",
            f"Complaint text:\n{text[:2000]}",
        )

        inference_mode = "hybrid" if llm_out else "deterministic"
        summary = (
            llm_out.get("summary")
            if llm_out and isinstance(llm_out.get("summary"), str)
            else f"Classified as {category} with {len(indicators)} extracted indicator(s)."
        )
        leads = (
            llm_out.get("leads")
            if llm_out and isinstance(llm_out.get("leads"), list)
            else [
                f"Inspect {ind['type']}: {ind['value']}"
                for ind in indicators[:5]
            ]
        )

        return {
            "output": {
                "summary": summary,
                "incident_category": category,
                "extracted_indicators": indicators,
                "phone_numbers": phones,
                "investigation_leads": leads,
            },
            "confidence": 0.88 if indicators else 0.65,
            "evidence_refs": [f"IND-{i+1}" for i in range(len(indicators))],
            "inference_mode": inference_mode,
        }
