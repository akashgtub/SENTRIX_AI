from datetime import datetime, timezone
from typing import Any, Dict

from app.orchestration.state import OrchestrationState
from app.services.extractor import extract_indicators


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _append_log(
    state: OrchestrationState, step: str, status: str, message: str
) -> list:
    logs = list(state.get("node_logs", []))
    logs.append(
        {
            "step": step,
            "status": status,
            "message": message,
            "timestamp": _now_iso(),
        }
    )
    return logs


def input_validation_node(state: OrchestrationState) -> Dict[str, Any]:
    step = "INPUT_VALIDATION"
    timestamps = dict(state.get("timestamps", {}))
    timestamps[step] = _now_iso()

    input_data = state.get("input_data") or {}
    text = str(input_data.get("text", "")).strip()

    if len(text) < 10:
        err = "Input validation failed: 'text' must be at least 10 characters."
        return {
            "current_step": step,
            "execution_status": "FAILED",
            "error_details": err,
            "timestamps": timestamps,
            "node_logs": _append_log(state, step, "FAILED", err),
        }

    return {
        "current_step": step,
        "execution_status": "RUNNING",
        "error_details": None,
        "timestamps": timestamps,
        "node_logs": _append_log(state, step, "COMPLETED", "Input validated."),
    }


def intelligence_collection_node(state: OrchestrationState) -> Dict[str, Any]:
    step = "INTELLIGENCE_COLLECTION"
    timestamps = dict(state.get("timestamps", {}))
    timestamps[step] = _now_iso()

    input_data = state.get("input_data") or {}
    if input_data.get("simulate_collection_failure"):
        err = "Simulated intelligence collection failure."
        return {
            "current_step": step,
            "execution_status": "FAILED",
            "error_details": err,
            "timestamps": timestamps,
            "node_logs": _append_log(state, step, "FAILED", err),
        }

    text = str(input_data.get("text", ""))
    indicators = extract_indicators(text)

    # Safe mock intelligence enrichment (explicitly marked simulated=True)
    collected = [
        {
            "indicator": ind["value"],
            "type": ind["type"],
            "provider": "SafeMockThreatProvider (Milestone 3A)",
            "simulated": True,
            "note": "Simulated enrichment; no external network call performed.",
        }
        for ind in indicators
    ]

    return {
        "current_step": step,
        "identified_indicators": indicators,
        "collected_intelligence": collected,
        "timestamps": timestamps,
        "node_logs": _append_log(
            state,
            step,
            "COMPLETED",
            f"Extracted {len(indicators)} indicator(s) and collected simulated context.",
        ),
    }


def data_processing_node(state: OrchestrationState) -> Dict[str, Any]:
    step = "DATA_PROCESSING"
    timestamps = dict(state.get("timestamps", {}))
    timestamps[step] = _now_iso()

    indicators = state.get("identified_indicators", [])
    by_type: Dict[str, int] = {}
    for ind in indicators:
        t = ind.get("type", "Unknown")
        by_type[t] = by_type.get(t, 0) + 1

    processed = {
        "total_indicators": len(indicators),
        "counts_by_type": by_type,
        "normalized_values": [ind.get("normalized", "") for ind in indicators],
    }

    return {
        "current_step": step,
        "processed_data": processed,
        "timestamps": timestamps,
        "node_logs": _append_log(
            state,
            step,
            "COMPLETED",
            f"Processed {len(indicators)} indicator(s).",
        ),
    }


def analysis_node(state: OrchestrationState) -> Dict[str, Any]:
    step = "ANALYSIS"
    timestamps = dict(state.get("timestamps", {}))
    timestamps[step] = _now_iso()

    processed = state.get("processed_data", {})
    total = processed.get("total_indicators", 0)

    analysis = {
        "summary": f"Analyzed {total} extracted digital indicator(s) in Milestone 3A foundation mode.",
        "confidence": "Low (Simulated Provider)",
        "uncertainties": [
            "External threat intelligence feeds are simulated in Milestone 3A.",
            "Human investigator validation is required.",
        ],
    }

    return {
        "current_step": step,
        "analysis_results": analysis,
        "timestamps": timestamps,
        "node_logs": _append_log(
            state, step, "COMPLETED", "Analysis completed with uncertainty notes."
        ),
    }


def result_aggregation_node(state: OrchestrationState) -> Dict[str, Any]:
    step = "RESULT_AGGREGATION"
    timestamps = dict(state.get("timestamps", {}))
    timestamps[step] = _now_iso()

    return {
        "current_step": step,
        "execution_status": "COMPLETED",
        "timestamps": timestamps,
        "node_logs": _append_log(
            state, step, "COMPLETED", "Workflow results aggregated."
        ),
    }


def failure_handler_node(state: OrchestrationState) -> Dict[str, Any]:
    step = "FAILURE_HANDLER"
    timestamps = dict(state.get("timestamps", {}))
    timestamps[step] = _now_iso()

    return {
        "current_step": step,
        "execution_status": "FAILED",
        "timestamps": timestamps,
        "node_logs": _append_log(
            state,
            step,
            "FAILED",
            state.get("error_details") or "Workflow failed.",
        ),
    }
