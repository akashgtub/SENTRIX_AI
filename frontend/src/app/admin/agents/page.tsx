"use client";

import React, { useEffect, useState } from "react";
import { Bot } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { OrchestrationPanel } from "@/components/orchestration/OrchestrationPanel";

interface AgentMeta {
  agent_id: string;
  name: string;
  description: string;
  version: string;
}

interface AgentHealth {
  registered_agents: number;
  ollama: {
    available: boolean;
    base_url: string;
    configured_model: string;
    model_installed: boolean;
  };
}

export default function AdminAgentsPage() {
  const [agents, setAgents] = useState<AgentMeta[]>([]);
  const [health, setHealth] = useState<AgentHealth | null>(null);

  useEffect(() => {
    apiFetch<AgentMeta[]>("/api/agents").then(setAgents).catch(() => {});
    apiFetch<AgentHealth>("/api/agents/health").then(setHealth).catch(() => {});
  }, []);

  return (
    <div>
      <PageHeader
        title="AI Agent Management & Orchestration"
        description="Monitor the 6 specialized intelligence agents, Ollama local inference connectivity, and LangGraph workflow executions."
      />

      {health && (
        <Card className="p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm">
            <span className="font-semibold text-[#124E4A]">Ollama Local Inference: </span>
            <span className="text-[#526863]">
              {health.ollama.base_url} ({health.ollama.configured_model})
            </span>
          </div>
          <Badge variant={health.ollama.available ? "teal" : "amber"}>
            {health.ollama.available
              ? "Connected"
              : "Unavailable (Deterministic Fallback Active)"}
          </Badge>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {agents.map((a) => (
          <Card key={a.agent_id} className="p-5">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-[#124E4A]" />
                <h3 className="font-bold text-sm text-[#124E4A]">{a.name}</h3>
              </div>
              <Badge variant="teal">v{a.version}</Badge>
            </div>
            <p className="text-xs font-mono text-[#526863] mb-2">{a.agent_id}</p>
            <p className="text-xs text-[#102A27]">{a.description}</p>
          </Card>
        ))}
      </div>

      <OrchestrationPanel allowRun={false} />
    </div>
  );
}
