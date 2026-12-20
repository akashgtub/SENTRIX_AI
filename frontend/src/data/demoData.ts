import {
  AgentExecution,
  Complaint,
  DigitalIndicator,
  HistoricalIncident,
  IntelligenceReport,
  Investigation,
  TimelineEvent,
} from "@/types/intelligence";

export const UNCONNECTED_AGENTS: AgentExecution[] = [
  {
    id: "agent-complaint",
    name: "Complaint Agent",
    role: "Intake, Classification & Indicator Extraction",
    status: "unconnected",
    taskDescription:
      "Parses incoming cybercrime complaints, classifies incident type, and extracts URLs, domains, IPs, and email addresses.",
    executionResult: null,
    confidence: null,
    uncertainties: ["Backend orchestrator not connected (Milestone 1)."],
    evidenceSources: [],
    error: null,
    lastRunAt: null,
  },
  {
    id: "agent-url",
    name: "URL Intelligence Agent",
    role: "Safe URL & Domain Reputation Analysis",
    status: "unconnected",
    taskDescription:
      "Safely inspects URLs and domains without visiting or executing suspicious targets.",
    executionResult: null,
    confidence: null,
    uncertainties: ["Backend orchestrator not connected (Milestone 1)."],
    evidenceSources: [],
    error: null,
    lastRunAt: null,
  },
  {
    id: "agent-threat",
    name: "Threat Intelligence Agent",
    role: "Public Threat Feed Enrichment",
    status: "unconnected",
    taskDescription:
      "Queries configured public threat intelligence sources while preserving provenance.",
    executionResult: null,
    confidence: null,
    uncertainties: ["Backend orchestrator not connected (Milestone 1)."],
    evidenceSources: [],
    error: null,
    lastRunAt: null,
  },
  {
    id: "agent-historical",
    name: "Historical Intelligence Agent",
    role: "Internal Archive & Recurrence Search",
    status: "unconnected",
    taskDescription:
      "Searches historical complaints and previously observed indicators for recurring patterns.",
    executionResult: null,
    confidence: null,
    uncertainties: ["Backend orchestrator not connected (Milestone 1)."],
    evidenceSources: [],
    error: null,
    lastRunAt: null,
  },
  {
    id: "agent-correlation",
    name: "Correlation Agent",
    role: "Cross-Incident Relationship Mapping",
    status: "unconnected",
    taskDescription:
      "Identifies potential relationships across incidents based on shared indicators without assuming common attribution.",
    executionResult: null,
    confidence: null,
    uncertainties: ["Backend orchestrator not connected (Milestone 1)."],
    evidenceSources: [],
    error: null,
    lastRunAt: null,
  },
  {
    id: "agent-report",
    name: "Intelligence Report Agent",
    role: "Structured Evidence Synthesis",
    status: "unconnected",
    taskDescription:
      "Compiles agent findings, uncertainties, and evidence sources into an investigator-ready report.",
    executionResult: null,
    confidence: null,
    uncertainties: ["Backend orchestrator not connected (Milestone 1)."],
    evidenceSources: [],
    error: null,
    lastRunAt: null,
  },
];

export const DEMO_INDICATORS: DigitalIndicator[] = [
  {
    id: "ind-1",
    type: "URL",
    value: "https://secure-verify-billing-portal[.]example/login",
    source: "Complaint CMP-2026-0412 (Synthetic Demo)",
    lookupStatus: "Checked",
    observationDate: "2026-12-18",
    reputation: "Flagged — Credential Phishing (Demo Feed)",
    evidenceRef: "EV-URL-901",
  },
  {
    id: "ind-2",
    type: "Domain",
    value: "secure-verify-billing-portal[.]example",
    source: "Complaint CMP-2026-0412 (Synthetic Demo)",
    lookupStatus: "Checked",
    observationDate: "2026-12-18",
    reputation: "Newly Registered / High Risk (Demo Feed)",
    evidenceRef: "EV-DOM-902",
  },
  {
    id: "ind-3",
    type: "IP",
    value: "198.51.100.42",
    source: "DNS Resolution Record (Synthetic Demo)",
    lookupStatus: "Checked",
    observationDate: "2026-12-18",
    reputation: "Shared Hosting ASN — Suspicious Activity (Demo Feed)",
    evidenceRef: "EV-IP-903",
  },
  {
    id: "ind-4",
    type: "Email",
    value: "billing-alert@secure-verify-billing-portal[.]example",
    source: "Complaint CMP-2026-0412 (Synthetic Demo)",
    lookupStatus: "Checked",
    observationDate: "2026-12-18",
    reputation: "Unverified Sender Domain (Demo Feed)",
    evidenceRef: "EV-EML-904",
  },
  {
    id: "ind-5",
    type: "Domain",
    value: "payroll-update-portal[.]example",
    source: "Complaint CMP-2026-0409 (Synthetic Demo)",
    lookupStatus: "Checked",
    observationDate: "2026-12-15",
    reputation: "Suspicious — BEC Lure (Demo Feed)",
    evidenceRef: "EV-DOM-887",
  },
];

