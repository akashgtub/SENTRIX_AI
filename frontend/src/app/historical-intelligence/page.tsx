"use client";

import React, { useState } from "react";
import { History, Search, AlertCircle } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";

export default function HistoricalIntelligencePage() {
  const { historicalIncidents } = usePlatform();
  const [query, setQuery] = useState("");
  const [originFilter, setOriginFilter] = useState("All");

  const filtered = historicalIncidents.filter((h) => {
    const matchesQuery =
      h.title.toLowerCase().includes(query.toLowerCase()) ||
      h.matchedIndicators.some((i) =>
        i.toLowerCase().includes(query.toLowerCase())
      ) ||
      h.matchingEvidence.toLowerCase().includes(query.toLowerCase());
    const matchesOrigin =
      originFilter === "All" || h.origin === originFilter;
    return matchesQuery && matchesOrigin;
  });

  return (
    <div>
      <PageHeader
        title="Historical Intelligence"
        description="Search previously observed cybercrime incidents and recurring indicators. Internal case archives are clearly separated from external public threat intelligence."
      />

      <Card className="p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#526863] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search historical incidents by URL, domain, IP, email, or keyword..."
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#D5E0DA] bg-[#F5F0E6]/40 text-sm focus:outline-none focus:border-[#124E4A]"
            />
          </div>
          <select
            value={originFilter}
            onChange={(e) => setOriginFilter(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm"
          >
            <option value="All">All Sources</option>
            <option value="Internal Historical Complaint">
              Internal Historical Complaints
            </option>
            <option value="External Public Threat Intel">
              External Public Threat Intel
            </option>
          </select>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title="No Historical Matches Found"
          description="Historical incident records and recurring indicator matches will appear here once indexed, or when Demo Mode is enabled."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filtered.map((item) => (
            <Card key={item.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-mono text-xs font-semibold text-[#124E4A]">
                      {item.id}
                    </span>
                    <Badge
                      variant={
                        item.origin === "Internal Historical Complaint"
                          ? "teal"
                          : "amber"
                      }
                    >
                      {item.origin}
                    </Badge>
                  </div>
                  <h3 className="text-base font-bold text-[#102A27]">
                    {item.title}
                  </h3>
                </div>
                <Badge variant="sage">Confidence: {item.confidence}</Badge>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs bg-[#F5F0E6] p-3 rounded-lg border border-[#D5E0DA]">
                <div>
                  <span className="text-[#526863] block">First Observed</span>
                  <span className="font-semibold text-[#102A27]">
                    {item.firstObserved || "Unknown"}
                  </span>
                </div>
                <div>
                  <span className="text-[#526863] block">Last Observed</span>
                  <span className="font-semibold text-[#102A27]">
                    {item.lastObserved || "Unknown"}
                  </span>
                </div>
                <div>
                  <span className="text-[#526863] block">Recurrences</span>
                  <span className="font-semibold text-[#124E4A]">
                    {item.recurrenceCount} sighting(s)
                  </span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-[#124E4A] mb-1.5">
                  Matched Indicators
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {item.matchedIndicators.map((ind) => (
                    <span
                      key={ind}
                      className="font-mono text-xs px-2.5 py-1 rounded bg-[#DCE8E2] text-[#124E4A]"
                    >
                      {ind}
                    </span>
                  ))}
                </div>
              </div>

              <div className="text-xs text-[#102A27]">
                <span className="font-semibold text-[#124E4A]">
                  Matching Evidence:{" "}
                </span>
                {item.matchingEvidence}
              </div>

              <div className="text-xs text-[#92400E] bg-[#FEF3C7]/60 border border-[#FDE68A] rounded-lg p-2.5 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Limitations: </span>
                  {item.limitations}
                </div>
              </div>

              <div className="text-[11px] text-[#526863] pt-2 border-t border-[#DCE8E2]">
                Source Attribution: {item.sourceAttribution}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
