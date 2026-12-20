"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

interface Inv {
  id: string;
  complaint_id: string;
  title: string;
  status: string;
  assigned_to_id: number | null;
}

export default function AdminInvestigationsPage() {
  const [items, setItems] = useState<Inv[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Inv[]>("/api/admin/investigations")
      .then(setItems)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div>
      <PageHeader
        title="Platform Investigations"
        description="Monitor investigation progress and investigator assignments."
      />
      {error && <p className="text-sm text-[#991B1B] mb-4">{error}</p>}
      <Card className="overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#DCE8E2] text-xs font-semibold text-[#526863] bg-[#F5F0E6]/50">
              <th className="py-3 px-4">Investigation ID</th>
              <th className="py-3 px-4">Complaint</th>
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4">Assignee ID</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE8E2] text-sm">
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[#526863]">
                  No investigations found.
                </td>
              </tr>
            ) : (
              items.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 px-4 font-mono text-xs text-[#124E4A]">{inv.id}</td>
                  <td className="py-3 px-4 font-mono text-xs">{inv.complaint_id}</td>
                  <td className="py-3 px-4 font-medium">{inv.title}</td>
                  <td className="py-3 px-4 text-[#526863]">
                    {inv.assigned_to_id ?? "Unassigned"}
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant="teal">{inv.status}</Badge>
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
