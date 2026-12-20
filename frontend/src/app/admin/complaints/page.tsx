"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

interface BackendComplaint {
  id: string;
  title: string;
  category: string;
  reported_date: string;
  status: string;
}

export default function AdminComplaintsPage() {
  const [items, setItems] = useState<BackendComplaint[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<BackendComplaint[]>("/api/admin/complaints")
      .then(setItems)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div>
      <PageHeader
        title="All Platform Complaints"
        description="Administrative view of all cybercrime complaints submitted across the platform."
      />
      {error && <p className="text-sm text-[#991B1B] mb-4">{error}</p>}
      <Card className="overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#DCE8E2] text-xs font-semibold text-[#526863] bg-[#F5F0E6]/50">
              <th className="py-3 px-4">ID</th>
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Reported</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE8E2] text-sm">
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[#526863]">
                  No complaints recorded in database.
                </td>
              </tr>
            ) : (
              items.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4 font-mono text-xs text-[#124E4A]">{c.id}</td>
                  <td className="py-3 px-4 font-medium">{c.title}</td>
                  <td className="py-3 px-4 text-[#526863]">{c.category}</td>
                  <td className="py-3 px-4 text-[#526863]">{c.reported_date}</td>
                  <td className="py-3 px-4">
                    <Badge variant="sage">{c.status}</Badge>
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
