import hashlib
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AuditLog, ChainOfCustodyEvent, EvidenceItem, User
from app.security import require_investigator_or_admin

router = APIRouter(prefix="/api/evidence", tags=["evidence-custody"])


class EvidenceRegisterRequest(BaseModel):
    investigation_id: str = Field(min_length=2, max_length=64)
    evidence_type: str = Field(min_length=2, max_length=64)
    source_attribution: str = Field(min_length=2, max_length=255)
    raw_content: str = Field(min_length=1)


class EvidenceTransferRequest(BaseModel):
    recipient_email: str = Field(min_length=3, max_length=255)
    notes: str = Field(min_length=2, max_length=500)


def _sha256(content: str) -> str:
    return hashlib.sha256(content.encode("utf-8")).hexdigest()


def _get_authorized_evidence(
    evidence_id: str, current_user: User, db: Session
) -> EvidenceItem:
    item = db.query(EvidenceItem).filter(EvidenceItem.id == evidence_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Evidence item not found.")
    if current_user.role != "ADMIN":
        if item.organization and current_user.organization:
            if item.organization != current_user.organization:
                raise HTTPException(status_code=403, detail="Organization access denied.")
        elif item.owner_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized to access this evidence.")
    return item


@router.post("/register", status_code=201)
def register_evidence(
    payload: EvidenceRegisterRequest,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    ev_id = f"EV-{uuid.uuid4().hex[:10].upper()}"
    digest = _sha256(payload.raw_content)

    item = EvidenceItem(
        id=ev_id,
        investigation_id=payload.investigation_id,
        owner_id=current_user.id,
        organization=current_user.organization,
        evidence_type=payload.evidence_type,
        source_attribution=payload.source_attribution,
        raw_content=payload.raw_content,
        sha256_hash=digest,
    )
    db.add(item)
    db.add(
        ChainOfCustodyEvent(
            evidence_id=ev_id,
            actor_id=current_user.id,
            actor_email=current_user.email,
            action_type="REGISTRATION",
            previous_hash=None,
            current_hash=digest,
            notes=f"Registered from {payload.source_attribution}",
        )
    )
    db.add(
        AuditLog(
            actor_email=current_user.email,
            actor_role=current_user.role,
            action="REGISTER_EVIDENCE",
            target=ev_id,
        )
    )
    db.commit()
    return {
        "id": item.id,
        "investigation_id": item.investigation_id,
        "evidence_type": item.evidence_type,
        "source_attribution": item.source_attribution,
        "sha256_hash": item.sha256_hash,
        "created_at": item.created_at.isoformat(),
    }


@router.get("")
def list_evidence(
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    q = db.query(EvidenceItem)
    if current_user.role != "ADMIN":
        if current_user.organization:
            q = q.filter(EvidenceItem.organization == current_user.organization)
        else:
            q = q.filter(EvidenceItem.owner_id == current_user.id)
    items = q.order_by(EvidenceItem.created_at.desc()).limit(100).all()
    return [
        {
            "id": i.id,
            "investigation_id": i.investigation_id,
            "evidence_type": i.evidence_type,
            "source_attribution": i.source_attribution,
            "sha256_hash": i.sha256_hash,
            "created_at": i.created_at.isoformat(),
        }
        for i in items
    ]


@router.post("/{evidence_id}/verify")
def verify_evidence(
    evidence_id: str,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    item = _get_authorized_evidence(evidence_id, current_user, db)
    computed = _sha256(item.raw_content)
    intact = computed == item.sha256_hash

    db.add(
        ChainOfCustodyEvent(
            evidence_id=item.id,
            actor_id=current_user.id,
            actor_email=current_user.email,
            action_type="VERIFICATION",
            previous_hash=item.sha256_hash,
            current_hash=computed,
            notes="Integrity intact" if intact else "TAMPER DETECTED: hash mismatch",
        )
    )
    db.add(
        AuditLog(
            actor_email=current_user.email,
            actor_role=current_user.role,
            action="VERIFY_EVIDENCE",
            target=item.id,
            details="intact" if intact else "tampered",
        )
    )
    db.commit()
    return {
        "evidence_id": item.id,
        "intact": intact,
        "tampered": not intact,
        "recorded_hash": item.sha256_hash,
        "computed_hash": computed,
    }


@router.get("/{evidence_id}/custody")
def get_custody_history(
    evidence_id: str,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    item = _get_authorized_evidence(evidence_id, current_user, db)
    events = (
        db.query(ChainOfCustodyEvent)
        .filter(ChainOfCustodyEvent.evidence_id == item.id)
        .order_by(ChainOfCustodyEvent.created_at.asc())
        .all()
    )
    return [
        {
            "id": e.id,
            "evidence_id": e.evidence_id,
            "actor_email": e.actor_email,
            "action_type": e.action_type,
            "previous_hash": e.previous_hash,
            "current_hash": e.current_hash,
            "notes": e.notes,
            "created_at": e.created_at.isoformat(),
        }
        for e in events
    ]


@router.post("/{evidence_id}/transfer")
def transfer_evidence(
    evidence_id: str,
    payload: EvidenceTransferRequest,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    item = _get_authorized_evidence(evidence_id, current_user, db)
    if current_user.role != "ADMIN" and item.owner_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="Only the current evidence owner or an administrator can transfer custody.",
        )

    recipient = (
        db.query(User)
        .filter(User.email == payload.recipient_email.strip().lower())
        .first()
    )
    if not recipient or not recipient.is_active or recipient.status != "ACTIVE":
        raise HTTPException(
            status_code=404,
            detail="Valid active recipient user not found.",
        )
    if item.organization and recipient.organization != item.organization:
        raise HTTPException(
            status_code=403,
            detail="Cannot transfer evidence outside organization boundary.",
        )

    item.owner_id = recipient.id
    db.add(
        ChainOfCustodyEvent(
            evidence_id=item.id,
            actor_id=current_user.id,
            actor_email=current_user.email,
            action_type="TRANSFER",
            previous_hash=item.sha256_hash,
            current_hash=item.sha256_hash,
            notes=f"Transferred to {recipient.email}: {payload.notes}",
        )
    )
    db.add(
        AuditLog(
            actor_email=current_user.email,
            actor_role=current_user.role,
            action="TRANSFER_EVIDENCE",
            target=item.id,
            details=f"Transferred to {recipient.email}",
        )
    )
    db.commit()
    return {
        "evidence_id": item.id,
        "status": "transferred",
        "new_owner_email": recipient.email,
    }
