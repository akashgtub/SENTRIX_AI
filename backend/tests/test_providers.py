from unittest.mock import MagicMock, patch

from app.providers.abuseipdb import AbuseIPDBProvider
from app.providers.virustotal import VirusTotalProvider


def test_virustotal_missing_key_falls_back_to_local(monkeypatch):
    monkeypatch.delenv("VIRUSTOTAL_API_KEY", raising=False)
    vt = VirusTotalProvider()
    res = vt.lookup("IP", "198.51.100.1")
    assert res["mode"] == "LOCAL"


def test_virustotal_live_and_cache(monkeypatch):
    monkeypatch.setenv("VIRUSTOTAL_API_KEY", "test-vt-key")
    vt = VirusTotalProvider()

    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = {
        "data": {
            "attributes": {
                "last_analysis_stats": {"malicious": 2, "suspicious": 1, "harmless": 60, "undetected": 5},
                "reputation": -10,
            }
        }
    }

    with patch("httpx.Client.get", return_value=mock_resp):
        res1 = vt.lookup("IP", "198.51.100.1")
        assert res1["mode"] == "LIVE"
        assert res1["malicious_count"] == 2
        assert res1["cached"] is False

        res2 = vt.lookup("IP", "198.51.100.1")
        assert res2["cached"] is True


def test_abuseipdb_rate_limit_and_error(monkeypatch):
    monkeypatch.setenv("ABUSEIPDB_API_KEY", "test-abuse-key")
    ab = AbuseIPDBProvider()

    rate_resp = MagicMock()
    rate_resp.status_code = 429
    with patch("httpx.Client.get", return_value=rate_resp):
        res = ab.lookup("IP", "198.51.100.2")
        assert res["mode"] == "UNAVAILABLE"
        assert ab.rate_limited_count == 1

    with patch("httpx.Client.get", side_effect=TimeoutError("timeout")):
        res2 = ab.lookup("IP", "198.51.100.3")
        assert res2["mode"] == "UNAVAILABLE"
        assert ab.error_count == 1
