import os
import tempfile

import pytest
from fastapi.testclient import TestClient

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
os.environ["SENTRIX_DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

from app.agents.complaint_agent.agent import ComplaintIntelligenceAgent  # noqa: E402
from app.agents.correlation.agent import CorrelationAgent  # noqa: E402
from app.agents.intelligence_report.agent import IntelligenceReportAgent  # noqa: E402
from app.agents.threat_intelligence.agent import ThreatIntelligenceAgent  # noqa: E402
from app.agents.url_intelligence.agent import URLIntelligenceAgent  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def get_token(client: TestClient, email: str, password: str) -> str:
    res = client.post(
        "/api/auth/login",
        data={"username": email, "password": password},
    )
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_complaint_agent_extraction():
    agent = ComplaintIntelligenceAgent()
    res = agent.execute(
        {
            "text": "Phishing email from alert@evil-login.example linking to https://evil-login.example/auth on 198.51.100.10"
        }
    )
    assert res.status == "completed"
    assert res.output["incident_category"] == "Credential Phishing"
    assert len(res.output["extracted_indicators"]) >= 3


def test_url_intelligence_agent_ssrf_protection():
    agent = URLIntelligenceAgent()
    res = agent.execute(
        {
            "urls": [
                "http://127.0.0.1:8080/admin",
                "http://169.254.169.254/latest/meta-data",
                "https://secure-verify-login.example/portal",
            ]
        }
    )
    assert res.status == "completed"
    analyses = res.output["url_analyses"]
    assert analyses[0]["ssrf_blocked"] is True
    assert analyses[1]["ssrf_blocked"] is True
    assert analyses[2]["ssrf_blocked"] is False
    assert "DECEPTIVE_BRAND_OR_ACTION_KEYWORD" in analyses[2]["risk_flags"]


def test_threat_correlation_and_report_agents():
    threat = ThreatIntelligenceAgent().execute(
        {"indicators": [{"type": "IP", "value": "198.51.100.10"}]}
    )
    assert threat.status == "completed"
    assert threat.output["total_assessed"] == 1

    corr = CorrelationAgent().execute(
        {
            "investigation_id": "INV-1",
            "indicators": [{"type": "IP", "value": "198.51.100.10"}],
            "historical_matches": [{"complaint_id": "CMP-OLD-1"}],
        }
    )
    assert corr.status == "completed"
    assert len(corr.output["nodes"]) == 3
    assert len(corr.output["edges"]) == 2

    rpt = IntelligenceReportAgent().execute(
        {
            "complaint_output": {"summary": "Test summary", "incident_category": "Phishing"},
            "failed_agents": ["url_intelligence_agent"],
        }
    )
    assert rpt.status == "completed"
    assert rpt.output["incomplete"] is True
    assert "1_executive_summary" in rpt.output["report"]


def test_agents_api_endpoints_and_auth(client: TestClient):
    unauth = client.get("/api/agents")
    assert unauth.status_code == 401

    token = get_token(client, "investigator@sentrix.ai", "InvestigatorPass123!")
    headers = {"Authorization": f"Bearer {token}"}

    agents_res = client.get("/api/agents", headers=headers)
    assert agents_res.status_code == 200
    assert len(agents_res.json()) == 6

    health_res = client.get("/api/agents/health", headers=headers)
    assert health_res.status_code == 200
    assert health_res.json()["registered_agents"] == 6

    exec_res = client.post(
        "/api/agents/url_intelligence_agent/execute",
        headers=headers,
        json={"input_data": {"urls": ["http://127.0.0.1/secret"]}},
    )
    assert exec_res.status_code == 200
    assert exec_res.json()["output"]["url_analyses"][0]["ssrf_blocked"] is True
