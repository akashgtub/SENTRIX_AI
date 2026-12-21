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


def test_timeline_unauthenticated_rejected(client: TestClient):
    res = client.get("/api/timeline/events")
    assert res.status_code == 401


def test_timeline_collects_and_orders_real_events(client: TestClient):
    token = get_token(client, "investigator@sentrix.ai", "InvestigatorPass123!")
    headers = {"Authorization": f"Bearer {token}"}

    client.post(
        "/api/complaints",
        headers=headers,
        json={
            "title": "Timeline Test Case",
            "category": "Credential Phishing",
            "reported_date": "2026-12-20",
            "description": "Phishing at https://tl-test.example/login on 198.51.100.88",
        },
    )
    client.post(
        "/api/evidence/register",
        headers=headers,
        json={
            "investigation_id": "INV-TL-01",
            "evidence_type": "LogFile",
            "source_attribution": "SIEM",
            "raw_content": "GET /login 200",
        },
    )

    asc = client.get("/api/timeline/events?order=asc", headers=headers)
    assert asc.status_code == 200
    events = asc.json()
    assert len(events) >= 3
    timestamps = [e["timestamp"] for e in events]
    assert timestamps == sorted(timestamps)
    assert all(e["observed"] is True for e in events)
