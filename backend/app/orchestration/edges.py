from app.orchestration.state import OrchestrationState


def route_on_status(state: OrchestrationState) -> str:
    if state.get("execution_status") == "FAILED":
        return "failure_handler"
    return "continue"
