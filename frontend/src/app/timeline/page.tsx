"use client";

import React from "react";
import { Clock } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";

export default function TimelinePage() {
  const { timelineEvents } = usePlatform();

  return (
    <div>
      <PageHeader
        title="Investigation Timeline"
        description="Chronological audit trail of complaint intake, indicator extraction, threat checks, historical matches, and human reviews."
      />

      {timelineEvents.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No Timeline Events Recorded"
          description="Timestamps are displayed only when available from actual investigation records. Enable Demo Mode to preview a complete investigation timeline."
        />
      ) : (
        <Card className="p-6">
          <div className="relative border-l-2 border-[#124E4A]/30 ml-3 space-y-6">
            {timelineEvents.map((ev) => (
              <div key={ev.id} className="relative pl-6">
                <span className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-[#124E4A] border-4 border-[#F5F0E6]" />
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <Badge variant="teal">{ev.stage}</Badge>
                  <span className="text-xs font-mono text-[#526863]">
                    {ev.timestamp ?? "Timestamp unavailable"}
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
