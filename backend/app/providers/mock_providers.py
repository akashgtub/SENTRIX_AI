import os
from typing import Any, Dict

from app.providers.base import ExternalIntelProvider


class MockAbuseIPDBProvider(ExternalIntelProvider):
    provider_name = "AbuseIPDB (Simulated)"

    def __init__(self):
        self.api_key_configured = bool(os.getenv("ABUSEIPDB_API_KEY", "").strip())

    def lookup(self, indicator_type: str, value: str) -> Dict[str, Any]:
        return {
            "provider": self.provider_name,
            "indicator": value,
            "indicator_type": indicator_type,
            "simulated": True,
            "api_key_configured": self.api_key_configured,
            "verdict": "unverified",
            "note": "Simulated response; no external AbuseIPDB API call made.",
        }


class MockVirusTotalProvider(ExternalIntelProvider):
    provider_name = "VirusTotal (Simulated)"

    def __init__(self):
        self.api_key_configured = bool(os.getenv("VIRUSTOTAL_API_KEY", "").strip())

    def lookup(self, indicator_type: str, value: str) -> Dict[str, Any]:
        return {
            "provider": self.provider_name,
            "indicator": value,
            "indicator_type": indicator_type,
            "simulated": True,
            "api_key_configured": self.api_key_configured,
            "verdict": "unverified",
            "note": "Simulated response; no external VirusTotal API call made.",
        }
