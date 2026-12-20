"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export default function AdminSettingsPage() {
  const [health, setHealth] = useState<{
    backend: string;
    database: string;
    ollama: string;
  } | null>(null);

  useEffect(() => {
    apiFetch<{ backend: string; database: string; ollama: string }>("/api/admin/health")
      .then(setHealth)
      .catch(() => {});
  }, []);

  return (
    <div>
      <PageHeader
        title="Platform Settings & System Health"
        description="Monitor FastAPI backend, SQLite database, and local Ollama inference status."
      />
      <Card className="p-5 space-y-3 max-w-xl">
        <div className="flex items-center justify-between p-3 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA]">
          <span className="text-sm font-medium">FastAPI Backend</span>
          <Badge variant={health?.backend === "healthy" ? "teal" : "neutral"}>
            {health?.backend ?? "Unchecked"}
          </Badge>
        </div>
        <div className="flex items-center justify-between p-3 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA]">
          <span className="text-sm font-medium">SQLite Database</span>
          <Badge variant={health?.database === "connected" ? "teal" : "neutral"}>
            {health?.database ?? "Unchecked"}
          </Badge>
        </div>
        <div className="flex items-center justify-between p-3 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA]">
          <span className="text-sm font-medium">Ollama Local Inference</span>
          <Badge variant="neutral">{health?.ollama ?? "Unconnected"}</Badge>
        </div>
      </Card>
    </div>
  );
}
