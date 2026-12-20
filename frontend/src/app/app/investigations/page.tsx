"use client";

import React from "react";
import InvestigationsPage from "@/app/investigations/page";
import { EvidenceCustodyPanel } from "@/components/evidence/EvidenceCustodyPanel";
import { OrchestrationPanel } from "@/components/orchestration/OrchestrationPanel";

export default function AppInvestigationsPage() {
  return (
    <div>
      <InvestigationsPage />
      <OrchestrationPanel allowRun={true} />
      <EvidenceCustodyPanel />
    </div>
  );
}
