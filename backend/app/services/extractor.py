import re
from typing import Dict, List
from urllib.parse import urlparse

URL_REGEX = re.compile(r"https?://[^\s<>\"']+", re.IGNORECASE)
EMAIL_REGEX = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
IPV4_REGEX = re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b")
DOMAIN_REGEX = re.compile(
    r"\b(?:[a-zA-Z0-9-]+\.)+(?:com|org|net|edu|gov|io|co|uk|de|fr|in|xyz|info|biz|example)\b",
    re.IGNORECASE,
)


def normalize_indicator(indicator_type: str, value: str) -> str:
    val = value.strip().lower().replace("[.]", ".")
    if indicator_type == "URL":
        parsed = urlparse(val)
        return f"{parsed.scheme}://{parsed.netloc}{parsed.path}".rstrip("/")
    return val


def extract_indicators(text: str) -> List[Dict[str, str]]:
    """Deterministically extract URLs, Emails, IPs, and Domains from complaint text."""
    clean_text = text.replace("[.]", ".")
    found: List[Dict[str, str]] = []
    seen = set()

    for url in URL_REGEX.findall(clean_text):
        norm = normalize_indicator("URL", url)
        if ("URL", norm) not in seen:
            seen.add(("URL", norm))
            found.append({"type": "URL", "value": url, "normalized": norm})
            parsed = urlparse(norm)
            if parsed.hostname and ("Domain", parsed.hostname) not in seen:
                seen.add(("Domain", parsed.hostname))
                found.append(
                    {
                        "type": "Domain",
                        "value": parsed.hostname,
                        "normalized": parsed.hostname,
                    }
                )

    for email in EMAIL_REGEX.findall(clean_text):
        norm = normalize_indicator("Email", email)
        if ("Email", norm) not in seen:
            seen.add(("Email", norm))
            found.append({"type": "Email", "value": email, "normalized": norm})

    for ip in IPV4_REGEX.findall(clean_text):
        parts = ip.split(".")
        if all(0 <= int(p) <= 255 for p in parts):
            norm = normalize_indicator("IP", ip)
            if ("IP", norm) not in seen:
                seen.add(("IP", norm))
                found.append({"type": "IP", "value": ip, "normalized": norm})

    for dom in DOMAIN_REGEX.findall(clean_text):
        norm = normalize_indicator("Domain", dom)
        if ("Domain", norm) not in seen:
            seen.add(("Domain", norm))
            found.append({"type": "Domain", "value": dom, "normalized": norm})

    return found
