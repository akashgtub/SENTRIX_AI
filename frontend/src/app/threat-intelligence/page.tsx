"use client";

import React, { useState } from "react";
import { ShieldAlert, Search } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ThreatIntelligencePage() {
  const { indicators } = usePlatform();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");

  const filtered = indicators.filter((ind) => {
    const matchesSearch =
      ind.value.toLowerCase().includes(search.toLowerCase()) ||
      ind.source.toLowerCase().includes(search.toLowerCase()) ||
      (ind.reputation || "").toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "All" || ind.type === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div>
      <PageHeader
        title="Threat Intelligence"
        description="Inspect extracted URLs, domains, IP addresses, and email indicators with source provenance and lookup status."
      />

      <Card className="p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#526863] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by indicator value, source, or reputation..."
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#D5E0DA] bg-[#F5F0E6]/40 text-sm focus:outline-none focus:border-[#124E4A]"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm"
          >
            <option value="All">All Indicator Types</option>
            <option value="URL">URL</option>
            <option value="Domain">Domain</option>
            <option value="IP">IP Address</option>
            <option value="Email">Email</option>
          </select>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No Threat Indicators Available"
          description="Threat intelligence lookups appear here once complaints are processed by the Threat Intelligence Agent, or when Demo Mode is enabled."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCE8E2] text-xs font-semibold text-[#526863] bg-[#F5F0E6]/50">
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Indicator Value</th>
                  <th className="py-3 px-4">Intelligence Source</th>
                  <th className="py-3 px-4">Lookup Status</th>
                  <th className="py-3 px-4">Observed</th>
                  <th className="py-3 px-4">Reputation</th>
                  <th className="py-3 px-4">Evidence Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE8E2] text-sm">
                {filtered.map((ind) => (
                  <tr key={ind.id} className="hover:bg-[#DCE8E2]/25">
                    <td className="py-3.5 px-4">
                      <Badge variant="teal">{ind.type}</Badge>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#102A27] break-all max-w-xs">
                      {ind.value}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#526863]">
                      {ind.source}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant="sage">{ind.lookupStatus}</Badge>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#526863]">
                      {ind.observationDate || "—"}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#102A27]">
                      {ind.reputation || "Not provided"}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#124E4A]">
                      {ind.evidenceRef}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
