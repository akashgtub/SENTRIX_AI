"use client";

import React from "react";
import Link from "next/link";
import {
  FileWarning,
  SearchCheck,
  History,
  ShieldAlert,
  GitFork,
  Plus,
  ArrowRight,
  Activity,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { usePlatform } from "@/context/PlatformContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";

export default function OverviewPage() {
  const {
    complaints,
    investigations,
    historicalIncidents,
    indicators,
    timelineEvents,
  } = usePlatform();

  const activeInvestigationsCount = investigations.filter(
    (inv) => inv.status === "Active" || inv.status === "Awaiting Review"
  ).length;

  const correlatedCount =
    complaints.length >= 2 && indicators.length > 0 ? 1 : 0;

  const kpis = [
    {
      label: "Total Complaints",
      value: complaints.length,
      icon: FileWarning,
      href: "/complaints",
    },
    {
      label: "Active Investigations",
      value: activeInvestigationsCount,
      icon: SearchCheck,
      href: "/investigations",
    },
    {
      label: "Historical Incidents",
      value: historicalIncidents.length,
      icon: History,
      href: "/historical-intelligence",
    },
    {
      label: "Threat Indicators",
      value: indicators.length,
      icon: ShieldAlert,
      href: "/threat-intelligence",
    },
    {
      label: "Potential Correlations",
      value: correlatedCount,
      icon: GitFork,
      href: "/correlation-graph",
    },
  ];

  const statusCounts = [
    "Pending Triage",
    "Active",
    "Awaiting Review",
    "Validated",
  ].map((status) => ({
    status,
    count: complaints.filter((c) => c.status === status).length,
  }));

  return (
    <div>
      <PageHeader
        title="Intelligence Operations Overview"
        description="Real-time operational posture across incoming complaints, multi-agent investigations, and historical correlations."
        actions={
          <Link
            href="/complaints?new=true"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-[#124E4A] text-white hover:bg-[#0D3B38] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Submit Complaint
          </Link>
        }
      />

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} href={kpi.href} className="group">
              <Card className="p-5 hover:border-[#124E4A]/40 transition-colors h-full">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-[#526863]">
                    {kpi.label}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-[#DCE8E2] text-[#124E4A] flex items-center justify-center group-hover:bg-[#124E4A] group-hover:text-white transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-3xl font-bold text-[#124E4A]">
                  {kpi.value}
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Investigation Status Distribution */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Investigation Status Distribution"
            subtitle="Breakdown of logged complaints by current review stage"
          />
          <div className="p-5">
            {complaints.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center text-sm text-[#526863]">
                <p className="font-medium text-[#124E4A] mb-1">
                  No investigation metrics available
                </p>
                <p>
                  Submit a complaint or enable Demo Mode to view status
                  distribution.
                </p>
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statusCounts}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE8E2" />
                    <XAxis
                      dataKey="status"
                      tick={{ fill: "#526863", fontSize: 12 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "#526863", fontSize: 12 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#D5E0DA",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="count"
                      fill="#124E4A"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </Card>

        {/* Recent Investigation Activity */}
        <Card>
          <CardHeader
            title="Recent Investigation Activity"
            subtitle="Latest recorded events"
            action={
              <Link
                href="/timeline"
                className="text-xs font-medium text-[#124E4A] hover:underline inline-flex items-center gap-1"
              >
                Timeline <ArrowRight className="w-3 h-3" />
              </Link>
            }
          />
          <div className="p-5">
            {timelineEvents.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center text-sm text-[#526863]">
                <Activity className="w-6 h-6 text-[#124E4A]/50 mb-2" />
                <p>No investigation activity recorded yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {timelineEvents.slice(0, 4).map((ev) => (
                  <div
                    key={ev.id}
                    className="border-l-2 border-[#124E4A] pl-3 py-0.5"
                  >
                    <p className="text-xs font-semibold text-[#124E4A]">
                      {ev.title}
                    </p>
                    <p className="text-xs text-[#526863] mt-0.5">
                      {ev.actor} {ev.timestamp ? `• ${ev.timestamp}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Recent Complaints Table */}
      <Card>
        <CardHeader
          title="Recent Complaints"
          subtitle="Latest cybercrime complaints logged for triage"
          action={
            <Link
              href="/complaints"
              className="text-xs font-medium text-[#124E4A] hover:underline inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3 h-3" />
            </Link>
          }
        />
        {complaints.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={FileWarning}
              title="No Complaints Logged"
              description="The database is currently empty. Submit a new cybercrime complaint to begin triage, or preview the platform with synthetic demo data."
              action={
                <Link
                  href="/complaints?new=true"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#124E4A] text-white hover:bg-[#0D3B38] transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Submit Complaint
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCE8E2] text-xs font-semibold text-[#526863] bg-[#F5F0E6]/50">
                  <th className="py-3 px-5">Complaint ID</th>
                  <th className="py-3 px-5">Title</th>
                  <th className="py-3 px-5">Category</th>
                  <th className="py-3 px-5">Reported</th>
                  <th className="py-3 px-5">Indicators</th>
                  <th className="py-3 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE8E2] text-sm">
                {complaints.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-[#DCE8E2]/30 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#124E4A]">
                      {c.id}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-[#102A27]">
                      {c.title}
                    </td>
                    <td className="py-3.5 px-5 text-[#526863]">{c.category}</td>
                    <td className="py-3.5 px-5 text-[#526863]">
                      {c.reportedDate}
                    </td>
                    <td className="py-3.5 px-5">
                      <Badge variant="sage">
                        {c.extractedIndicators.length} extracted
                      </Badge>
                    </td>
                    <td className="py-3.5 px-5">
                      <Badge
                        variant={
                          c.status === "Validated"
                            ? "teal"
                            : c.status === "Awaiting Review"
                            ? "amber"
                            : "sage"
                        }
                      >
                        {c.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
