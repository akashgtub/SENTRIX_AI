import re
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.api.agents import router as agents_router
from app.api.correlation import router as correlation_router
from app.api.evidence import router as evidence_router
from app.api.explainable import router as explainable_router
from app.api.timeline import router as timeline_router
from app.api.investigations_analysis import router as analysis_router
from app.api.orchestration import router as orchestration_router
from app.config import CORS_ORIGINS, ENVIRONMENT
from app.database import Base, SessionLocal, engine, get_db
from app.models import (
    AgentExecution,
    AuditLog,
    Complaint,
    DigitalIndicator,
    IntelligenceSource,
    Investigation,
    InvestigatorComment,
    TimelineEvent,
    User,
)
from app.schemas import (
    AssignInvestigationRequest,
    AuditLogOut,
    CommentCreate,
    CommentOut,
    ComplaintCreate,
    ComplaintOut,
    HistoricalMatchOut,
    IndicatorOut,
    IntelligenceSourceCreate,
    IntelligenceSourceOut,
    InvestigationOut,
    SignupRequest,
    TokenResponse,
    UserCreate,
    UserOut,
    UserUpdate,
)
from app.security import (
    create_access_token,
    get_current_user,
    hash_password,
    require_admin,
    require_investigator_or_admin,
    verify_password,
)
from app.services.agents import SIX_AGENT_TEMPLATES
from app.services.extractor import extract_indicators


def log_audit(
    db: Session,
    actor_email: str,
    actor_role: str,
    action: str,
    target: Optional[str] = None,
    details: Optional[str] = None,
):
    entry = AuditLog(
        actor_email=actor_email,
        actor_role=actor_role,
        action=action,
        target=target,
        details=details,
    )
    db.add(entry)


