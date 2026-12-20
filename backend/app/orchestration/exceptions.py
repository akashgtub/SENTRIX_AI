class OrchestrationError(Exception):
    """Base exception for SENTRIX AI orchestration."""


class InputValidationError(OrchestrationError):
    """Raised when workflow input fails validation."""


class NodeExecutionError(OrchestrationError):
    """Raised when a graph node fails during execution."""


class WorkflowNotFoundError(OrchestrationError):
    """Raised when a requested workflow ID does not exist."""


class WorkflowAccessDeniedError(OrchestrationError):
    """Raised when a user is not authorized to access a workflow."""
