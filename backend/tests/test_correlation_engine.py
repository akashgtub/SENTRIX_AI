import os
import tempfile

import pytest
from fastapi.testclient import TestClient

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
os.environ["SENTRIX_DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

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


def test_correlation_graph_unauthenticated_rejected(client: TestClient):
    res = client.get("/api/correlation/graph")
    assert res.status_code == 401


def test_correlation_engine_ip_domain_url_hash_and_shared_indicator(client: TestClient):
    inv_token = get_token(client, "investigator@sentrix.ai", "InvestigatorPass123!")
    headers = {"Authorization": f"Bearer {inv_token}"}

    # Submit two complaints sharing 198.51.100.77
    client.post(
        "/api/complaints",
        headers=headers,
        json={
            "title": "Case Alpha",
            "category": "Credential Phishing",
            "reported_date": "2026-12-20",
            "description": "Phishing at https://alpha-login.example/auth on 198.51.100.77",
        },
    )
    client.post(
        "/api/complaints",
        headers=headers,
        json={
            "title": "Case Beta",
            "category": "Financial Fraud",
            "reported_date": "2026-12-20",
            "description": "Redirect to https://beta-pay.example/wire on 198.51.100.77",
        },
    )
    # Register evidence (FileHash)
    client.post(
        "/api/evidence/register",
        headers=headers,
        json={
            "investigation_id": "INV-4C-01",
            "evidence_type": "MalwareSample",
            "source_attribution": "Sandbox",
            "raw_content": "binary-payload-content",
        },
    )

    graph = client.get("/api/correlation/graph", headers=headers)
    assert graph.status_code == 200
    data = graph.json()
    assert data["total_nodes"] >= 5
    shared_edges = [e for e in data["edges"] if e["relationship_type"] == "shared_indicator"]
    assert len(shared_edges) >= 1
    assert shared_edges[0]["verification_status"] == "INFERRED"

    # Filter by IP
    ip_only = client.get("/api/correlation/graph?indicator_type=IP", headers=headers)
    assert ip_only.status_code == 200
    ip_nodes = [n for n in ip_only.json()["nodes"] if n["node_type"] == "IP"]
    assert len(ip_nodes) >= 1
