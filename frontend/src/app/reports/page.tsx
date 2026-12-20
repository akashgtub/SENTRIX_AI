"use client";

import React from "react";
import { FileText, Download, AlertTriangle } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ReportsPage() {
  const { reports } = usePlatform();

  return (
    <div>
      <PageHeader
        title="Intelligence Reports"
        description="Structured, evidence-backed investigation reports with confidence levels, uncertainties, and human review status."
      />

      {reports.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No Intelligence Reports Generated"
          description="Reports are compiled by the Intelligence Report Agent once an investigation completes. Enable Demo Mode to inspect a sample report."
        />
      ) : (
        <div className="space-y-6">
          {reports.map((rpt) => (
            <Card key={rpt.id}>
              <CardHeader
                title={rpt.title}
                subtitle={`Report ID: ${rpt.id} • Investigation: ${rpt.investigationId} • Generated: ${rpt.generatedAt ?? "N/A"}`}
                action={
                  <div className="flex items-center gap-2">
                    <Badge variant="amber">{rpt.humanReviewStatus}</Badge>
                    <button
                      type="button"
                      disabled
                      title="PDF export will be enabled when the Milestone 2 backend is connected"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#F5F0E6] text-[#526863] border border-[#D5E0DA] cursor-not-allowed"
                    >
                      <Download className="w-3.5 h-3.5" />
                      PDF Export (Backend Pending)
                    </button>
                  </div>
                }
              />

              <div className="p-5 space-y-5 text-sm">
                <div>
                  <h4 className="text-xs font-semibold text-[#124E4A] uppercase tracking-wider mb-1">
                    Incident Summary
                  </h4>
                  <p className="text-[#102A27] leading-relaxed">
                    {rpt.incidentSummary}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="p-4 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA]">
                    <h4 className="text-xs font-semibold text-[#124E4A] uppercase tracking-wider mb-2">
                      Extracted Indicators
                    </h4>
                    <ul className="space-y-1 font-mono text-xs text-[#102A27]">
                      {rpt.extractedIndicators.map((ind) => (
                        <li key={ind} className="break-all">
                          • {ind}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA]">
                    <h4 className="text-xs font-semibold text-[#124E4A] uppercase tracking-wider mb-2">
                      Recommended Investigation Steps
                    </h4>
                    <ul className="space-y-1 text-xs text-[#102A27] list-disc list-inside">
                      {rpt.recommendedSteps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-[#FEF3C7]/60 border border-[#FDE68A] text-xs text-[#92400E]">
                  <div className="font-semibold flex items-center gap-1.5 mb-1">
                    <AlertTriangle className="w-4 h-4" />
                    Confidence & Uncertainties ({rpt.confidenceLevel})
                  </div>
                  <ul className="list-disc list-inside space-y-0.5">
                    {rpt.uncertainties.map((u, i) => (
                      <li key={i}>{u}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
