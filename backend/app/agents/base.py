import time
from abc import ABC, abstractmethod
from typing import Any, Dict, Optional

from sqlalchemy.orm import Session

from app.agents.schemas import AgentResult


class BaseAgent(ABC):
    agent_id: str = ""
    name: str = ""
    description: str = ""
    version: str = "1.0.0"

    @abstractmethod
    def _run(
        self,
        input_data: Dict[str, Any],
        db: Optional[Session] = None,
        context: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Execute agent logic and return output dict."""

    def execute(
        self,
        input_data: Dict[str, Any],
        db: Optional[Session] = None,
        context: Optional[Dict[str, Any]] = None,
    ) -> AgentResult:
        start = time.perf_counter()
        try:
            res = self._run(input_data, db=db, context=context)
            duration_ms = int((time.perf_counter() - start) * 1000)
            return AgentResult(
                agent_id=self.agent_id,
                name=self.name,
                status="completed",
                duration_ms=duration_ms,
                output=res.get("output", {}),
                confidence=res.get("confidence", 0.5),
                evidence_refs=res.get("evidence_refs", []),
                inference_mode=res.get("inference_mode", "deterministic"),
            )
        except Exception as exc:
            duration_ms = int((time.perf_counter() - start) * 1000)
            return AgentResult(
                agent_id=self.agent_id,
                name=self.name,
                status="failed",
                duration_ms=duration_ms,
                output={},
                confidence=0.0,
                evidence_refs=[],
                inference_mode="deterministic",
                error=str(exc),
            )
