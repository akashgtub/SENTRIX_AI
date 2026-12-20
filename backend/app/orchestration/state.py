from typing import Any, Dict, List, Optional, TypedDict


class OrchestrationState(TypedDict):
    workflow_id: str
    investigation_id: str
    user_id: int
    organization: Optional[str]
    input_data: Dict[str, Any]
    collected_intelligence: List[Dict[str, Any]]
    processed_data: Dict[str, Any]
    analysis_results: Dict[str, Any]
    identified_indicators: List[Dict[str, str]]
    execution_status: str  # PENDING | RUNNING | COMPLETED | FAILED
    current_step: str
    error_details: Optional[str]
    timestamps: Dict[str, str]
    node_logs: List[Dict[str, Any]]
