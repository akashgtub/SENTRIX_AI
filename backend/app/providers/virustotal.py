import base64
import os
import time
from typing import Any, Dict, Optional

import httpx

from app.providers.base import ExternalIntelProvider


class VirusTotalProvider(ExternalIntelProvider):
    provider_name = "VirusTotal"
    base_url = "https://www.virustotal.com/api/v3"

    def __init__(self):
        self.api_key = os.getenv("VIRUSTOTAL_API_KEY", "").strip()
        self.timeout = float(os.getenv("VIRUSTOTAL_TIMEOUT", "10.0"))
        self.cache_ttl = int(os.getenv("INTEL_CACHE_TTL_SECONDS", "300"))
        self._cache: Dict[str, tuple[float, Dict[str, Any]]] = {}
        self.rate_limited_count = 0
        self.error_count = 0

    def is_configured(self) -> bool:
        return bool(self.api_key)

    def lookup(self, indicator_type: str, value: str) -> Dict[str, Any]:
        if not self.is_configured():
            return {
                "provider": self.provider_name,
                "mode": "LOCAL",
                "indicator": value,
                "indicator_type": indicator_type,
                "verdict": "unverified",
                "note": "VIRUSTOTAL_API_KEY not configured; using local analysis.",
            }

        cache_key = f"{indicator_type}:{value.lower()}"
        now = time.time()
        if cache_key in self._cache:
            ts, cached = self._cache[cache_key]
            if now - ts < self.cache_ttl:
                return {**cached, "cached": True}

        endpoint = self._build_endpoint(indicator_type, value)
        if not endpoint:
            return {
                "provider": self.provider_name,
                "mode": "LOCAL",
                "indicator": value,
                "indicator_type": indicator_type,
                "verdict": "unsupported_type",
            }

        try:
            with httpx.Client(timeout=self.timeout) as client:
                res = client.get(
                    endpoint,
                    headers={"x-apikey": self.api_key},
                )
            if res.status_code == 429:
                self.rate_limited_count += 1
                return {
                    "provider": self.provider_name,
                    "mode": "UNAVAILABLE",
                    "indicator": value,
                    "error": "Rate limit exceeded (HTTP 429).",
                }
            if res.status_code != 200:
                self.error_count += 1
                return {
                    "provider": self.provider_name,
                    "mode": "UNAVAILABLE",
                    "indicator": value,
                    "error": f"HTTP {res.status_code} from VirusTotal.",
                }

            data = res.json().get("data", {}).get("attributes", {})
            stats = data.get("last_analysis_stats", {})
            result = {
                "provider": self.provider_name,
                "mode": "LIVE",
                "indicator": value,
                "indicator_type": indicator_type,
                "malicious_count": stats.get("malicious", 0),
                "suspicious_count": stats.get("suspicious", 0),
                "harmless_count": stats.get("harmless", 0),
                "undetected_count": stats.get("undetected", 0),
                "reputation": data.get("reputation"),
                "cached": False,
            }
            self._cache[cache_key] = (now, result)
            return result
        except Exception as exc:
            self.error_count += 1
            return {
                "provider": self.provider_name,
                "mode": "UNAVAILABLE",
                "indicator": value,
                "error": f"Provider request failed: {type(exc).__name__}",
            }

    def _build_endpoint(self, indicator_type: str, value: str) -> Optional[str]:
        if indicator_type == "IP":
            return f"{self.base_url}/ip_addresses/{value}"
        if indicator_type == "Domain":
            return f"{self.base_url}/domains/{value}"
        if indicator_type == "URL":
            url_id = base64.urlsafe_b64encode(value.encode()).decode().strip("=")
            return f"{self.base_url}/urls/{url_id}"
        return None
