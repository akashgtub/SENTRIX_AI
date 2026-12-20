import os
import tempfile

import pytest
from fastapi.testclient import TestClient

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
os.environ["SENTRIX_DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

from app.database import SessionLocal  # noqa: E402
from app.main import app  # noqa: E402
from app.models import EvidenceItem  # noqa: E402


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


def test_evidence_unauthenticated_rejected(client: TestClient):
    res = client.get("/api/evidence")
    assert res.status_code == 401


def test_evidence_integrity_custody_and_tamper_detection(client: TestClient):
    token = get_token(client, "investigator@sentrix.ai", "InvestigatorPass123!")
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Register evidence
    reg = client.post(
        "/api/evidence/register",
        headers=headers,
        json={
            "investigation_id": "INV-4B-001",
            "evidence_type": "PhishingEmailHeader",
            "source_attribution": "Victim Mailbox Export",
            "raw_content": "From: alert@evil.example\nReceived: from 198.51.100.44",
        },
    )
    assert reg.status_code == 201, reg.text
    ev = reg.json()
    ev_id = ev["id"]
    assert len(ev["sha256_hash"]) == 64

    # 2. Verify intact
    ver = client.post(f"/api/evidence/{ev_id}/verify", headers=headers)
    assert ver.status_code == 200
    assert ver.json()["intact"] is True
    assert ver.json()["tampered"] is False

    # Invalid recipient rejected while investigator still owns it
    bad_tr = client.post(
        f"/api/evidence/{ev_id}/transfer",
        headers=headers,
        json={
            "recipient_email": "nonexistent@sentrix.ai",
            "notes": "Should fail",
        },
    )
    assert bad_tr.status_code == 404

    # 3. Transfer custody to admin@sentrix.ai
    tr = client.post(
        f"/api/evidence/{ev_id}/transfer",
        headers=headers,
        json={
            "recipient_email": "admin@sentrix.ai",
            "notes": "Transferred to Forensic Lab",
        },
    )
    assert tr.status_code == 200
    assert tr.json()["new_owner_email"] == "admin@sentrix.ai"

    # Previous owner can no longer transfer
    unauthorized_tr = client.post(
        f"/api/evidence/{ev_id}/transfer",
        headers=headers,
        json={
            "recipient_email": "investigator@sentrix.ai",
            "notes": "Should be forbidden",
        },
    )
    assert unauthorized_tr.status_code == 403

    # 4. Simulate tampering in DB and verify tamper detection
    db = SessionLocal()
    try:
        row = db.query(EvidenceItem).filter(EvidenceItem.id == ev_id).first()
        row.raw_content = "TAMPERED CONTENT"
        db.commit()
    finally:
        db.close()

    admin_token = get_token(client, "admin@sentrix.ai", "AdminPass123!")
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    ver_tampered = client.post(f"/api/evidence/{ev_id}/verify", headers=admin_headers)
    assert ver_tampered.status_code == 200
    assert ver_tampered.json()["intact"] is False
    assert ver_tampered.json()["tampered"] is True

    # 5. Check full chain of custody history
    custody = client.get(f"/api/evidence/{ev_id}/custody", headers=admin_headers)
    assert custody.status_code == 200
    actions = [e["action_type"] for e in custody.json()]
    assert actions == ["REGISTRATION", "VERIFICATION", "TRANSFER", "VERIFICATION"]
