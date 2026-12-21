from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=False)
    hashed_password = Column(String(512), nullable=False)
    role = Column(String(32), nullable=False, default="INVESTIGATOR")  # ADMIN | INVESTIGATOR
    organization = Column(String(255), nullable=True)
    status = Column(String(32), nullable=False, default="ACTIVE")  # PENDING | ACTIVE | DEACTIVATED
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    complaints = relationship("Complaint", back_populates="submitted_by_user")
    assigned_investigations = relationship(
        "Investigation", back_populates="assigned_to_user"
    )


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(String(64), primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(128), nullable=False)
    reported_date = Column(String(32), nullable=False)
    status = Column(String(64), default="Pending Triage", nullable=False)
    submitted_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    submitted_by_user = relationship("User", back_populates="complaints")
    indicators = relationship(
        "DigitalIndicator", back_populates="complaint", cascade="all, delete-orphan"
    )
    investigation = relationship(
        "Investigation", back_populates="complaint", uselist=False
    )


class DigitalIndicator(Base):
    __tablename__ = "digital_indicators"

    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(
        String(64), ForeignKey("complaints.id"), nullable=False, index=True
    )
    indicator_type = Column(String(32), nullable=False, index=True)  # URL | Domain | IP | Email
    value = Column(String(512), nullable=False, index=True)
    normalized_value = Column(String(512), nullable=False, index=True)
    source = Column(String(255), nullable=False)
    lookup_status = Column(String(64), default="Pending", nullable=False)
    reputation = Column(String(255), nullable=True)
    observation_date = Column(String(32), nullable=True)
    evidence_ref = Column(String(64), nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    complaint = relationship("Complaint", back_populates="indicators")


class Investigation(Base):
    __tablename__ = "investigations"

    id = Column(String(64), primary_key=True, index=True)
    complaint_id = Column(
        String(64), ForeignKey("complaints.id"), unique=True, nullable=False
    )
    title = Column(String(255), nullable=False)
    status = Column(String(64), default="Active", nullable=False)
    summary = Column(Text, nullable=False)
    assigned_to_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    complaint = relationship("Complaint", back_populates="investigation")
    assigned_to_user = relationship(
        "User", back_populates="assigned_investigations"
    )
    agent_executions = relationship(
        "AgentExecution",
        back_populates="investigation",
        cascade="all, delete-orphan",
    )
    comments = relationship(
        "InvestigatorComment",
        back_populates="investigation",
        cascade="all, delete-orphan",
    )
    timeline_events = relationship(
        "TimelineEvent",
        back_populates="investigation",
        cascade="all, delete-orphan",
    )


class AgentExecution(Base):
    __tablename__ = "agent_executions"

    id = Column(Integer, primary_key=True, index=True)
    investigation_id = Column(
        String(64), ForeignKey("investigations.id"), nullable=False, index=True
    )
    agent_name = Column(String(128), nullable=False)
    role = Column(String(255), nullable=False)
    status = Column(String(32), default="idle", nullable=False)  # idle | running | completed | failed | unconnected
    task_description = Column(Text, nullable=False)
    execution_result = Column(Text, nullable=True)
    confidence = Column(Float, nullable=True)
    uncertainties = Column(Text, nullable=True)
    evidence_sources = Column(Text, nullable=True)
    error = Column(Text, nullable=True)
    last_run_at = Column(DateTime, nullable=True)

    investigation = relationship("Investigation", back_populates="agent_executions")


class InvestigatorComment(Base):
    __tablename__ = "investigator_comments"

    id = Column(Integer, primary_key=True, index=True)
    investigation_id = Column(
        String(64), ForeignKey("investigations.id"), nullable=False, index=True
    )
    author_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    author_name = Column(String(255), nullable=False)
    note = Column(Text, nullable=False)
    decision = Column(String(64), default="Pending", nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    investigation = relationship("Investigation", back_populates="comments")


class TimelineEvent(Base):
    __tablename__ = "timeline_events"

    id = Column(Integer, primary_key=True, index=True)
    investigation_id = Column(
        String(64), ForeignKey("investigations.id"), nullable=False, index=True
    )
    stage = Column(String(128), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    actor = Column(String(128), nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    investigation = relationship("Investigation", back_populates="timeline_events")


class IntelligenceSource(Base):
    __tablename__ = "intelligence_sources"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128), unique=True, nullable=False)
    source_type = Column(String(64), nullable=False)  # Public Feed | Passive DNS | WHOIS
    is_enabled = Column(Boolean, default=True, nullable=False)
    has_api_key = Column(Boolean, default=False, nullable=False)
    status = Column(String(64), default="Configured", nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    actor_email = Column(String(255), nullable=False, index=True)
    actor_role = Column(String(32), nullable=False)
    action = Column(String(128), nullable=False, index=True)
    target = Column(String(255), nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)


class WorkflowRun(Base):
    __tablename__ = "workflow_runs"

    workflow_id = Column(String(64), primary_key=True, index=True)
    investigation_id = Column(String(64), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    organization = Column(String(255), nullable=True)
    execution_status = Column(String(32), nullable=False, default="PENDING")
    current_step = Column(String(64), nullable=False, default="START")
    error_details = Column(Text, nullable=True)
    state_json = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)


class EvidenceItem(Base):
    __tablename__ = "evidence_items"

    id = Column(String(64), primary_key=True, index=True)
    investigation_id = Column(String(64), nullable=False, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    organization = Column(String(255), nullable=True)
    evidence_type = Column(String(64), nullable=False)
    source_attribution = Column(String(255), nullable=False)
    raw_content = Column(Text, nullable=False)
    sha256_hash = Column(String(64), nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    custody_events = relationship(
        "ChainOfCustodyEvent",
        back_populates="evidence",
        cascade="all, delete-orphan",
    )


class ChainOfCustodyEvent(Base):
    __tablename__ = "chain_of_custody_events"

    id = Column(Integer, primary_key=True, index=True)
    evidence_id = Column(
        String(64), ForeignKey("evidence_items.id"), nullable=False, index=True
    )
    actor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    actor_email = Column(String(255), nullable=False)
    action_type = Column(String(32), nullable=False)  # COLLECTION | REGISTRATION | ACCESS | TRANSFER | VERIFICATION | EXPORT
    previous_hash = Column(String(64), nullable=True)
    current_hash = Column(String(64), nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    evidence = relationship("EvidenceItem", back_populates="custody_events")


class FindingReview(Base):
    __tablename__ = "finding_reviews"

    id = Column(Integer, primary_key=True, index=True)
    finding_id = Column(String(64), nullable=False, index=True)
    investigation_id = Column(String(64), nullable=False, index=True)
    reviewer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    reviewer_email = Column(String(255), nullable=False)
    decision = Column(String(32), nullable=False)  # ACCEPTED | REJECTED | NEEDS_REVIEW
    reason = Column(Text, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
