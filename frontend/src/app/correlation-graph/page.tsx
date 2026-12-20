"use client";

import React, { useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { GitFork, Info, AlertTriangle } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";

interface CorrelationNodeData extends Record<string, unknown> {
  label: string;
  entityType: "Complaint" | "Incident" | "Domain" | "URL" | "IP" | "Email";
  evidence: string;
  relationshipNote: string;
}

const DEMO_NODES: Node<CorrelationNodeData>[] = [
  {
    id: "cmp-412",
    position: { x: 40, y: 60 },
    data: {
      label: "Complaint CMP-2026-0412",
      entityType: "Complaint",
      evidence: "Targeted Banking Credential Phishing Campaign (2026-12-18).",
      relationshipNote: "Primary incoming complaint under investigation.",
    },
    style: {
      background: "#124E4A",
      color: "#FFFFFF",
      border: "2px solid #0D3B38",
      borderRadius: "10px",
      padding: "10px 14px",
      fontSize: "12px",
      fontWeight: 600,
    },
  },
  {
    id: "cmp-409",
    position: { x: 40, y: 260 },
    data: {
      label: "Historical CMP-2026-0409",
      entityType: "Incident",
      evidence: "Executive Payroll Redirect Attempt (2026-12-15).",
      relationshipNote:
        "Potential relationship with CMP-2026-0412 via shared IP 198.51.100.42.",
    },
    style: {
      background: "#DCE8E2",
      color: "#124E4A",
      border: "2px solid #124E4A",
      borderRadius: "10px",
      padding: "10px 14px",
      fontSize: "12px",
      fontWeight: 600,
    },
  },
  {
    id: "dom-1",
    position: { x: 320, y: 20 },
    data: {
      label: "secure-verify-billing-portal[.]example",
      entityType: "Domain",
      evidence: "Extracted from CMP-2026-0412. Passive WHOIS: newly registered.",
      relationshipNote: "Resolves to shared IP 198.51.100.42.",
    },
    style: {
      background: "#FFFFFF",
      color: "#102A27",
      border: "2px solid #124E4A",
      borderRadius: "8px",
      padding: "8px 12px",
      fontSize: "11px",
    },
  },
  {
    id: "eml-1",
    position: { x: 320, y: 120 },
    data: {
      label: "billing-alert@secure-verify-billing-portal[.]example",
      entityType: "Email",
      evidence: "Sender address reported by victim in CMP-2026-0412.",
      relationshipNote: "Uses the same deceptive domain.",
    },
    style: {
      background: "#FFFFFF",
      color: "#102A27",
      border: "2px dashed #526863",
      borderRadius: "8px",
      padding: "8px 12px",
      fontSize: "11px",
    },
  },
  {
    id: "dom-2",
    position: { x: 320, y: 280 },
    data: {
      label: "payroll-update-portal[.]example",
      entityType: "Domain",
      evidence: "Referenced in historical complaint CMP-2026-0409.",
      relationshipNote: "Also resolves to IP 198.51.100.42.",
    },
    style: {
      background: "#FFFFFF",
      color: "#102A27",
      border: "2px solid #124E4A",
      borderRadius: "8px",
      padding: "8px 12px",
      fontSize: "11px",
    },
  },
  {
    id: "ip-1",
    position: { x: 620, y: 150 },
    data: {
      label: "IP: 198.51.100.42",
      entityType: "IP",
      evidence:
        "Shared hosting IPv4 address observed in both CMP-2026-0412 and CMP-2026-0409.",
      relationshipNote:
        "Shared indicator suggests a potential infrastructure relationship — NOT proof of a common perpetrator.",
    },
    style: {
      background: "#FEF3C7",
      color: "#92400E",
      border: "2px solid #D97706",
      borderRadius: "9999px",
      padding: "10px 16px",
      fontSize: "12px",
      fontWeight: 700,
    },
  },
];

const DEMO_EDGES: Edge[] = [
  { id: "e1", source: "cmp-412", target: "dom-1", label: "contains" },
  { id: "e2", source: "cmp-412", target: "eml-1", label: "sender" },
  { id: "e3", source: "dom-1", target: "ip-1", label: "resolves to" },
  { id: "e4", source: "cmp-409", target: "dom-2", label: "contains" },
  { id: "e5", source: "dom-2", target: "ip-1", label: "resolves to" },
];

export default function CorrelationGraphPage() {
  const { demoMode } = usePlatform();
  const [selectedNode, setSelectedNode] =
    useState<Node<CorrelationNodeData> | null>(null);

  return (
    <div>
      <PageHeader
        title="Correlation Graph"
        description="Interactive relationship map across complaints, historical incidents, and digital indicators. Click any node to inspect supporting evidence."
      />

      {!demoMode ? (
        <EmptyState
          icon={GitFork}
          title="No Correlation Graph Data"
          description="Correlation graphs are generated when multiple complaints or historical incidents share digital indicators. Enable Demo Mode to explore an interactive example."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 overflow-hidden">
            <div className="h-[520px] w-full bg-[#F5F0E6]/40">
              <ReactFlow
                nodes={DEMO_NODES}
                edges={DEMO_EDGES}
                onNodeClick={(_, node) =>
                  setSelectedNode(node as Node<CorrelationNodeData>)
                }
                fitView
              >
                <Background color="#C2D1CA" gap={18} />
                <Controls />
                <MiniMap
                  nodeColor="#124E4A"
                  maskColor="rgba(245, 240, 230, 0.7)"
                />
              </ReactFlow>
            </div>
          </Card>

          <Card className="flex flex-col justify-between">
            <div>
              <CardHeader
                title="Evidence Inspection Panel"
                subtitle="Select a node to view provenance"
              />
              <div className="p-5">
                {selectedNode ? (
                  <div className="space-y-4">
                    <div>
                      <Badge variant="teal">
                        {selectedNode.data.entityType}
                      </Badge>
                      <h3 className="text-sm font-bold text-[#102A27] mt-2 break-all">
                        {selectedNode.data.label}
                      </h3>
                    </div>

                    <div className="p-3 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA] text-xs">
                      <span className="font-semibold text-[#124E4A] block mb-1">
                        Supporting Evidence
                      </span>
                      {selectedNode.data.evidence}
                    </div>

                    <div className="p-3 rounded-lg bg-[#DCE8E2]/60 border border-[#C2D1CA] text-xs">
                      <span className="font-semibold text-[#124E4A] block mb-1">
                        Relationship Context
                      </span>
                      {selectedNode.data.relationshipNote}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-sm text-[#526863]">
                    <Info className="w-6 h-6 text-[#124E4A]/50 mx-auto mb-2" />
                    Click any node in the graph to inspect its evidence and
                    relationship rationale.
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 m-4 rounded-lg bg-[#FEF3C7]/70 border border-[#FDE68A] text-xs text-[#92400E] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                A shared indicator represents a <strong>potential relationship</strong>
                , not proof of a common perpetrator.
              </span>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
