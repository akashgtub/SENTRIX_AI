"use client";

import React, { useState } from "react";
import {
  FileWarning,
  Plus,
  Search,
  X,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { usePlatform } from "@/context/PlatformContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Complaint } from "@/types/intelligence";

const CATEGORIES = [
  "All Categories",
  "Credential Phishing",
  "Business Email Compromise",
  "Financial Fraud",
  "Malware / Ransomware",
  "Impersonation",
];

export default function ComplaintsPage() {
  const { complaints, addLocalComplaint } = usePlatform();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [showForm, setShowForm] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(
    null
  );

  // Form state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Credential Phishing");
  const [reportedDate, setReportedDate] = useState("2026-12-20");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedBanner, setSubmittedBanner] = useState(false);

  const filtered = complaints.filter((c) => {
    const matchesSearch =
      c.id.toLowerCase().includes(search.toLowerCase()) ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase());
    const matchesCat =
      categoryFilter === "All Categories" || c.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || description.trim().length < 15) {
      setFormError(
        "Please provide a complaint title and a description of at least 15 characters."
      );
      return;
    }
    setFormError(null);
    addLocalComplaint({
      title: title.trim(),
      category,
      description: description.trim(),
      reportedDate,
    });
    setTitle("");
    setDescription("");
    setShowForm(false);
    setSubmittedBanner(true);
    setTimeout(() => setSubmittedBanner(false), 4000);
  };

  return (
    <div>
      <PageHeader
        title="Complaint Management"
        description="Log incoming cybercrime complaints, inspect extracted digital indicators, and track triage status."
        actions={
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-[#124E4A] text-white hover:bg-[#0D3B38] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {showForm ? "Close Form" : "New Complaint"}
          </button>
        }
      />

      {submittedBanner && (
        <div className="mb-5 p-4 rounded-xl bg-[#DCE8E2] border border-[#124E4A]/30 text-[#124E4A] text-sm flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            Complaint logged in local session state. Automated indicator
            extraction will run once the Milestone 2 backend is connected.
          </span>
        </div>
      )}

      {/* Submission Form */}
      {showForm && (
        <Card className="mb-6">
          <CardHeader
            title="Submit New Cybercrime Complaint"
            subtitle="Enter incident details. Do not include unnecessary sensitive personal data."
            action={
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="p-1.5 rounded-lg text-[#526863] hover:bg-[#DCE8E2]"
              >
                <X className="w-4 h-4" />
              </button>
            }
          />
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {formError && (
              <div className="p-3 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-xs font-medium">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#124E4A] mb-1.5">
                  Complaint Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Suspicious Banking Verification SMS & Domain"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm focus:outline-none focus:border-[#124E4A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#124E4A] mb-1.5">
                  Incident Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm focus:outline-none focus:border-[#124E4A]"
                >
                  {CATEGORIES.filter((c) => c !== "All Categories").map(
                    (cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#124E4A] mb-1.5">
                  Reported Date *
                </label>
                <input
                  type="date"
                  value={reportedDate}
                  onChange={(e) => setReportedDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm focus:outline-none focus:border-[#124E4A]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#124E4A] mb-1.5">
                  Complaint Description & Observed Indicators *
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the incident and paste any suspicious URLs, domains, IPs, or email addresses..."
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm focus:outline-none focus:border-[#124E4A]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#526863] hover:bg-[#F5F0E6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg text-sm font-medium bg-[#124E4A] text-white hover:bg-[#0D3B38] cursor-pointer"
              >
                Log Complaint
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Search & Filter Bar */}
      <Card className="p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#526863] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Complaint ID, title, or description..."
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#D5E0DA] bg-[#F5F0E6]/40 text-sm focus:outline-none focus:border-[#124E4A]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm focus:outline-none focus:border-[#124E4A]"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Complaints List + Detail Split */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FileWarning}
          title="No Complaints Found"
          description="No complaints match your current filter, or the complaint ledger is empty."
          action={
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#124E4A] text-white hover:bg-[#0D3B38] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Submit Complaint
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE8E2] text-xs font-semibold text-[#526863] bg-[#F5F0E6]/50">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE8E2] text-sm">
                  {filtered.map((c) => {
                    const isSelected = selectedComplaint?.id === c.id;
                    return (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedComplaint(c)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-[#DCE8E2]/60"
                            : "hover:bg-[#DCE8E2]/25"
                        }`}
                      >
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#124E4A]">
                          {c.id}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#102A27]">
                          {c.title}
                        </td>
                        <td className="py-3.5 px-4 text-[#526863]">
                          {c.category}
                        </td>
                        <td className="py-3.5 px-4 text-[#526863]">
                          {c.reportedDate}
                        </td>
                        <td className="py-3.5 px-4">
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
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Detail Panel */}
          <Card className="p-5 h-fit">
            {selectedComplaint ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-[#124E4A]">
                      {selectedComplaint.id}
                    </span>
                    <h3 className="text-base font-bold text-[#102A27] mt-0.5">
                      {selectedComplaint.title}
                    </h3>
                  </div>
                  <Badge variant="sage">{selectedComplaint.status}</Badge>
                </div>

                <p className="text-sm text-[#526863] leading-relaxed">
                  {selectedComplaint.description}
                </p>

                <div>
                  <h4 className="text-xs font-semibold text-[#124E4A] uppercase tracking-wider mb-2">
                    Extracted Indicators (
                    {selectedComplaint.extractedIndicators.length})
                  </h4>
                  {selectedComplaint.extractedIndicators.length === 0 ? (
                    <p className="text-xs text-[#526863] italic">
                      No indicators extracted yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {selectedComplaint.extractedIndicators.map((ind) => (
                        <div
                          key={ind.id}
                          className="p-2.5 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA] text-xs"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <Badge variant="teal">{ind.type}</Badge>
                            <span className="text-[#526863]">
                              {ind.lookupStatus}
                            </span>
                          </div>
                          <p className="font-mono text-[#102A27] break-all">
                            {ind.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#DCE8E2]">
                  <Link
                    href="/investigations"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#124E4A] hover:underline"
                  >
                    Open in Investigation Workspace
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="text-center py-10 text-sm text-[#526863]">
                Select a complaint from the table to inspect its details and
                extracted indicators.
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