def seed_initial_users(db: Session):
    if ENVIRONMENT == "production":
        return
    if db.query(User).count() == 0:
        admin = User(
            email="admin@sentrix.ai",
            full_name="SENTRIX Platform Admin",
            hashed_password=hash_password("AdminPass123!"),
            role="ADMIN",
            is_active=True,
        )
        investigator = User(
            email="investigator@sentrix.ai",
            full_name="Lead Cyber Investigator",
            hashed_password=hash_password("InvestigatorPass123!"),
            role="INVESTIGATOR",
            is_active=True,
        )
        db.add_all([admin, investigator])
        db.commit()


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_users(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="SENTRIX AI — Cyber Intelligence API",
    version="0.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(orchestration_router)
app.include_router(agents_router)
app.include_router(analysis_router)
app.include_router(evidence_router)
app.include_router(correlation_router)
app.include_router(timeline_router)
app.include_router(explainable_router)


@app.get("/api/health")
def public_health(db: Session = Depends(get_db)):
    db.execute(__import__("sqlalchemy").text("SELECT 1"))
    return {"status": "ok", "database": "connected", "environment": ENVIRONMENT}


# ---------------------------------------------------------------------------
# Auth Endpoints
# ---------------------------------------------------------------------------
@app.post("/api/auth/signup", response_model=UserOut, status_code=201)
def signup(payload: SignupRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        raise HTTPException(status_code=400, detail="Invalid email format.")
    if len(payload.password) < 8 or not re.search(r"[A-Za-z]", payload.password) or not re.search(r"\d", payload.password):
        raise HTTPException(
            status_code=400,
            detail="Password must be at least 8 characters and include a letter and a number.",
        )
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email is already registered.")

    user = User(
        email=email,
        full_name=payload.full_name.strip(),
        hashed_password=hash_password(payload.password),
        role="INVESTIGATOR",
        organization=payload.organization.strip() if payload.organization else None,
        status="PENDING",
        is_active=False,
    )
    db.add(user)
    log_audit(db, email, "INVESTIGATOR", "REGISTER_INVESTIGATOR", target=email)
    db.commit()
    db.refresh(user)
    return user


@app.post("/api/auth/login", response_model=TokenResponse)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.email == form_data.username.strip().lower()).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if user.status == "PENDING":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is pending administrator approval.",
        )
    if not user.is_active or user.status == "DEACTIVATED":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is deactivated.",
        )
    token = create_access_token({"sub": user.email, "role": user.role})
    log_audit(db, user.email, user.role, "LOGIN", target=user.email)
    db.commit()
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@app.post("/api/auth/logout")
def logout(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    log_audit(db, current_user.email, current_user.role, "LOGOUT", target=current_user.email)
    db.commit()
    return {"message": "Logged out successfully."}


@app.get("/api/auth/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


# ---------------------------------------------------------------------------
# Admin Endpoints (Strict ADMIN RBAC)
# ---------------------------------------------------------------------------
@app.get("/api/admin/stats")
def admin_stats(
    _: User = Depends(require_admin), db: Session = Depends(get_db)
):
    return {
        "total_users": db.query(User).count(),
        "total_complaints": db.query(Complaint).count(),
        "active_investigations": db.query(Investigation)
        .filter(Investigation.status.in_(["Active", "Awaiting Review"]))
        .count(),
        "total_indicators": db.query(DigitalIndicator).count(),
        "total_audit_logs": db.query(AuditLog).count(),
    }


@app.get("/api/admin/users", response_model=List[UserOut])
def admin_list_users(
    _: User = Depends(require_admin), db: Session = Depends(get_db)
):
    return db.query(User).order_by(User.id.asc()).all()


@app.post("/api/admin/users", response_model=UserOut, status_code=201)
def admin_create_user(
    payload: UserCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered.")
    if payload.role not in ("ADMIN", "INVESTIGATOR"):
        raise HTTPException(status_code=400, detail="Invalid role.")
    user = User(
        email=payload.email,
        full_name=payload.full_name,
        hashed_password=hash_password(payload.password),
        role=payload.role,
        is_active=True,
    )
    db.add(user)
    log_audit(db, admin.email, admin.role, "CREATE_USER", target=payload.email)
    db.commit()
    db.refresh(user)
    return user


@app.patch("/api/admin/users/{user_id}", response_model=UserOut)
def admin_update_user(
    user_id: int,
    payload: UserUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    if payload.full_name is not None:
        user.full_name = payload.full_name
    if payload.role is not None:
        if payload.role not in ("ADMIN", "INVESTIGATOR"):
            raise HTTPException(status_code=400, detail="Invalid role.")
        user.role = payload.role
    if payload.status is not None:
        if payload.status not in ("PENDING", "ACTIVE", "DEACTIVATED"):
            raise HTTPException(status_code=400, detail="Invalid status.")
        user.status = payload.status
        user.is_active = payload.status == "ACTIVE"
    if payload.is_active is not None:
        user.is_active = payload.is_active
        user.status = "ACTIVE" if payload.is_active else "DEACTIVATED"
    action = "APPROVE_USER" if user.status == "ACTIVE" else "UPDATE_USER"
    log_audit(db, admin.email, admin.role, action, target=user.email)
    db.commit()
    db.refresh(user)
    return user


@app.get("/api/admin/complaints", response_model=List[ComplaintOut])
def admin_list_complaints(
    _: User = Depends(require_admin), db: Session = Depends(get_db)
):
    return db.query(Complaint).order_by(Complaint.created_at.desc()).all()


@app.get("/api/admin/investigations", response_model=List[InvestigationOut])
def admin_list_investigations(
    _: User = Depends(require_admin), db: Session = Depends(get_db)
):
    return db.query(Investigation).order_by(Investigation.created_at.desc()).all()


@app.post("/api/admin/investigations/{inv_id}/assign", response_model=InvestigationOut)
def admin_assign_investigation(
    inv_id: str,
    payload: AssignInvestigationRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    inv = db.query(Investigation).filter(Investigation.id == inv_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Investigation not found.")
    assignee = db.query(User).filter(User.id == payload.assigned_to_id).first()
    if not assignee:
        raise HTTPException(status_code=404, detail="Target user not found.")
    inv.assigned_to_id = assignee.id
    log_audit(
        db,
        admin.email,
        admin.role,
        "ASSIGN_INVESTIGATION",
        target=inv.id,
        details=f"Assigned to {assignee.email}",
    )
    db.commit()
    db.refresh(inv)
    return inv


@app.get("/api/admin/intelligence-sources", response_model=List[IntelligenceSourceOut])
def admin_list_sources(
    _: User = Depends(require_admin), db: Session = Depends(get_db)
):
    return db.query(IntelligenceSource).all()


@app.post("/api/admin/intelligence-sources", response_model=IntelligenceSourceOut, status_code=201)
def admin_create_source(
    payload: IntelligenceSourceCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    src = IntelligenceSource(
        name=payload.name,
        source_type=payload.source_type,
        is_enabled=payload.is_enabled,
        has_api_key=False,
        status="Configured",
    )
    db.add(src)
    log_audit(db, admin.email, admin.role, "ADD_INTEL_SOURCE", target=payload.name)
    db.commit()
    db.refresh(src)
    return src


@app.get("/api/admin/audit-logs", response_model=List[AuditLogOut])
def admin_audit_logs(
    _: User = Depends(require_admin), db: Session = Depends(get_db)
):
    return db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(100).all()


@app.get("/api/admin/health")
def admin_health(_: User = Depends(require_admin), db: Session = Depends(get_db)):
    db.execute("SELECT 1" if False else __import__("sqlalchemy").text("SELECT 1"))
    return {
        "backend": "healthy",
        "database": "connected",
        "ollama": "unconnected (model execution deferred to Milestone 3)",
    }


# ---------------------------------------------------------------------------
# Investigator & Shared Endpoints
# ---------------------------------------------------------------------------
@app.post("/api/complaints", response_model=ComplaintOut, status_code=201)
def create_complaint(
    payload: ComplaintCreate,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    count = db.query(Complaint).count() + 1
    cmp_id = f"CMP-2026-{count:04d}"
    complaint = Complaint(
        id=cmp_id,
        title=payload.title,
        description=payload.description,
        category=payload.category,
        reported_date=payload.reported_date,
        status="Pending Triage",
        submitted_by_id=current_user.id,
    )
    db.add(complaint)

    extracted = extract_indicators(payload.description)
    for idx, item in enumerate(extracted, start=1):
        ind = DigitalIndicator(
            complaint_id=cmp_id,
            indicator_type=item["type"],
            value=item["value"],
            normalized_value=item["normalized"],
            source=f"Complaint {cmp_id}",
            lookup_status="Pending",
            observation_date=payload.reported_date,
            evidence_ref=f"EV-{cmp_id}-{idx:02d}",
        )
        db.add(ind)

    inv_id = f"INV-2026-{count:04d}"
    inv = Investigation(
        id=inv_id,
        complaint_id=cmp_id,
        title=payload.title,
        status="Active",
        summary=f"Investigation opened for {cmp_id}. Extracted {len(extracted)} digital indicator(s).",
        assigned_to_id=current_user.id if current_user.role == "INVESTIGATOR" else None,
    )
    db.add(inv)

    for tmpl in SIX_AGENT_TEMPLATES:
        status_val = "completed" if tmpl["agent_name"] == "Complaint Agent" else "idle"
        result_val = (
            f"Extracted {len(extracted)} indicator(s) deterministically."
            if tmpl["agent_name"] == "Complaint Agent"
            else None
        )
        db.add(
            AgentExecution(
                investigation_id=inv_id,
                agent_name=tmpl["agent_name"],
                role=tmpl["role"],
                status=status_val,
                task_description=tmpl["task_description"],
                execution_result=result_val,
                confidence=0.9 if status_val == "completed" else None,
                last_run_at=datetime.now(timezone.utc) if status_val == "completed" else None,
            )
        )

    db.add(
        TimelineEvent(
            investigation_id=inv_id,
            stage="Complaint Submission",
            title=f"Complaint {cmp_id} Logged",
            description=f"Submitted by {current_user.email}.",
            actor=current_user.full_name,
        )
    )
    log_audit(db, current_user.email, current_user.role, "CREATE_COMPLAINT", target=cmp_id)
    db.commit()
    db.refresh(complaint)
    return complaint


@app.get("/api/complaints", response_model=List[ComplaintOut])
def list_complaints(
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    q = db.query(Complaint)
    if current_user.role != "ADMIN":
        q = q.filter(Complaint.submitted_by_id == current_user.id)
    return q.order_by(Complaint.created_at.desc()).all()


@app.get("/api/investigations", response_model=List[InvestigationOut])
def list_investigations(
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    q = db.query(Investigation)
    if current_user.role != "ADMIN":
        q = q.filter(Investigation.assigned_to_id == current_user.id)
    return q.order_by(Investigation.created_at.desc()).all()


@app.post("/api/investigations/{inv_id}/comments", response_model=CommentOut, status_code=201)
def add_investigation_comment(
    inv_id: str,
    payload: CommentCreate,
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    inv = db.query(Investigation).filter(Investigation.id == inv_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Investigation not found.")
    if current_user.role != "ADMIN" and inv.assigned_to_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not assigned to this investigation.")
    cmt = InvestigatorComment(
        investigation_id=inv_id,
        author_id=current_user.id,
        author_name=current_user.full_name,
        note=payload.note,
        decision=payload.decision,
    )
    db.add(cmt)
    log_audit(db, current_user.email, current_user.role, "ADD_COMMENT", target=inv_id)
    db.commit()
    db.refresh(cmt)
    return cmt


@app.get("/api/indicators", response_model=List[IndicatorOut])
def list_indicators(
    current_user: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    q = db.query(DigitalIndicator).join(Complaint)
    if current_user.role != "ADMIN":
        q = q.filter(Complaint.submitted_by_id == current_user.id)
    return q.order_by(DigitalIndicator.created_at.desc()).all()


@app.get("/api/historical/search", response_model=List[HistoricalMatchOut])
def search_historical(
    q: str = Query(..., min_length=2),
    _: User = Depends(require_investigator_or_admin),
    db: Session = Depends(get_db),
):
    term = f"%{q.strip().lower()}%"
    matches = (
        db.query(DigitalIndicator, Complaint)
        .join(Complaint, DigitalIndicator.complaint_id == Complaint.id)
        .filter(
            (DigitalIndicator.normalized_value.ilike(term))
            | (Complaint.title.ilike(term))
            | (Complaint.description.ilike(term))
        )
        .all()
    )
    results: List[HistoricalMatchOut] = []
    for ind, cmp in matches:
        results.append(
            HistoricalMatchOut(
                record_id=cmp.id,
                origin="Internal Historical Complaint",
                title=cmp.title,
                matched_indicator=ind.value,
                indicator_type=ind.indicator_type,
                observation_date=ind.observation_date or cmp.reported_date,
                source_provenance=f"SENTRIX Internal Archive ({cmp.id})",
                matching_evidence=f"Indicator {ind.value} ({ind.indicator_type}) recorded in {cmp.id}.",
                limitation_note="Shared indicator represents a potential relationship, not proof of a common perpetrator.",
            )
        )
    return results