export const DEMO_COMPLAINTS: Complaint[] = [
  {
    id: "CMP-2026-0412",
    title: "Targeted Banking Credential Phishing Campaign",
    description:
      "Victim reported receiving an urgent SMS and email instructing them to verify their corporate banking credentials at https://secure-verify-billing-portal[.]example/login from billing-alert@secure-verify-billing-portal[.]example.",
    category: "Credential Phishing",
    reportedDate: "2026-12-18",
    status: "Awaiting Review",
    extractedIndicators: DEMO_INDICATORS.slice(0, 4),
    isDemo: true,
  },
  {
    id: "CMP-2026-0409",
    title: "Executive Payroll Redirect Attempt",
    description:
      "Finance team received spoofed HR notification referencing payroll-update-portal[.]example hosted on 198.51.100.42.",
    category: "Business Email Compromise",
    reportedDate: "2026-12-15",
    status: "Active",
    extractedIndicators: [DEMO_INDICATORS[4], DEMO_INDICATORS[2]],
    isDemo: true,
  },
  {
    id: "CMP-2026-0401",
    title: "Fake Invoice Attachment & Domain Spoofing",
    description:
      "Vendor impersonation email requesting wire transfer update. No active payload executed.",
    category: "Financial Fraud",
    reportedDate: "2026-12-11",
    status: "Validated",
    extractedIndicators: [DEMO_INDICATORS[2]],
    isDemo: true,
  },
];

