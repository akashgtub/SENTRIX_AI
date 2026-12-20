import ipaddress
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

from sqlalchemy.orm import Session

from app.agents.base import BaseAgent


def is_ssrf_blocked_host(hostname: Optional[str]) -> bool:
    if not hostname:
        return True
    host = hostname.lower().strip("[]")
    if host in ("localhost", "127.0.0.1", "::1", "0.0.0.0"):
        return True
    try:
        ip = ipaddress.ip_address(host)
        return ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved
    except ValueError:
        return False


class URLIntelligenceAgent(BaseAgent):
    agent_id = "url_intelligence_agent"
    name = "URL Intelligence Agent"
    description = "Safely parses URLs, enforces SSRF protections, and detects suspicious URL patterns."

    def _run(
        self,
        input_data: Dict[str, Any],
        db: Optional[Session] = None,
        context: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        urls: List[str] = list(input_data.get("urls", []))
        if not urls and context:
            for ind in context.get("identified_indicators", []):
                if ind.get("type") == "URL":
                    urls.append(ind["value"])

        analyses = []
        for raw_url in urls:
            parsed = urlparse(raw_url.replace("[.]", "."))
            host = parsed.hostname
            ssrf_blocked = is_ssrf_blocked_host(host)
            risk_flags = []
            if ssrf_blocked:
                risk_flags.append("SSRF_BLOCKED_PRIVATE_OR_LOOPBACK_TARGET")
            if parsed.scheme != "https":
                risk_flags.append("NON_HTTPS_SCHEME")
            if host and any(k in host.lower() for k in ("verify", "secure", "login", "billing", "update")):
                risk_flags.append("DECEPTIVE_BRAND_OR_ACTION_KEYWORD")
            if "%" in raw_url or "@" in raw_url:
                risk_flags.append("SUSPICIOUS_ENCODING_OR_USERINFO")

            analyses.append(
                {
                    "url": raw_url,
                    "domain": host,
                    "ssrf_blocked": ssrf_blocked,
                    "risk_flags": risk_flags,
                    "risk_level": "High" if len(risk_flags) >= 2 else "Medium" if risk_flags else "Low",
                    "note": "Heuristic static analysis only; URL was not visited.",
                }
            )

        return {
            "output": {"url_analyses": analyses, "total_urls": len(analyses)},
            "confidence": 0.85 if analyses else 0.5,
            "evidence_refs": [a["domain"] or "unknown" for a in analyses],
            "inference_mode": "deterministic",
        }
