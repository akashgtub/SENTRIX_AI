import os
import tempfile

import pytest
from fastapi.testclient import TestClient

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
os.environ["SENTRIX_DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

from app.main import app  # noqa: E402
from app.orchestration.evidence import EvidenceFinding, reconcile_evidence  # noqa: E402
from app.providers.mock_providers import MockAbuseIPDBProvider, MockVirusTotalProvider  # noqa: E402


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


def test_evidence_deduplication_and_contradiction_detection():
    f1 = EvidenceFinding(
        finding_id="F1",
        investigation_id="INV-1",
        source_agent="agent_a",
        evidence_type="IP",
        evidence_value="198.51.100.1",
        source_reference="SRC-1",
        confidence_score=0.8,
        explanation="Suspicious phishing host.",
    )
    # Exact duplicate from same source
    f1_dup = f1.model_copy()
    # Contradicting finding from another source
    f2 = EvidenceFinding(
        finding_id="F2",
        investigation_id="INV-1",
        source_agent="agent_b",
        evidence_type="IP",
        evidence_value="198.51.100.1",
        source_reference="SRC-2",
        confidence_score=0.7,
        explanation="Benign clean CDN node.",
    )
    res = reconcile_evidence([f1, f1_dup, f2])
    assert res["total_unique_findings"] == 2
    assert res["duplicates_removed"] == 1
    assert len(res["contradictions"]) == 1
    assert res["overall_confidence"] <= 0.55


def test_mock_external_providers():
    abuse = MockAbuseIPDBProvider().lookup("IP", "198.51.100.1")
    vt = MockVirusTotalProvider().lookup("Domain", "evil.example")
    assert abuse["simulated"] is True
    assert vt["simulated"] is True


def test_coordinated_investigation_and_pdf_export(client: TestClient):
    inv_token = get_token(client, "investigator@sentrix.ai", "InvestigatorPass123!")
    admin_token = get_token(client, "admin@sentrix.ai", "AdminPass123!")
    inv_headers = {"Authorization": f"Bearer {inv_token}"}

    # 1. Run coordinated analysis
    res = client.post(
        "/api/investigations/INV-3C-001/analyze",
        headers=inv_headers,
        json={
            "text": "Phishing URL https://secure-login.example/auth hosted on 198.51.100.55"
        },
    )
    assert res.status_code == 201, res.text
    data = res.json()
    assert data["execution_status"] == "COMPLETED"
    assert len(data["state"]["identified_indicators"]) >= 2

    # 2. Retrieve evidence, correlations, and report
    ev = client.get("/api/investigations/INV-3C-001/evidence", headers=inv_headers)
    assert ev.status_code == 200
    assert ev.json()["total_unique_findings"] >= 2

    corr = client.get("/api/investigations/INV-3C-001/correlations", headers=inv_headers)
    assert corr.status_code == 200
    assert len(corr.json()["nodes"]) >= 3

    # 3. Export PDF
    pdf = client.get("/api/investigations/INV-3C-001/report/pdf", headers=inv_headers)
    assert pdf.status_code == 200
    assert pdf.headers["content-type"] == "application/pdf"
    assert pdf.content.startswith(b"%PDF")

    # 4. Unauthenticated PDF export rejected
    unauth_pdf = client.get("/api/investigations/INV-3C-001/report/pdf")
    assert unauth_pdf.status_code == 401

    # 5. Admin can also access for oversight
    admin_pdf = client.get(
        "/api/investigations/INV-3C-001/report/pdf",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert admin_pdf.status_code == 200