export const DEMO_INVESTIGATIONS: Investigation[] = [
  {
    id: "INV-2026-088",
    complaintId: "CMP-2026-0412",
    title: "Credential Phishing & Shared Infrastructure Review",
    status: "Awaiting Review",
    createdAt: "2026-12-18 09:14 UTC",
    updatedAt: "2026-12-18 09:22 UTC",
    summary:
      "Multi-agent triage identified 4 digital indicators and a potential infrastructure overlap (198.51.100.42) with historical complaint CMP-2026-0409. Human validation required.",
    isDemo: true,
    agents: [
      {
        id: "agent-complaint",
        name: "Complaint Agent",
        role: "Intake, Classification & Indicator Extraction",
        status: "completed",
        taskDescription: "Classify complaint and extract digital indicators.",
        executionResult:
          "Classified as Credential Phishing. Extracted 1 URL, 1 Domain, 1 Email, and 1 associated IP.",
        confidence: 0.91,
        uncertainties: [
          "SMS sender number was not included in the original complaint text.",
        ],
        evidenceSources: ["Complaint CMP-2026-0412"],
        error: null,
        lastRunAt: "2026-12-18 09:15 UTC",
      },
      {
        id: "agent-url",
        name: "URL Intelligence Agent",
        role: "Safe URL & Domain Reputation Analysis",
        status: "completed",
        taskDescription: "Inspect URL structure and domain registration metadata.",
        executionResult:
          "Domain uses deceptive 'secure-verify-billing' naming pattern; passive WHOIS indicates recent registration.",
        confidence: 0.84,
        uncertainties: [
          "Live page content was not fetched to avoid interacting with potentially malicious infrastructure.",
        ],
        evidenceSources: ["Passive DNS (Demo)", "WHOIS Metadata (Demo)"],
        error: null,
        lastRunAt: "2026-12-18 09:16 UTC",
      },
      {
        id: "agent-threat",
        name: "Threat Intelligence Agent",
        role: "Public Threat Feed Enrichment",
        status: "completed",
        taskDescription: "Check extracted indicators against public threat feeds.",
        executionResult:
          "IP 198.51.100.42 appears in 2 recent phishing feed entries. Domain not yet listed in public blocklists.",
        confidence: 0.78,
        uncertainties: [
          "198.51.100.42 is a shared hosting IP; co-hosted domains may be unrelated.",
        ],
        evidenceSources: ["Public Phishing Feed (Demo)"],
        error: null,
        lastRunAt: "2026-12-18 09:18 UTC",
      },
      {
        id: "agent-historical",
        name: "Historical Intelligence Agent",
        role: "Internal Archive & Recurrence Search",
        status: "completed",
        taskDescription: "Search internal complaints for recurring indicators.",
        executionResult:
          "Found 1 prior internal complaint (CMP-2026-0409) referencing IP 198.51.100.42.",
        confidence: 0.88,
        uncertainties: [
          "Shared IP alone does not confirm the same threat actor.",
        ],
        evidenceSources: ["Internal Archive: CMP-2026-0409"],
        error: null,
        lastRunAt: "2026-12-18 09:19 UTC",
      },
      {
        id: "agent-correlation",
        name: "Correlation Agent",
        role: "Cross-Incident Relationship Mapping",
        status: "completed",
        taskDescription: "Map potential relationships across incidents.",
        executionResult:
          "Linked CMP-2026-0412 and CMP-2026-0409 via shared IP 198.51.100.42 as a potential infrastructure relationship.",
        confidence: 0.74,
        uncertainties: [
          "Potential relationship only — requires hosting provider subpoena or further evidence to establish attribution.",
        ],
        evidenceSources: ["EV-IP-903", "Internal Archive: CMP-2026-0409"],
        error: null,
        lastRunAt: "2026-12-18 09:20 UTC",
      },
      {
        id: "agent-report",
        name: "Intelligence Report Agent",
        role: "Structured Evidence Synthesis",
        status: "completed",
        taskDescription: "Compile structured investigation report.",
        executionResult:
          "Drafted Intelligence Report RPT-2026-088 awaiting human investigator review.",
        confidence: 0.86,
        uncertainties: ["Awaiting human investigator sign-off."],
        evidenceSources: ["All 5 upstream agent outputs"],
        error: null,
        lastRunAt: "2026-12-18 09:22 UTC",
      },
    ],
    comments: [
      {
        id: "cmt-1",
        author: "Lead Investigator (Demo)",
        timestamp: "2026-12-18 10:05 UTC",
        note: "Confirmed passive DNS overlap on 198.51.100.42. Flagging for hosting provider abuse contact.",
        decision: "Pending",
      },
    ],
  },
];

export const DEMO_HISTORICAL_INCIDENTS: HistoricalIncident[] = [
  {
    id: "HIST-INT-0409",
    title: "Executive Payroll Redirect Attempt (CMP-2026-0409)",
    origin: "Internal Historical Complaint",
    sourceAttribution: "SENTRIX Internal Case Archive",
    firstObserved: "2026-12-15",
    lastObserved: "2026-12-18",
    recurrenceCount: 2,
    matchedIndicators: ["198.51.100.42", "payroll-update-portal[.]example"],
    matchingEvidence:
      "Both CMP-2026-0409 and CMP-2026-0412 resolved to IP 198.51.100.42 within a 72-hour window.",
    confidence: "Medium",
    limitations:
      "Shared IPv4 address on a commercial hosting provider; does not prove common perpetrator.",
    isDemo: true,
  },
  {
    id: "HIST-EXT-7721",
    title: "Credential Harvesting Infrastructure Cluster",
    origin: "External Public Threat Intel",
    sourceAttribution: "OpenPhish / Community Threat Feed (Demo)",
    firstObserved: "2026-11-29",
    lastObserved: "2026-12-17",
    recurrenceCount: 5,
    matchedIndicators: ["198.51.100.42"],
    matchingEvidence:
      "External feed reported 5 unrelated phishing domains hosted on 198.51.100.42.",
    confidence: "High",
    limitations:
      "External feed provides indicator sightings only; no victim context available.",
    isDemo: true,
  },
];

