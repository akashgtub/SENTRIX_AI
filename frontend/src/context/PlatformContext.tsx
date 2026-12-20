"use client";

import React, { createContext, useContext, useState } from "react";
import {
  Complaint,
  DigitalIndicator,
  HistoricalIncident,
  IntelligenceReport,
  Investigation,
  TimelineEvent,
} from "@/types/intelligence";
import {
  DEMO_COMPLAINTS,
  DEMO_HISTORICAL_INCIDENTS,
  DEMO_INDICATORS,
  DEMO_INVESTIGATIONS,
  DEMO_REPORTS,
  DEMO_TIMELINE,
  UNCONNECTED_AGENTS,
} from "@/data/demoData";

interface PlatformContextValue {
  demoMode: boolean;
  setDemoMode: (val: boolean) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (val: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (val: boolean) => void;
  complaints: Complaint[];
  investigations: Investigation[];
  indicators: DigitalIndicator[];
  historicalIncidents: HistoricalIncident[];
  timelineEvents: TimelineEvent[];
  reports: IntelligenceReport[];
  addLocalComplaint: (input: {
    title: string;
    category: string;
    description: string;
    reportedDate: string;
  }) => void;
}

const PlatformContext = createContext<PlatformContextValue | undefined>(
  undefined
);

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [demoMode, setDemoMode] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [localComplaints, setLocalComplaints] = useState<Complaint[]>([]);

  const addLocalComplaint = (input: {
    title: string;
    category: string;
    description: string;
    reportedDate: string;
  }) => {
    const id = `CMP-LOCAL-${String(localComplaints.length + 1).padStart(4, "0")}`;
    const newComplaint: Complaint = {
      id,
      title: input.title,
      category: input.category,
      description: input.description,
      reportedDate: input.reportedDate,
      status: "Pending Triage",
      extractedIndicators: [],
      isDemo: false,
    };
    setLocalComplaints((prev) => [newComplaint, ...prev]);
  };

  const complaints = demoMode
    ? [...localComplaints, ...DEMO_COMPLAINTS]
    : localComplaints;

  const investigations: Investigation[] = demoMode
    ? DEMO_INVESTIGATIONS
    : localComplaints.map((c) => ({
        id: `INV-${c.id}`,
        complaintId: c.id,
        title: c.title,
        status: c.status,
        createdAt: c.reportedDate,
        updatedAt: c.reportedDate,
        summary:
          "Awaiting backend orchestrator connection (Milestone 2) to run automated multi-agent triage.",
        agents: UNCONNECTED_AGENTS,
        comments: [],
        isDemo: false,
      }));

  const indicators = demoMode ? DEMO_INDICATORS : [];
  const historicalIncidents = demoMode ? DEMO_HISTORICAL_INCIDENTS : [];
  const timelineEvents = demoMode ? DEMO_TIMELINE : [];
  const reports = demoMode ? DEMO_REPORTS : [];

  return (
    <PlatformContext.Provider
      value={{
        demoMode,
        setDemoMode,
        sidebarCollapsed,
        setSidebarCollapsed,
        mobileMenuOpen,
        setMobileMenuOpen,
        complaints,
        investigations,
        indicators,
        historicalIncidents,
        timelineEvents,
        reports,
        addLocalComplaint,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error("usePlatform must be used within a PlatformProvider");
  }
  return ctx;
}
