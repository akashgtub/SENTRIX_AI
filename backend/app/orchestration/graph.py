from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph

from app.orchestration.edges import route_on_status
from app.orchestration.nodes import (
    analysis_node,
    data_processing_node,
    failure_handler_node,
    input_validation_node,
    intelligence_collection_node,
    result_aggregation_node,
)
from app.orchestration.state import OrchestrationState


def build_orchestration_graph(checkpointer=None):
    builder = StateGraph(OrchestrationState)

    builder.add_node("INPUT_VALIDATION", input_validation_node)
    builder.add_node("INTELLIGENCE_COLLECTION", intelligence_collection_node)
    builder.add_node("DATA_PROCESSING", data_processing_node)
    builder.add_node("ANALYSIS", analysis_node)
    builder.add_node("RESULT_AGGREGATION", result_aggregation_node)
    builder.add_node("failure_handler", failure_handler_node)

    builder.add_edge(START, "INPUT_VALIDATION")
    builder.add_conditional_edges(
        "INPUT_VALIDATION",
        route_on_status,
        {"continue": "INTELLIGENCE_COLLECTION", "failure_handler": "failure_handler"},
    )
    builder.add_conditional_edges(
        "INTELLIGENCE_COLLECTION",
        route_on_status,
        {"continue": "DATA_PROCESSING", "failure_handler": "failure_handler"},
    )
    builder.add_edge("DATA_PROCESSING", "ANALYSIS")
    builder.add_edge("ANALYSIS", "RESULT_AGGREGATION")
    builder.add_edge("RESULT_AGGREGATION", END)
    builder.add_edge("failure_handler", END)

    return builder.compile(checkpointer=checkpointer or MemorySaver())
