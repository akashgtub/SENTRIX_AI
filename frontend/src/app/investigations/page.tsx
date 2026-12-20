"use client";

import React, { useState } from "react";
import {
  SearchCheck,
  Bot,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Unplug,
  MessageSquarePlus,
} from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { AgentStatus, InvestigatorComment } from "@/types/intelligence";

function AgentStatusBadge({ status }: { status: AgentStatus }) {
  switch (status) {
    case "completed":
      return (
        <Badge variant="teal">
          <CheckCircle2 className="w-3 h-3" /> Completed
        </Badge>
      );
    case "running":
      return (
        <Badge variant="amber">
          <Clock className="w-3 h-3" /> Running
        </Badge>
      );
    case "failed":
      return (
        <Badge variant="red">
          <XCircle className="w-3 h-3" /> Failed
        </Badge>
      );
    case "idle":
      return <Badge variant="sage">Idle</Badge>;
    case "unconnected":
    default:
      return (
        <Badge variant="neutral">
          <Unplug className="w-3 h-3" /> Unconnected
        </Badge>
      );
  }
}

export default function InvestigationsPage() {
  const { investigations, complaints } = usePlatform();
  const [selectedInvId, setSelectedInvId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [decision, setDecision] =
    useState<InvestigatorComment["decision"]>("Pending");
  const [localComments, setLocalComments] = useState<InvestigatorComment[]>([]);

  const activeInv =
    investigations.find((i) => i.id === selectedInvId) ||
    investigations[0] ||
    null;

  const linkedComplaint = activeInv
    ? complaints.find((c) => c.id === activeInv.complaintId)
    : null;

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setLocalComments((prev) => [
      {
        id: `local-cmt-${prev.length + 1}`,
        author: "Investigator (Session)",
        timestamp: "Just now",
        note: commentText.trim(),
        decision,
      },
      ...prev,
    ]);
    setCommentText("");
  };

  return (
    <div>
      <PageHeader
        title="Investigation Workspace"
        description="Inspect multi-agent triage outputs, evidence provenance, confidence & uncertainty, and record human investigator decisions."
      />

      {!activeInv ? (
        <EmptyState
          icon={SearchCheck}
          title="No Active Investigations"
          description="Submit a complaint or enable Demo Mode to inspect the 6-agent investigation workspace."
        />
      ) : (
        <div className="space-y-6">
          {/* Investigation Selector & Summary */}
          <Card className="p-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#124E4A] bg-[#DCE8E2] px-2.5 py-0.5 rounded">
                    {activeInv.id}
                  </span>
                  <Badge variant="amber">{activeInv.status}</Badge>
                </div>
                <h2 className="text-lg font-bold text-[#102A27] mt-1.5">
                  {activeInv.title}
                </h2>
                <p className="text-sm text-[#526863] mt-1">
                  {activeInv.summary}
                </p>
              </div>
              {investigations.length > 1 && (
                <select
                  value={activeInv.id}
                  onChange={(e) => setSelectedInvId(e.target.value)}
                  className="px-3.5 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm"
                >
                  {investigations.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.id} — {inv.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </Card>

          {/* Original Complaint & Extracted Entities */}
          {linkedComplaint && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader
                  title="Original Complaint"
                  subtitle={`Complaint ID: ${linkedComplaint.id} • Reported ${linkedComplaint.reportedDate}`}
                />
                <div className="p-5 text-sm text-[#526863] leading-relaxed">
                  {linkedComplaint.description}
                </div>
              </Card>

              <Card>
                <CardHeader
                  title="Extracted Digital Indicators"
                  subtitle="URLs, domains, IPs, and email addresses"
                />
                <div className="p-5">
                  {linkedComplaint.extractedIndicators.length === 0 ? (
                    <p className="text-sm text-[#526863] italic">
                      No indicators extracted yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {linkedComplaint.extractedIndicators.map((ind) => (
                        <div
                          key={ind.id}
                          className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA]"
                        >
                          <div className="min-w-0">
                            <span className="text-[11px] font-semibold text-[#124E4A] uppercase">
                              {ind.type}
                            </span>
                            <p className="font-mono text-xs text-[#102A27] truncate">
                              {ind.value}
                            </p>
                          </div>
                          <Badge variant="sage">{ind.lookupStatus}</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            </div>
          )}

          {/* 6-Agent Execution Panel */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-[#124E4A] flex items-center gap-2">
                <Bot className="w-5 h-5" />
                Multi-Agent Investigation Pipeline (6 Specialized Agents)
              </h3>
              <span className="text-xs text-[#526863]">
                AI findings require human validation
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeInv.agents.map((agent) => (
                <Card key={agent.id} className="p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <h4 className="text-sm font-bold text-[#124E4A]">
                          {agent.name}
                        </h4>
                        <p className="text-xs text-[#526863]">{agent.role}</p>
                      </div>
                      <AgentStatusBadge status={agent.status} />
                    </div>

                    <p className="text-xs text-[#526863] mb-3">
                      {agent.taskDescription}
                    </p>

                    {agent.executionResult ? (
                      <div className="p-3 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA] text-xs text-[#102A27] mb-3">
                        <span className="font-semibold text-[#124E4A] block mb-1">
                          Result:
                        </span>
                        {agent.executionResult}
                      </div>
                    ) : (
                      <div className="p-3 rounded-lg bg-[#F5F0E6]/60 border border-dashed border-[#D5E0DA] text-xs text-[#526863] italic mb-3">
                        No execution output — awaiting backend orchestrator.
                      </div>
                    )}

                    {agent.uncertainties.length > 0 && (
                      <div className="text-xs text-[#92400E] bg-[#FEF3C7]/60 border border-[#FDE68A] rounded-lg p-2.5 mb-3">
                        <div className="font-semibold flex items-center gap-1 mb-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Uncertainty & Limitations
                        </div>
                        <ul className="list-disc list-inside space-y-0.5">
                          {agent.uncertainties.map((u, idx) => (
                            <li key={idx}>{u}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[#DCE8E2] flex items-center justify-between text-[11px] text-[#526863]">
                    <span>
                      Confidence:{" "}
                      {agent.confidence !== null
                        ? `${Math.round(agent.confidence * 100)}%`
                        : "N/A"}
                    </span>
                    <span>
                      {agent.evidenceSources.length} source(s)
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Investigator Review & Comments */}
          <Card>
            <CardHeader
              title="Investigator Review & Validation"
              subtitle="Human investigators make the final determination on AI-generated findings"
            />
            <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handleAddComment} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#124E4A] mb-1">
                    Review Decision
                  </label>
                  <select
                    value={decision}
                    onChange={(e) =>
                      setDecision(
                        e.target.value as InvestigatorComment["decision"]
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Validated">Validated</option>
                    <option value="Needs More Evidence">
                      Needs More Evidence
                    </option>
                    <option value="Dismissed">Dismissed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#124E4A] mb-1">
                    Investigator Notes
                  </label>
                  <textarea
                    rows={3}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Record validation notes, evidence gaps, or next steps..."
                    className="w-full px-3 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#124E4A] text-white hover:bg-[#0D3B38] cursor-pointer"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  Record Review Note
                </button>
              </form>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-[#124E4A] uppercase tracking-wider">
                  Review Log
                </h4>
                {[...localComments, ...activeInv.comments].length === 0 ? (
                  <p className="text-sm text-[#526863] italic">
                    No investigator comments recorded yet.
                  </p>
                ) : (
                  [...localComments, ...activeInv.comments].map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA] text-xs"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-[#124E4A]">
                          {c.author}
                        </span>
                        <Badge variant="sage">{c.decision}</Badge>
                      </div>
                      <p className="text-[#102A27]">{c.note}</p>
                      <span className="text-[11px] text-[#526863] block mt-1">
                        {c.timestamp}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
