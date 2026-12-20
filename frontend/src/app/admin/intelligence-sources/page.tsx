"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

interface SourceItem {
  id: number;
  name: string;
  source_type: string;
  is_enabled: boolean;
  has_api_key: boolean;
  status: string;
}

export default function AdminIntelSourcesPage() {
  const [sources, setSources] = useState<SourceItem[]>([]);
  const [name, setName] = useState("");
  const [sourceType, setSourceType] = useState("Public Feed");

  const load = () => {
    apiFetch<SourceItem[]>("/api/admin/intelligence-sources")
      .then(setSources)
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await apiFetch("/api/admin/intelligence-sources", {
      method: "POST",
      body: JSON.stringify({ name: name.trim(), source_type: sourceType, is_enabled: true }),
    });
    setName("");
    load();
  };

  return (
    <div>
      <PageHeader
        title="Intelligence Source Configuration"
        description="Manage external threat intelligence providers. API keys are stored in backend environment variables and never exposed."
      />
      <Card className="mb-6">
        <CardHeader title="Register Intelligence Provider" />
        <form onSubmit={handleAdd} className="p-5 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            placeholder="Provider Name (e.g. OpenPhish, AbuseIPDB)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg border border-[#D5E0DA] text-sm"
          />
          <select
            value={sourceType}
            onChange={(e) => setSourceType(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#D5E0DA] text-sm bg-white"
          >
            <option value="Public Feed">Public Feed</option>
            <option value="Passive DNS">Passive DNS</option>
            <option value="WHOIS">WHOIS</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#124E4A] text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Provider
          </button>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#DCE8E2] text-xs font-semibold text-[#526863] bg-[#F5F0E6]/50">
              <th className="py-3 px-4">Provider</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">API Key</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE8E2] text-sm">
            {sources.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-[#526863]">
                  No external intelligence providers configured.
                </td>
              </tr>
            ) : (
              sources.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 px-4 font-medium">{s.name}</td>
                  <td className="py-3 px-4 text-[#526863]">{s.source_type}</td>
                  <td className="py-3 px-4">
                    <Badge variant={s.has_api_key ? "teal" : "neutral"}>
                      {s.has_api_key ? "Configured in .env" : "None"}
                    </Badge>
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant="sage">{s.status}</Badge>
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
