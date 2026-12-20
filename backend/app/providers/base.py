from abc import ABC, abstractmethod
from typing import Any, Dict


class ExternalIntelProvider(ABC):
    provider_name: str = ""

    @abstractmethod
    def lookup(self, indicator_type: str, value: str) -> Dict[str, Any]:
        """Lookup indicator and return structured provenance result."""
