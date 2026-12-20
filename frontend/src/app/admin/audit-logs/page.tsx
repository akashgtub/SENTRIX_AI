"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

interface AuditEntry {
  id: number;
  actor_email: string;
  actor_role: string;
  action: string;
  target: string | null;
  details: string | null;
  created_at: string;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);

  useEffect(() => {
    apiFetch<AuditEntry[]>("/api/admin/audit-logs")
      .then(setLogs)
      .catch(() => {});
  }, []);

  return (
    <div>
      <PageHeader
        title="Security Audit Logs"
        description="Immutable record of authentication, user management, and investigation actions."
      />
      <Card className="overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#DCE8E2] text-xs font-semibold text-[#526863] bg-[#F5F0E6]/50">
              <th className="py-3 px-4">Actor</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Target</th>
              <th className="py-3 px-4">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE8E2] text-sm">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[#526863]">
                  No audit logs available.
                </td>
              </tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-3 px-4 font-medium">{l.actor_email}</td>
                  <td className="py-3 px-4">
                    <Badge variant="sage">{l.actor_role}</Badge>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-[#124E4A]">{l.action}</td>
                  <td className="py-3 px-4 text-[#526863]">{l.target ?? "—"}</td>
                  <td className="py-3 px-4 text-xs text-[#526863]">
                    {new Date(l.created_at).toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
