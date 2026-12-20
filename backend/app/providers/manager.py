from typing import Any, Dict, List

from app.providers.abuseipdb import AbuseIPDBProvider
from app.providers.virustotal import VirusTotalProvider


class ProviderManager:
    def __init__(self):
        self.virustotal = VirusTotalProvider()
        self.abuseipdb = AbuseIPDBProvider()

    def lookup_indicator(self, indicator_type: str, value: str) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        if indicator_type in ("IP", "Domain", "URL"):
            results.append(self.virustotal.lookup(indicator_type, value))
        if indicator_type == "IP":
            results.append(self.abuseipdb.lookup(indicator_type, value))
        return results

    def health(self) -> Dict[str, Any]:
        return {
            "virustotal": {
                "configured": self.virustotal.is_configured(),
                "mode": "LIVE" if self.virustotal.is_configured() else "LOCAL",
                "rate_limited_count": self.virustotal.rate_limited_count,
                "error_count": self.virustotal.error_count,
            },
            "abuseipdb": {
                "configured": self.abuseipdb.is_configured(),
                "mode": "LIVE" if self.abuseipdb.is_configured() else "LOCAL",
                "rate_limited_count": self.abuseipdb.rate_limited_count,
                "error_count": self.abuseipdb.error_count,
            },
        }


provider_manager = ProviderManager()
