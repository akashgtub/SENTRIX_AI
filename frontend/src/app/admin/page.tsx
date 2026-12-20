"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  FileWarning,
  SearchCheck,
  ShieldAlert,
  ScrollText,
  Bot,
  Database,
  Settings,
  AlertCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";

interface AdminStats {
  total_users: number;
  total_complaints: number;
  active_investigations: number;
  total_indicators: number;
  total_audit_logs: number;
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<AdminStats>("/api/admin/stats")
      .then(setStats)
      .catch((err) => setError(err.message));
  }, []);

  const adminSections = [
    { label: "User Management", href: "/admin/users", icon: Users, desc: "Create, update, and deactivate accounts" },
    { label: "All Complaints", href: "/admin/complaints", icon: FileWarning, desc: "Review all platform complaints" },
    { label: "Investigations", href: "/admin/investigations", icon: SearchCheck, desc: "Assign and monitor investigations" },
    { label: "AI Agent Monitor", href: "/admin/agents", icon: Bot, desc: "Inspect all 6 specialized agents" },
    { label: "Intelligence Sources", href: "/admin/intelligence-sources", icon: Database, desc: "Configure threat intel providers" },
    { label: "Audit Logs", href: "/admin/audit-logs", icon: ScrollText, desc: "Review security & access logs" },
    { label: "Platform Settings", href: "/admin/settings", icon: Settings, desc: "Backend & database health" },
  ];

  return (
    <div>
      <PageHeader
        title="Admin Control Center"
        description="Platform-wide oversight, user & role management, investigation assignment, and system health."
      />

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-[#FEE2E2] text-[#991B1B] text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error} — Please sign in as an ADMIN at /login.</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {[
          { label: "Registered Users", val: stats?.total_users ?? 0, icon: Users },
          { label: "Total Complaints", val: stats?.total_complaints ?? 0, icon: FileWarning },
          { label: "Active Investigations", val: stats?.active_investigations ?? 0, icon: SearchCheck },
          { label: "Threat Indicators", val: stats?.total_indicators ?? 0, icon: ShieldAlert },
          { label: "Audit Events", val: stats?.total_audit_logs ?? 0, icon: ScrollText },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label} className="p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#526863]">{k.label}</span>
                <Icon className="w-4 h-4 text-[#124E4A]" />
              </div>
              <div className="text-3xl font-bold text-[#124E4A]">{k.val}</div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {adminSections.map((sec) => {
          const Icon = sec.icon;
          return (
            <Link key={sec.href} href={sec.href}>
              <Card className="p-5 hover:border-[#124E4A] transition-colors h-full">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-9 h-9 rounded-lg bg-[#DCE8E2] text-[#124E4A] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-[#124E4A]">{sec.label}</h3>
                </div>
                <p className="text-xs text-[#526863]">{sec.desc}</p>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
