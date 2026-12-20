from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    full_name: str
    role: str
    organization: Optional[str] = None
    status: str
    is_active: bool
    created_at: datetime


class SignupRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=255)
    email: str
    password: str = Field(min_length=8)
    organization: Optional[str] = None


class UserCreate(BaseModel):
    email: str
    full_name: str
    password: str = Field(min_length=6)
    role: str = "INVESTIGATOR"


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None
    is_active: Optional[bool] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class IndicatorOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    complaint_id: str
    indicator_type: str
    value: str
    normalized_value: str
    source: str
    lookup_status: str
    reputation: Optional[str] = None
    observation_date: Optional[str] = None
    evidence_ref: str


class ComplaintCreate(BaseModel):
    title: str = Field(min_length=3, max_length=255)
    description: str = Field(min_length=15)
    category: str
    reported_date: str


class ComplaintOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: str
    category: str
    reported_date: str
    status: str
    submitted_by_id: int
    created_at: datetime
    indicators: List[IndicatorOut] = []


class AgentExecutionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    agent_name: str
    role: str
    status: str
    task_description: str
    execution_result: Optional[str] = None
    confidence: Optional[float] = None
    uncertainties: Optional[str] = None
    evidence_sources: Optional[str] = None
    error: Optional[str] = None
    last_run_at: Optional[datetime] = None


class CommentCreate(BaseModel):
    note: str = Field(min_length=3)
    decision: str = "Pending"


class CommentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    author_name: str
    note: str
    decision: str
    created_at: datetime


class InvestigationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    complaint_id: str
    title: str
    status: str
    summary: str
    assigned_to_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    agent_executions: List[AgentExecutionOut] = []
    comments: List[CommentOut] = []


class AssignInvestigationRequest(BaseModel):
    assigned_to_id: int


class HistoricalMatchOut(BaseModel):
    record_id: str
    origin: str  # "Internal Historical Complaint"
    title: str
    matched_indicator: str
    indicator_type: str
    observation_date: str
    source_provenance: str
    matching_evidence: str
    limitation_note: str


class IntelligenceSourceCreate(BaseModel):
    name: str
    source_type: str
    is_enabled: bool = True


class IntelligenceSourceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    source_type: str
    is_enabled: bool
    has_api_key: bool
    status: str


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    actor_email: str
    actor_role: str
    action: str
    target: Optional[str] = None
    details: Optional[str] = None
    created_at: datetime
