"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Clock, SkipBack, SkipForward, RotateCcw } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";

interface ForensicsEvent {
  id: string;
  timestamp: string;
  category: string;
  severity: string;
  title: string;
  description: string;
  source_attribution: string;
  actor: string;
  evidence_ref: string;
  observed: boolean;
}

export default function TimelinePage() {
  const { demoMode } = usePlatform();
  const [events, setEvents] = useState<ForensicsEvent[]>([]);
  const [category, setCategory] = useState("All");
  const [severity, setSeverity] = useState("All");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [playbackIdx, setPlaybackIdx] = useState<number | null>(null);

  const loadEvents = useCallback(async () => {
    if (demoMode) return;
    try {
      const params = new URLSearchParams();
      if (category !== "All") params.set("category", category);
      if (severity !== "All") params.set("severity", severity);
      params.set("order", order);
      const data = await apiFetch<ForensicsEvent[]>(
        `/api/timeline/events?${params.toString()}`
      );
      setEvents(data);
    } catch {
      setEvents([]);
    }
  }, [demoMode, category, severity, order]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const displayedEvents =
    playbackIdx !== null ? events.slice(0, playbackIdx + 1) : events;

  return (
    <div>
      <PageHeader
        title="Digital Forensics Timeline"
        description="Chronological audit trail of observed complaint, indicator, custody, and AI orchestration events."
      />

      <Card className="p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Timeline Category Filter"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm"
          >
            <option value="All">All Categories</option>
            <option value="Complaint Submission">Complaint Submission</option>
            <option value="Indicator Discovery">Indicator Discovery</option>
            <option value="AI Agent Execution">AI Agent Execution</option>
          </select>

          <select
            aria-label="Timeline Severity Filter"
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm"
          >
            <option value="All">All Severities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            aria-label="Timeline Sort Order"
            value={order}
            onChange={(e) => setOrder(e.target.value as "asc" | "desc")}
            className="px-3 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm"
          >
            <option value="desc">Newest First</option>
            <option value="asc">Oldest First (Playback)</option>
          </select>
        </div>

        {events.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setPlaybackIdx((prev) =>
                  prev === null ? 0 : Math.max(0, prev - 1)
                )
              }
              className="p-2 rounded-lg border border-[#D5E0DA] bg-white hover:bg-[#DCE8E2] cursor-pointer"
              aria-label="Playback Step Back"
            >
              <SkipBack className="w-4 h-4 text-[#124E4A]" />
            </button>
            <button
              type="button"
              onClick={() =>
                setPlaybackIdx((prev) =>
                  prev === null ? 0 : Math.min(events.length - 1, prev + 1)
                )
              }
              className="p-2 rounded-lg border border-[#D5E0DA] bg-white hover:bg-[#DCE8E2] cursor-pointer"
              aria-label="Playback Step Forward"
            >
              <SkipForward className="w-4 h-4 text-[#124E4A]" />
            </button>
            <button
              type="button"
              onClick={() => setPlaybackIdx(null)}
              className="p-2 rounded-lg border border-[#D5E0DA] bg-white hover:bg-[#DCE8E2] cursor-pointer"
              aria-label="Reset Playback"
            >
              <RotateCcw className="w-4 h-4 text-[#124E4A]" />
            </button>
          </div>
        )}
      </Card>

      {displayedEvents.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No Timeline Events Recorded"
          description="Observed timestamps appear here as complaints, evidence, and workflows are recorded."
        />
      ) : (
        <Card className="p-6">
          <div className="relative border-l-2 border-[#124E4A]/30 ml-3 space-y-6">
            {displayedEvents.map((ev) => (
              <div key={ev.id} className="relative pl-6">
                <span className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-[#124E4A] border-4 border-[#F5F0E6]" />
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <Badge variant="teal">{ev.category}</Badge>
                  <Badge variant={ev.severity === "High" ? "red" : "sage"}>
                    {ev.severity}
                  </Badge>
                  <span className="text-xs font-mono text-[#526863]">
                    {new Date(ev.timestamp).toLocaleString()}
                  </span>
                  <span className="text-xs text-[#526863]">• {ev.actor}</span>
                </div>
                <h3 className="text-sm font-bold text-[#102A27]">{ev.title}</h3>
                <p className="text-sm text-[#526863] mt-0.5">
                  {ev.description}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
