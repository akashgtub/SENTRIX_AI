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


def test_explainable_unauthenticated_rejected(client: TestClient):
    res = client.get("/api/explainable/INV-4E-001/findings")
    assert res.status_code == 401


def test_explainable_findings_and_human_review_flow(client: TestClient):
    token = get_token(client, "investigator@sentrix.ai", "InvestigatorPass123!")
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Run coordinated analysis
    an = client.post(
        "/api/investigations/INV-4E-001/analyze",
        headers=headers,
        json={"text": "Phishing at https://verify-account.example/login on 198.51.100.99"},
    )
    assert an.status_code == 201

    # 2. Fetch explainable findings
    res = client.get("/api/explainable/INV-4E-001/findings", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data["findings"]) >= 2
    finding_id = data["findings"][0]["finding_id"]

    # 3. Record human investigator review
    rev = client.post(
        f"/api/explainable/INV-4E-001/findings/{finding_id}/review",
        headers=headers,
        json={"decision": "ACCEPTED", "reason": "Confirmed via passive DNS"},
    )
    assert rev.status_code == 201
    assert rev.json()["decision"] == "ACCEPTED"

    # 4. Verify review appears in findings response
    res2 = client.get("/api/explainable/INV-4E-001/findings", headers=headers)
    assert len(res2.json()["human_reviews"]) == 1
