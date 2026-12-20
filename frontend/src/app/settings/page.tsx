"use client";

import React, { useState } from "react";
import { User, Sliders, Database, Server, Activity } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export default function SettingsPage() {
  const [analystName, setAnalystName] = useState("Lead Cyber Investigator");
  const [safeMode, setSafeMode] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div>
      <PageHeader
        title="Platform Settings"
        description="Manage investigator profile, application preferences, intelligence source status, and system health. API keys are never exposed in the frontend."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile & Preferences */}
        <Card>
          <CardHeader
            title="Investigator Profile & Preferences"
            subtitle="Local session preferences"
          />
          <form onSubmit={handleSave} className="p-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#124E4A] mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" /> Display Name
              </label>
              <input
                type="text"
                value={analystName}
                onChange={(e) => setAnalystName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA]">
              <div className="flex items-center gap-2.5">
                <Sliders className="w-4 h-4 text-[#124E4A]" />
                <div>
                  <p className="text-sm font-medium text-[#102A27]">
                    Strict Passive Inspection Mode
                  </p>
                  <p className="text-xs text-[#526863]">
                    Never automatically visit or execute suspicious URLs.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={safeMode}
                onChange={(e) => setSafeMode(e.target.checked)}
                className="w-4 h-4 accent-[#124E4A]"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-sm font-medium bg-[#124E4A] text-white hover:bg-[#0D3B38] cursor-pointer"
              >
                Save Preferences
              </button>
              {saved && (
                <span className="text-xs font-medium text-[#124E4A]">
                  Preferences saved for this session.
                </span>
              )}
            </div>
          </form>
        </Card>

        {/* System Health & API Configuration Status */}
        <Card>
          <CardHeader
            title="System Health & Intelligence Sources"
            subtitle="Backend & API configuration status (no secrets exposed)"
          />
          <div className="p-5 space-y-3 text-sm">
            <div className="flex items-center justify-between p-3 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA]">
              <div className="flex items-center gap-2.5">
                <Server className="w-4 h-4 text-[#124E4A]" />
                <span className="font-medium">FastAPI Backend</span>
              </div>
              <Badge variant="neutral">Unconnected (Milestone 2)</Badge>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA]">
              <div className="flex items-center gap-2.5">
                <Activity className="w-4 h-4 text-[#124E4A]" />
                <span className="font-medium">Ollama Local Inference</span>
              </div>
              <Badge variant="neutral">Not Configured</Badge>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA]">
              <div className="flex items-center gap-2.5">
                <Database className="w-4 h-4 text-[#124E4A]" />
                <span className="font-medium">Public Threat Intel Feeds</span>
              </div>
              <Badge variant="neutral">Configured via Backend .env</Badge>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
