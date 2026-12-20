import os
import time
from typing import Any, Dict

import httpx

from app.providers.base import ExternalIntelProvider


class AbuseIPDBProvider(ExternalIntelProvider):
    provider_name = "AbuseIPDB"
    base_url = "https://api.abuseipdb.com/api/v2/check"

    def __init__(self):
        self.api_key = os.getenv("ABUSEIPDB_API_KEY", "").strip()
        self.timeout = float(os.getenv("ABUSEIPDB_TIMEOUT", "10.0"))
        self.cache_ttl = int(os.getenv("INTEL_CACHE_TTL_SECONDS", "300"))
        self._cache: Dict[str, tuple[float, Dict[str, Any]]] = {}
        self.rate_limited_count = 0
        self.error_count = 0

    def is_configured(self) -> bool:
        return bool(self.api_key)

    def lookup(self, indicator_type: str, value: str) -> Dict[str, Any]:
        if indicator_type != "IP":
            return {
                "provider": self.provider_name,
                "mode": "LOCAL",
                "indicator": value,
                "verdict": "unsupported_type",
            }
        if not self.is_configured():
            return {
                "provider": self.provider_name,
                "mode": "LOCAL",
                "indicator": value,
                "indicator_type": indicator_type,
                "verdict": "unverified",
                "note": "ABUSEIPDB_API_KEY not configured; using local analysis.",
            }

        now = time.time()
        if value in self._cache:
            ts, cached = self._cache[value]
            if now - ts < self.cache_ttl:
                return {**cached, "cached": True}

        try:
            with httpx.Client(timeout=self.timeout) as client:
                res = client.get(
                    self.base_url,
                    params={"ipAddress": value, "maxAgeInDays": "90"},
                    headers={"Key": self.api_key, "Accept": "application/json"},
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
                    "error": f"HTTP {res.status_code} from AbuseIPDB.",
                }

            data = res.json().get("data", {})
            result = {
                "provider": self.provider_name,
                "mode": "LIVE",
                "indicator": value,
                "indicator_type": indicator_type,
                "abuse_confidence_score": data.get("abuseConfidenceScore", 0),
                "total_reports": data.get("totalReports", 0),
                "country_code": data.get("countryCode"),
                "isp": data.get("isp"),
                "usage_type": data.get("usageType"),
                "is_whitelisted": data.get("isWhitelisted"),
                "cached": False,
            }
            self._cache[value] = (now, result)
            return result
        except Exception as exc:
            self.error_count += 1
            return {
                "provider": self.provider_name,
                "mode": "UNAVAILABLE",
                "indicator": value,
                "error": f"Provider request failed: {type(exc).__name__}",
            }
