"use client";

import React from "react";
import { Bot } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { UNCONNECTED_AGENTS } from "@/data/demoData";

export default function AdminAgentsPage() {
  return (
    <div>
      <PageHeader
        title="AI Agent Monitor"
        description="Operational status of the 6 specialized investigation agents. LangGraph + Ollama execution is deferred to Milestone 3."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {UNCONNECTED_AGENTS.map((a) => (
          <Card key={a.id} className="p-5">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-[#124E4A]" />
                <h3 className="font-bold text-sm text-[#124E4A]">{a.name}</h3>
              </div>
              <Badge variant="neutral">Idle / Milestone 3</Badge>
            </div>
            <p className="text-xs text-[#526863] mb-2">{a.role}</p>
            <p className="text-xs text-[#102A27]">{a.taskDescription}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
