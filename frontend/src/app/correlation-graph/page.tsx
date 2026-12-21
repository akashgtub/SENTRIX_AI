"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { GitFork, Info, AlertTriangle, RefreshCw } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";

interface CorrelationNodeData extends Record<string, unknown> {
  label: string;
  entityType: string;
  evidence: string;
  relationshipNote: string;
  confidence?: number;
  verificationStatus?: string;
  sourceAttribution?: string;
}

interface ApiNode {
  id: string;
  node_type: string;
  label: string;
  confidence_score: number;
  verification_status: string;
  source_attribution: string;
  evidence_ref: string;
}

interface ApiEdge {
  id: string;
  source: string;
  target: string;
  relationship_type: string;
  confidence_score: number;
  verification_status: string;
  explanation: string;
}

const NODE_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  Investigation: { bg: "#124E4A", color: "#FFFFFF", border: "#0D3B38" },
  IP: { bg: "#FEF3C7", color: "#92400E", border: "#D97706" },
  Domain: { bg: "#FFFFFF", color: "#102A27", border: "#124E4A" },
  URL: { bg: "#DCE8E2", color: "#124E4A", border: "#124E4A" },
  Email: { bg: "#FFFFFF", color: "#102A27", border: "#526863" },
  FileHash: { bg: "#E0F2FE", color: "#075985", border: "#0284C7" },
};

export default function CorrelationGraphPage() {
  const { demoMode } = usePlatform();
  const [nodes, setNodes] = useState<Node<CorrelationNodeData>[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [indicatorType, setIndicatorType] = useState("All");
  const [minConfidence, setMinConfidence] = useState("0");
  const [loading, setLoading] = useState(false);
  const [selectedNode, setSelectedNode] =
    useState<Node<CorrelationNodeData> | null>(null);

  const loadGraph = useCallback(async () => {
    if (demoMode) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (indicatorType !== "All") params.set("indicator_type", indicatorType);
      params.set("min_confidence", minConfidence);
      const res = await apiFetch<{ nodes: ApiNode[]; edges: ApiEdge[] }>(
        `/api/correlation/graph?${params.toString()}`
      );
      const rfNodes: Node<CorrelationNodeData>[] = res.nodes.map((n, idx) => {
        const styleCfg = NODE_COLORS[n.node_type] || NODE_COLORS.Domain;
        return {
          id: n.id,
          position: { x: (idx % 4) * 240 + 40, y: Math.floor(idx / 4) * 130 + 40 },
          data: {
            label: n.label,
            entityType: n.node_type,
            evidence: `Evidence Ref: ${n.evidence_ref}`,
            relationshipNote: `Source: ${n.source_attribution}`,
            confidence: n.confidence_score,
            verificationStatus: n.verification_status,
            sourceAttribution: n.source_attribution,
          },
          style: {
            background: styleCfg.bg,
            color: styleCfg.color,
            border: `2px solid ${styleCfg.border}`,
            borderRadius: "10px",
            padding: "8px 12px",
            fontSize: "11px",
            fontWeight: 600,
          },
        };
      });
      const rfEdges: Edge[] = res.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: `${e.relationship_type} (${e.verification_status})`,
        animated: e.verification_status === "INFERRED",
      }));
      setNodes(rfNodes);
      setEdges(rfEdges);
    } catch {
      setNodes([]);
      setEdges([]);
    } finally {
      setLoading(false);
    }
  }, [demoMode, indicatorType, minConfidence]);

  useEffect(() => {
    loadGraph();
  }, [loadGraph]);

  return (
    <div>
      <PageHeader
        title="Correlation Graph"
        description="Interactive relationship map across investigations, indicators, and SHA-256 evidence. Click any node to inspect supporting evidence."
      />

      {/* Filter Bar */}
      <Card className="p-4 mb-6 flex flex-wrap items-center gap-3">
        <select
          aria-label="Indicator Type Filter"
          value={indicatorType}
          onChange={(e) => setIndicatorType(e.target.value)}
          className="px-3 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm"
        >
          <option value="All">All Indicator Types</option>
          <option value="IP">IP Address</option>
          <option value="Domain">Domain</option>
          <option value="URL">URL</option>
          <option value="Email">Email</option>
          <option value="FileHash">File Hash</option>
        </select>

        <select
          aria-label="Minimum Confidence Filter"
          value={minConfidence}
          onChange={(e) => setMinConfidence(e.target.value)}
          className="px-3 py-2 rounded-lg border border-[#D5E0DA] bg-white text-sm"
        >
          <option value="0">All Confidence Levels</option>
          <option value="0.5">Confidence ≥ 50%</option>
          <option value="0.7">Confidence ≥ 70%</option>
          <option value="0.9">Confidence ≥ 90%</option>
        </select>

        <button
          type="button"
          onClick={loadGraph}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-[#124E4A] text-white hover:bg-[#0D3B38] cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" /> Refresh Graph
        </button>
      </Card>

      {!loading && nodes.length === 0 ? (
        <EmptyState
          icon={GitFork}
          title="No Correlation Graph Data"
          description="Submit complaints or register evidence to populate the live correlation graph."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 overflow-hidden">
            <div className="h-[520px] w-full bg-[#F5F0E6]/40">
              <ReactFlow
                nodes={nodes}
                edges={edges}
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
                title="Intelligence Details Panel"
                subtitle="Select a node to view provenance"
              />
              <div className="p-5">
                {selectedNode ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="teal">{selectedNode.data.entityType}</Badge>
                      {selectedNode.data.verificationStatus && (
                        <Badge
                          variant={
                            selectedNode.data.verificationStatus === "VERIFIED"
                              ? "sage"
                              : "amber"
                          }
                        >
                          {selectedNode.data.verificationStatus}
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-[#102A27] break-all">
                      {selectedNode.data.label}
                    </h3>
                    <div className="p-3 rounded-lg bg-[#F5F0E6] border border-[#D5E0DA] text-xs">
                      <span className="font-semibold text-[#124E4A] block mb-1">
                        Supporting Evidence
                      </span>
                      {selectedNode.data.evidence}
                    </div>
                    <div className="p-3 rounded-lg bg-[#DCE8E2]/60 border border-[#C2D1CA] text-xs">
                      <span className="font-semibold text-[#124E4A] block mb-1">
                        Source Attribution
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
