from typing import List, Dict

SIX_AGENT_TEMPLATES: List[Dict[str, str]] = [
    {
        "agent_name": "Complaint Agent",
        "role": "Intake, Classification & Indicator Extraction",
        "task_description": "Parses incoming complaints, classifies incident type, and extracts digital indicators.",
    },
    {
        "agent_name": "URL Intelligence Agent",
        "role": "Safe URL & Domain Reputation Analysis",
        "task_description": "Safely inspects URLs and domains without visiting or executing suspicious targets.",
    },
    {
        "agent_name": "Threat Intelligence Agent",
        "role": "Public Threat Feed Enrichment",
        "task_description": "Queries configured public threat intelligence sources while preserving provenance.",
    },
    {
        "agent_name": "Historical Intelligence Agent",
        "role": "Internal Archive & Recurrence Search",
        "task_description": "Searches historical complaints and previously observed indicators for recurring patterns.",
    },
    {
        "agent_name": "Correlation Agent",
        "role": "Cross-Incident Relationship Mapping",
        "task_description": "Identifies potential relationships across incidents based on shared indicators without assuming common attribution.",
    },
    {
        "agent_name": "Intelligence Report Agent",
        "role": "Structured Evidence Synthesis",
        "task_description": "Compiles agent findings, uncertainties, and evidence sources into an investigator-ready report.",
    },
]
