"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, Plus, CheckCircle2, AlertTriangle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

interface EvidenceRow {
  id: string;
  investigation_id: string;
  evidence_type: string;
  source_attribution: string;
  sha256_hash: string;
  created_at: string;
}

export function EvidenceCustodyPanel() {
  const [items, setItems] = useState<EvidenceRow[]>([]);
  const [rawContent, setRawContent] = useState("");
  const [sourceAttr, setSourceAttr] = useState("Victim Report");
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  const load = () => {
    apiFetch<EvidenceRow[]>("/api/evidence")
      .then(setItems)
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawContent.trim()) return;
    await apiFetch("/api/evidence/register", {
      method: "POST",
      body: JSON.stringify({
        investigation_id: "INV-2026-001",
        evidence_type: "DigitalArtifact",
        source_attribution: sourceAttr,
        raw_content: rawContent,
      }),
    });
    setRawContent("");
    load();
  };

  const handleVerify = async (id: string) => {
    const res = await apiFetch<{ intact: boolean; evidence_id: string }>(
      `/api/evidence/${id}/verify`,
      { method: "POST" }
    );
    setVerifyMsg(
      res.intact
        ? `${res.evidence_id}: SHA-256 integrity intact.`
        : `${res.evidence_id}: TAMPER DETECTED!`
    );
  };

  return (
    <Card className="mt-6">
      <CardHeader
        title="Evidence Integrity & Chain of Custody"
        subtitle="Immutable SHA-256 evidence registration and tamper verification"
      />
      <div className="p-5 space-y-4">
        {verifyMsg && (
          <div className="p-3 rounded-lg bg-[#DCE8E2] text-[#124E4A] text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {verifyMsg}
          </div>
        )}

        <form onSubmit={handleRegister} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            value={sourceAttr}
            onChange={(e) => setSourceAttr(e.target.value)}
            placeholder="Source Attribution"
            className="px-3 py-2 rounded-lg border border-[#D5E0DA] text-sm"
          />
          <input
            type="text"
            value={rawContent}
            onChange={(e) => setRawContent(e.target.value)}
            placeholder="Paste raw evidence artifact..."
            className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#D5E0DA] text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-[#124E4A] text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Register Evidence
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DCE8E2] text-xs font-semibold text-[#526863]">
                <th className="py-2 px-3">Evidence ID</th>
                <th className="py-2 px-3">Source</th>
                <th className="py-2 px-3">SHA-256 Hash</th>
                <th className="py-2 px-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE8E2] text-xs">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-[#526863]">
                    No evidence items registered yet.
                  </td>
                </tr>
              ) : (
                items.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2.5 px-3 font-mono font-semibold text-[#124E4A]">
                      {ev.id}
                    </td>
                    <td className="py-2.5 px-3">{ev.source_attribution}</td>
                    <td className="py-2.5 px-3 font-mono text-[#526863]">
                      {ev.sha256_hash.slice(0, 20)}...
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleVerify(ev.id)}
                        className="inline-flex items-center gap-1 text-[#124E4A] font-semibold hover:underline cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" /> Verify Hash
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
}