export const DEMO_TIMELINE: TimelineEvent[] = [
  {
    id: "tl-1",
    investigationId: "INV-2026-088",
    stage: "Complaint Submission",
    title: "Complaint CMP-2026-0412 Logged",
    description: "Victim submitted phishing report with URL and sender email.",
    timestamp: "2026-12-18 09:14 UTC",
    actor: "Intake Portal",
    isDemo: true,
  },
  {
    id: "tl-2",
    investigationId: "INV-2026-088",
    stage: "Indicator Extraction",
    title: "4 Digital Indicators Extracted",
    description: "Extracted URL, domain, email, and resolved IP 198.51.100.42.",
    timestamp: "2026-12-18 09:15 UTC",
    actor: "Complaint Agent",
    isDemo: true,
  },
  {
    id: "tl-3",
    investigationId: "INV-2026-088",
    stage: "Threat Intelligence Check",
    title: "Public Threat Feed Match",
    description: "IP 198.51.100.42 matched 2 external phishing feed records.",
    timestamp: "2026-12-18 09:18 UTC",
    actor: "Threat Intelligence Agent",
    isDemo: true,
  },
  {
    id: "tl-4",
    investigationId: "INV-2026-088",
    stage: "Historical Match",
    title: "Internal Historical Match Found",
    description: "Matched internal complaint CMP-2026-0409 on shared IP.",
    timestamp: "2026-12-18 09:19 UTC",
    actor: "Historical Intelligence Agent",
    isDemo: true,
  },
  {
    id: "tl-5",
    investigationId: "INV-2026-088",
    stage: "Correlation Discovery",
    title: "Potential Infrastructure Relationship",
    description: "Linked CMP-2026-0412 and CMP-2026-0409 via 198.51.100.42.",
    timestamp: "2026-12-18 09:20 UTC",
    actor: "Correlation Agent",
    isDemo: true,
  },
  {
    id: "tl-6",
    investigationId: "INV-2026-088",
    stage: "Investigator Review",
    title: "Awaiting Human Validation",
    description: "Draft report RPT-2026-088 queued for investigator sign-off.",
    timestamp: "2026-12-18 10:05 UTC",
    actor: "Lead Investigator (Demo)",
    isDemo: true,
  },
];

export const DEMO_REPORTS: IntelligenceReport[] = [
  {
    id: "RPT-2026-088",
    investigationId: "INV-2026-088",
    title: "Intelligence Report: Credential Phishing & Shared Hosting Overlap",
    generatedAt: "2026-12-18 09:22 UTC",
    humanReviewStatus: "Pending Review",
    incidentSummary:
      "Targeted credential phishing campaign using a newly registered domain (secure-verify-billing-portal[.]example) hosted on 198.51.100.42, which also appears in internal complaint CMP-2026-0409.",
    complaintDetails:
      "CMP-2026-0412 reported on 2026-12-18 involving SMS and email lures.",
    extractedIndicators: [
      "https://secure-verify-billing-portal[.]example/login",
      "secure-verify-billing-portal[.]example",
      "198.51.100.42",
      "billing-alert@secure-verify-billing-portal[.]example",
    ],
    threatIntelFindings: [
      "IP 198.51.100.42 flagged in 2 public phishing feeds (Demo).",
    ],
    historicalMatches: [
      "Internal complaint CMP-2026-0409 (Executive Payroll Redirect Attempt) shares IP 198.51.100.42.",
    ],
    correlationEvidence: [
      "Potential relationship via shared hosting IP 198.51.100.42. Not proof of a common perpetrator.",
    ],
    sourceReferences: ["CMP-2026-0412", "CMP-2026-0409", "EV-IP-903"],
    confidenceLevel: "Medium-High (0.84) — Pending Human Review",
    uncertainties: [
      "Shared hosting IP may host unrelated legitimate or malicious tenants.",
      "Live phishing page was not visited.",
    ],
    recommendedSteps: [
      "Issue passive takedown/abuse notice to hosting provider for 198.51.100.42.",
      "Notify internal mail gateway to block sender domain.",
      "Obtain investigator sign-off before linking cases formally.",
    ],
    isDemo: true,
  },
];
