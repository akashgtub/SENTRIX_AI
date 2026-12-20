from typing import Dict, List, Optional

from app.agents.base import BaseAgent
from app.agents.complaint_agent.agent import ComplaintIntelligenceAgent
from app.agents.correlation.agent import CorrelationAgent
from app.agents.historical_intelligence.agent import HistoricalIntelligenceAgent
from app.agents.intelligence_report.agent import IntelligenceReportAgent
from app.agents.llm.ollama_client import OllamaClient
from app.agents.threat_intelligence.agent import ThreatIntelligenceAgent
from app.agents.url_intelligence.agent import URLIntelligenceAgent


class AgentRegistry:
    def __init__(self):
        self._agents: Dict[str, BaseAgent] = {}
        for agent in [
            ComplaintIntelligenceAgent(),
            URLIntelligenceAgent(),
            ThreatIntelligenceAgent(),
            HistoricalIntelligenceAgent(),
            CorrelationAgent(),
            IntelligenceReportAgent(),
        ]:
            self.register(agent)

    def register(self, agent: BaseAgent) -> None:
        self._agents[agent.agent_id] = agent

    def get(self, agent_id: str) -> Optional[BaseAgent]:
        return self._agents.get(agent_id)

    def list_metadata(self) -> List[Dict[str, str]]:
        return [
            {
                "agent_id": a.agent_id,
                "name": a.name,
                "description": a.description,
                "version": a.version,
            }
            for a in self._agents.values()
        ]

    def health(self) -> Dict[str, object]:
        ollama = OllamaClient().check_health()
        return {
            "registered_agents": len(self._agents),
            "ollama": ollama,
        }


agent_registry = AgentRegistry()
