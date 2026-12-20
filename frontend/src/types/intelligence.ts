export type IndicatorType = "URL" | "Domain" | "IP" | "Email";

export type InvestigationStatus =
  | "Pending Triage"
  | "Active"
  | "Awaiting Review"
  | "Validated"
  | "Closed";

export type AgentStatus =
  | "unconnected"
  | "idle"
  | "running"
  | "completed"
  | "failed";

export interface DigitalIndicator {
  id: string;
  type: IndicatorType;
  value: string;
  source: string;
  lookupStatus: "Checked" | "Pending" | "Unchecked" | "Error";
  observationDate: string | null;
  reputation: string | null;
  evidenceRef: string;
}

export interface Complaint {
  id: string;
  title: string;
  description: string;
  category: string;
  reportedDate: string;
  status: InvestigationStatus;
  extractedIndicators: DigitalIndicator[];
  isDemo?: boolean;
}

export interface AgentExecution {
  id: string;
  name: string;
  role: string;
  status: AgentStatus;
  taskDescription: string;
  executionResult: string | null;
  confidence: number | null;
  uncertainties: string[];
  evidenceSources: string[];
  error: string | null;
  lastRunAt: string | null;
}

export interface InvestigatorComment {
  id: string;
  author: string;
  timestamp: string;
  note: string;
  decision: "Pending" | "Validated" | "Needs More Evidence" | "Dismissed";
}

export interface Investigation {
  id: string;
  complaintId: string;
  title: string;
  status: InvestigationStatus;
  createdAt: string;
  updatedAt: string;
  summary: string;
  agents: AgentExecution[];
  comments: InvestigatorComment[];
  isDemo?: boolean;
}

export interface HistoricalIncident {
  id: string;
  title: string;
  origin: "Internal Historical Complaint" | "External Public Threat Intel";
  sourceAttribution: string;
  firstObserved: string | null;
  lastObserved: string | null;
  recurrenceCount: number;
  matchedIndicators: string[];
  matchingEvidence: string;
  confidence: "High" | "Medium" | "Low";
  limitations: string;
  isDemo?: boolean;
}

export interface TimelineEvent {
  id: string;
  investigationId: string;
  stage:
    | "Complaint Submission"
    | "Indicator Extraction"
    | "Threat Intelligence Check"
    | "Historical Match"
    | "Correlation Discovery"
    | "Agent Finding"
    | "Investigator Review";
  title: string;
  description: string;
  timestamp: string | null;
  actor: string;
  isDemo?: boolean;
}

export interface IntelligenceReport {
  id: string;
  investigationId: string;
  title: string;
  generatedAt: string | null;
  humanReviewStatus: "Pending Review" | "Approved" | "Revision Requested";
  incidentSummary: string;
  complaintDetails: string;
  extractedIndicators: string[];
  threatIntelFindings: string[];
  historicalMatches: string[];
  correlationEvidence: string[];
  sourceReferences: string[];
  confidenceLevel: string;
  uncertainties: string[];
  recommendedSteps: string[];
  isDemo?: boolean;
}
