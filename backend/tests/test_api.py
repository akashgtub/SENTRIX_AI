import os
import tempfile

import pytest
from fastapi.testclient import TestClient

# Use an isolated temporary SQLite database for tests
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


def test_login_invalid_credentials(client: TestClient):
    res = client.post(
        "/api/auth/login",
        data={"username": "admin@sentrix.ai", "password": "wrong-password"},
    )
    assert res.status_code == 401


def test_rbac_investigator_cannot_access_admin_endpoints(client: TestClient):
    inv_token = get_token(client, "investigator@sentrix.ai", "InvestigatorPass123!")
    headers = {"Authorization": f"Bearer {inv_token}"}

    for path in [
        "/api/admin/stats",
        "/api/admin/users",
        "/api/admin/audit-logs",
        "/api/admin/health",
    ]:
        res = client.get(path, headers=headers)
        assert res.status_code == 403, f"Expected 403 for {path}, got {res.status_code}"


def test_admin_can_access_stats_and_create_user(client: TestClient):
    admin_token = get_token(client, "admin@sentrix.ai", "AdminPass123!")
    headers = {"Authorization": f"Bearer {admin_token}"}

    stats = client.get("/api/admin/stats", headers=headers)
    assert stats.status_code == 200
    assert stats.json()["total_users"] >= 2

    new_user = client.post(
        "/api/admin/users",
        headers=headers,
        json={
            "email": "analyst2@sentrix.ai",
            "full_name": "Analyst Two",
            "password": "AnalystPass123!",
            "role": "INVESTIGATOR",
        },
    )
    assert new_user.status_code == 201
    assert new_user.json()["email"] == "analyst2@sentrix.ai"


def test_complaint_persistence_indicator_extraction_and_historical_search(
    client: TestClient,
):
    inv_token = get_token(client, "investigator@sentrix.ai", "InvestigatorPass123!")
    headers = {"Authorization": f"Bearer {inv_token}"}

    res = client.post(
        "/api/complaints",
        headers=headers,
        json={
            "title": "Phishing Domain & IP Report",
            "category": "Credential Phishing",
            "reported_date": "2026-12-20",
            "description": "Victim received email from alert@phish-portal.example linking to https://phish-portal.example/login hosted on 203.0.113.55.",
        },
    )
    assert res.status_code == 201, res.text
    data = res.json()
    assert data["id"].startswith("CMP-2026-")
    assert len(data["indicators"]) >= 3

    hist = client.get("/api/historical/search?q=203.0.113.55", headers=headers)
    assert hist.status_code == 200
    matches = hist.json()
    assert len(matches) >= 1
    assert matches[0]["origin"] == "Internal Historical Complaint"
