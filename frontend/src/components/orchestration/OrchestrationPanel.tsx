"use client";

import React, { useEffect, useState } from "react";
import { Play, RefreshCw, AlertCircle, CheckCircle2, Clock, Download } from "lucide-react";
import { apiFetch, getToken } from "@/lib/api";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

interface WorkflowSummary {
  workflow_id: string;
  investigation_id: string;
  execution_status: string;
  current_step: string;
  error_details: string | null;
  created_at: string;
}

export function OrchestrationPanel({
  allowRun = true,
}: {
  allowRun?: boolean;
}) {
  const [runs, setRuns] = useState<WorkflowSummary[]>([]);
  const [investigationId, setInvestigationId] = useState("INV-2026-001");
  const [text, setText] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRuns = () => {
    apiFetch<WorkflowSummary[]>("/api/orchestration/runs")
      .then(setRuns)
      .catch(() => {});
  };

  useEffect(() => {
    loadRuns();
  }, []);

  const handleDownloadPdf = async (invId: string) => {
    const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const token = getToken();
    const res = await fetch(`${base}/api/investigations/${invId}/report/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${invId}_report.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setRunning(true);
    try {
      await apiFetch("/api/orchestration/run", {
        method: "POST",
        body: JSON.stringify({ investigation_id: investigationId, text }),
      });
      setText("");
      loadRuns();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Workflow execution failed");
    } finally {
      setRunning(false);
    }
  };

  return (
    <Card className="mt-6">
      <CardHeader
        title="LangGraph Orchestration Engine (Milestone 3A)"
        subtitle="Execute and monitor stateful multi-stage intelligence workflows"
        action={
          <button
            type="button"
            onClick={loadRuns}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#F5F0E6] text-[#124E4A] border border-[#D5E0DA] hover:bg-[#DCE8E2] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        }
      />

      <div className="p-5 space-y-5">
        {allowRun && (
          <form onSubmit={handleRun} className="space-y-3 bg-[#F5F0E6]/60 p-4 rounded-xl border border-[#D5E0DA]">
            {error && (
              <div className="p-2.5 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={investigationId}
                onChange={(e) => setInvestigationId(e.target.value)}
                placeholder="Investigation ID"
                className="px-3 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm"
              />
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste complaint text or indicators (min 10 chars)..."
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={running}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#124E4A] text-white hover:bg-[#0D3B38] disabled:opacity-60 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              {running ? "Executing Workflow..." : "Run Orchestration Workflow"}
            </button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DCE8E2] text-xs font-semibold text-[#526863]">
                <th className="py-2.5 px-3">Workflow ID</th>
                <th className="py-2.5 px-3">Investigation</th>
                <th className="py-2.5 px-3">Current Stage</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Error / Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE8E2] text-xs">
              {runs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#526863]">
                    No workflow runs recorded yet.
                  </td>
                </tr>
              ) : (
                runs.map((r) => (
                  <tr key={r.workflow_id}>
                    <td className="py-3 px-3 font-mono font-semibold text-[#124E4A]">
                      {r.workflow_id}
                    </td>
                    <td className="py-3 px-3 font-mono">{r.investigation_id}</td>
                    <td className="py-3 px-3">{r.current_step}</td>
                    <td className="py-3 px-3">
                      <Badge
                        variant={
                          r.execution_status === "COMPLETED"
                            ? "teal"
                            : r.execution_status === "FAILED"
                            ? "red"
                            : "amber"
                        }
                      >
                        {r.execution_status === "COMPLETED" && (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {r.execution_status === "RUNNING" && (
                          <Clock className="w-3 h-3" />
                        )}
                        {r.execution_status}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-[#526863]">
                      {r.error_details ?? "Completed"}
                      {r.execution_status === "COMPLETED" && (
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(r.investigation_id)}
                          className="ml-3 inline-flex items-center gap-1 text-[#124E4A] font-semibold hover:underline cursor-pointer"
                        >
                          <Download className="w-3 h-3" /> PDF
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
}
