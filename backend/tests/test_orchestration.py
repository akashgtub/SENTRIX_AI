import os
import tempfile

import pytest
from fastapi.testclient import TestClient

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
os.environ["SENTRIX_DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

from app.main import app  # noqa: E402
from app.orchestration.graph import build_orchestration_graph  # noqa: E402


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


def test_graph_initialization():
    graph = build_orchestration_graph()
    assert graph is not None


def test_orchestration_unauthenticated_rejected(client: TestClient):
    res = client.post(
        "/api/orchestration/run",
        json={"investigation_id": "INV-001", "text": "Suspicious domain evil.example"},
    )
    assert res.status_code == 401


def test_successful_workflow_execution_and_retrieval(client: TestClient):
    token = get_token(client, "investigator@sentrix.ai", "InvestigatorPass123!")
    headers = {"Authorization": f"Bearer {token}"}

    res = client.post(
        "/api/orchestration/run",
        headers=headers,
        json={
            "investigation_id": "INV-2026-100",
            "text": "Phishing link https://verify-login.example/auth from 198.51.100.22",
        },
    )
    assert res.status_code == 201, res.text
    data = res.json()
    wf_id = data["workflow_id"]
    assert wf_id.startswith("WF-")
    assert data["execution_status"] == "COMPLETED"
    assert data["current_step"] == "RESULT_AGGREGATION"
    assert len(data["state"]["identified_indicators"]) >= 2

    status_res = client.get(f"/api/orchestration/{wf_id}/status", headers=headers)
    assert status_res.status_code == 200
    assert status_res.json()["execution_status"] == "COMPLETED"

    hist_res = client.get(f"/api/orchestration/{wf_id}/history", headers=headers)
    assert hist_res.status_code == 200
    assert len(hist_res.json()["node_logs"]) >= 5


def test_input_validation_failure_path(client: TestClient):
    token = get_token(client, "investigator@sentrix.ai", "InvestigatorPass123!")
    headers = {"Authorization": f"Bearer {token}"}

    res = client.post(
        "/api/orchestration/run",
        headers=headers,
        json={"investigation_id": "INV-2026-101", "text": "short"},
    )
    assert res.status_code == 201
    data = res.json()
    assert data["execution_status"] == "FAILED"
    assert data["current_step"] == "FAILURE_HANDLER"
    assert "Input validation failed" in data["error_details"]


def test_node_failure_handling_path(client: TestClient):
    token = get_token(client, "investigator@sentrix.ai", "InvestigatorPass123!")
    headers = {"Authorization": f"Bearer {token}"}

    res = client.post(
        "/api/orchestration/run",
        headers=headers,
        json={
            "investigation_id": "INV-2026-102",
            "text": "Valid complaint text with domain evil.example",
            "simulate_collection_failure": True,
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["execution_status"] == "FAILED"
    assert "Simulated intelligence collection failure" in data["error_details"]


def test_investigator_isolation_and_admin_oversight(client: TestClient):
    admin_token = get_token(client, "admin@sentrix.ai", "AdminPass123!")
    inv_token = get_token(client, "investigator@sentrix.ai", "InvestigatorPass123!")

    # Admin runs a workflow
    admin_run = client.post(
        "/api/orchestration/run",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "investigation_id": "INV-ADMIN-01",
            "text": "Admin-owned workflow with ip 203.0.113.10",
        },
    )
    assert admin_run.status_code == 201
    admin_wf_id = admin_run.json()["workflow_id"]

    # Investigator cannot retrieve Admin's workflow
    forbidden = client.get(
        f"/api/orchestration/{admin_wf_id}",
        headers={"Authorization": f"Bearer {inv_token}"},
    )
    assert forbidden.status_code == 403

    # Admin can see all workflows in /runs
    all_runs = client.get(
        "/api/orchestration/runs",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert all_runs.status_code == 200
    assert any(r["workflow_id"] == admin_wf_id for r in all_runs.json())
