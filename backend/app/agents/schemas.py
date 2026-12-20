from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class AgentResult(BaseModel):
    agent_id: str
    name: str
    status: str  # completed | failed
    duration_ms: int
    output: Dict[str, Any] = Field(default_factory=dict)
    confidence: float = 0.0
    evidence_refs: List[str] = Field(default_factory=list)
    inference_mode: str = "deterministic"  # deterministic | ollama | hybrid
    error: Optional[str] = None
