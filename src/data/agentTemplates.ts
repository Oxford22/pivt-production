import { palantirActions, getPalantirActionById } from "./palantirActions";

export interface AgentTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  trigger_type: string;
  trigger_config: Record<string, any>;
  flow_definition: FlowStep[];
  isPalantirPowered?: boolean;
}

export interface FlowStep {
  id: string;
  type: "trigger" | "condition" | "action" | "palantir";
  config: Record<string, any>;
  label: string;
  icon: string;
  palantirAction?: any;
}

// Palantir-powered agent templates
export const palantirAgentTemplates: AgentTemplate[] = [
  {
    id: "intelligent-closing-monitor",
    name: "Intelligent Closing Monitor",
    description: "Predict deal delays and proactively alert on bottlenecks using Palantir ML",
    icon: "Clock",
    category: "intelligence",
    trigger_type: "event",
    trigger_config: { event: "deal_state_change" },
    isPalantirPowered: true,
    flow_definition: [
      {
        id: "trigger-1",
        type: "trigger",
        config: { event: "deal_state_change" },
        label: "Deal State Changed",
        icon: "Zap"
      },
      {
        id: "palantir-1",
        type: "palantir",
        config: {},
        label: "Closing Timeline Prediction",
        icon: "Clock",
        palantirAction: getPalantirActionById("closing-prediction")
      },
      {
        id: "condition-1",
        type: "condition",
        config: { field: "predicted_delay_days", operator: "gt", value: 3 },
        label: "Delay > 3 Days?",
        icon: "GitBranch"
      },
      {
        id: "action-1",
        type: "action",
        config: { type: "notification", channel: "email", recipients: ["deal-team@company.com"] },
        label: "Alert Deal Team",
        icon: "Mail"
      }
    ]
  },
  {
    id: "proactive-fraud-gate",
    name: "Proactive Fraud Gate",
    description: "Score recipients for fraud risk and auto-quarantine suspicious entries",
    icon: "ShieldAlert",
    category: "compliance",
    trigger_type: "event",
    trigger_config: { event: "recipient_added" },
    isPalantirPowered: true,
    flow_definition: [
      {
        id: "trigger-1",
        type: "trigger",
        config: { event: "recipient_added" },
        label: "Recipient Added",
        icon: "UserPlus"
      },
      {
        id: "palantir-1",
        type: "palantir",
        config: { threshold: 70 },
        label: "Fraud Scoring",
        icon: "ShieldAlert",
        palantirAction: getPalantirActionById("fraud-scoring")
      },
      {
        id: "palantir-2",
        type: "palantir",
        config: {},
        label: "Conflict Detection",
        icon: "Radar",
        palantirAction: getPalantirActionById("conflict-detection")
      },
      {
        id: "condition-1",
        type: "condition",
        config: { field: "fraud_score", operator: "gt", value: 70 },
        label: "Risk Score > 70?",
        icon: "AlertTriangle"
      },
      {
        id: "action-1",
        type: "action",
        config: { type: "update_record", table: "recipients", field: "status", value: "quarantined" },
        label: "Quarantine Recipient",
        icon: "Shield"
      }
    ]
  },
  {
    id: "continuous-compliance-agent",
    name: "Continuous Compliance Agent",
    description: "Daily OFAC screening with automatic remediation email triggers",
    icon: "Shield",
    category: "compliance",
    trigger_type: "scheduled",
    trigger_config: { schedule: "0 6 * * *", description: "Daily at 6 AM" },
    isPalantirPowered: true,
    flow_definition: [
      {
        id: "trigger-1",
        type: "trigger",
        config: { schedule: "daily", time: "06:00" },
        label: "Daily at 6 AM",
        icon: "Clock"
      },
      {
        id: "palantir-1",
        type: "palantir",
        config: { auto_quarantine: true },
        label: "OFAC Screening",
        icon: "Shield",
        palantirAction: getPalantirActionById("ofac-screening")
      },
      {
        id: "palantir-2",
        type: "palantir",
        config: {},
        label: "KYC Verification",
        icon: "UserCheck",
        palantirAction: getPalantirActionById("kyc-verification")
      },
      {
        id: "palantir-3",
        type: "palantir",
        config: { email_template: "reminder" },
        label: "Auto Remediation",
        icon: "Send",
        palantirAction: getPalantirActionById("compliance-remediation")
      }
    ]
  },
  {
    id: "network-intelligence-watchdog",
    name: "Network Intelligence Watchdog",
    description: "Analyze entity networks to detect shell companies and suspicious patterns",
    icon: "Network",
    category: "intelligence",
    trigger_type: "event",
    trigger_config: { event: "deal_created" },
    isPalantirPowered: true,
    flow_definition: [
      {
        id: "trigger-1",
        type: "trigger",
        config: { event: "deal_created" },
        label: "New Deal Created",
        icon: "Zap"
      },
      {
        id: "palantir-1",
        type: "palantir",
        config: { depth: 3 },
        label: "Network Analysis",
        icon: "Network",
        palantirAction: getPalantirActionById("network-analysis")
      },
      {
        id: "condition-1",
        type: "condition",
        config: { field: "hub_entities_count", operator: "gt", value: 0 },
        label: "Hub Entities Found?",
        icon: "GitBranch"
      },
      {
        id: "action-1",
        type: "action",
        config: { type: "notification", channel: "slack", message: "Suspicious network pattern detected" },
        label: "Alert Compliance Team",
        icon: "Bell"
      }
    ]
  },
  {
    id: "smart-document-processor",
    name: "Smart Document Processor",
    description: "Extract data, compare versions, and detect discrepancies automatically",
    icon: "FileSearch",
    category: "document",
    trigger_type: "event",
    trigger_config: { event: "document_uploaded" },
    isPalantirPowered: true,
    flow_definition: [
      {
        id: "trigger-1",
        type: "trigger",
        config: { event: "document_uploaded" },
        label: "Document Uploaded",
        icon: "Upload"
      },
      {
        id: "palantir-1",
        type: "palantir",
        config: {},
        label: "Data Extraction",
        icon: "FileSearch",
        palantirAction: getPalantirActionById("data-extraction")
      },
      {
        id: "palantir-2",
        type: "palantir",
        config: {},
        label: "Discrepancy Detection",
        icon: "AlertCircle",
        palantirAction: getPalantirActionById("discrepancy-detection")
      },
      {
        id: "condition-1",
        type: "condition",
        config: { field: "discrepancy_count", operator: "gt", value: 0 },
        label: "Discrepancies Found?",
        icon: "GitBranch"
      },
      {
        id: "action-1",
        type: "action",
        config: { type: "notification", channel: "email", message: "Review required: discrepancies detected" },
        label: "Notify Deal Team",
        icon: "Mail"
      }
    ]
  },
  {
    id: "wire-anomaly-detector",
    name: "Wire Anomaly Detector",
    description: "Monitor wire corridors for anomalies and alert on rejections",
    icon: "Radio",
    category: "automation",
    trigger_type: "event",
    trigger_config: { event: "wire_initiated" },
    isPalantirPowered: true,
    flow_definition: [
      {
        id: "trigger-1",
        type: "trigger",
        config: { event: "wire_initiated" },
        label: "Wire Initiated",
        icon: "Zap"
      },
      {
        id: "palantir-1",
        type: "palantir",
        config: {},
        label: "Wire Monitoring",
        icon: "Radio",
        palantirAction: getPalantirActionById("wire-monitoring")
      },
      {
        id: "condition-1",
        type: "condition",
        config: { field: "anomaly_detected", operator: "equals", value: true },
        label: "Anomaly Detected?",
        icon: "AlertTriangle"
      },
      {
        id: "action-1",
        type: "action",
        config: { type: "notification", channel: "sms", message: "URGENT: Wire anomaly detected" },
        label: "SMS Alert",
        icon: "Phone"
      }
    ]
  },
  {
    id: "lp-performance-tracker",
    name: "LP Performance Tracker",
    description: "Weekly LP performance reports with IRR/MOIC calculations",
    icon: "FileBarChart",
    category: "reporting",
    trigger_type: "scheduled",
    trigger_config: { schedule: "0 9 * * 1", description: "Every Monday at 9 AM" },
    isPalantirPowered: true,
    flow_definition: [
      {
        id: "trigger-1",
        type: "trigger",
        config: { schedule: "weekly", day: "monday", time: "09:00" },
        label: "Every Monday 9 AM",
        icon: "Clock"
      },
      {
        id: "palantir-1",
        type: "palantir",
        config: {},
        label: "LP Report Generation",
        icon: "FileBarChart",
        palantirAction: getPalantirActionById("lp-report")
      },
      {
        id: "action-1",
        type: "action",
        config: { type: "notification", channel: "email", recipients: ["lps@fund.com"] },
        label: "Email LP Report",
        icon: "Send"
      }
    ]
  },
  {
    id: "what-if-scenario-generator",
    name: "What-If Scenario Generator",
    description: "Run waterfall simulations and generate impact reports on demand",
    icon: "FlaskConical",
    category: "simulation",
    trigger_type: "manual",
    trigger_config: {},
    isPalantirPowered: true,
    flow_definition: [
      {
        id: "trigger-1",
        type: "trigger",
        config: {},
        label: "Manual Trigger",
        icon: "Play"
      },
      {
        id: "palantir-1",
        type: "palantir",
        config: {},
        label: "What-If Scenario",
        icon: "FlaskConical",
        palantirAction: getPalantirActionById("what-if-scenario")
      },
      {
        id: "action-1",
        type: "action",
        config: { type: "notification", channel: "email", message: "Scenario analysis complete" },
        label: "Send Results",
        icon: "Mail"
      }
    ]
  },
  {
    id: "auto-resolve-issues",
    name: "Auto-Resolve Issues",
    description: "Automatically resolve discrepancies using authoritative sources",
    icon: "Wand2",
    category: "automation",
    trigger_type: "event",
    trigger_config: { event: "discrepancy_detected" },
    isPalantirPowered: true,
    flow_definition: [
      {
        id: "trigger-1",
        type: "trigger",
        config: { event: "discrepancy_detected" },
        label: "Discrepancy Detected",
        icon: "AlertCircle"
      },
      {
        id: "palantir-1",
        type: "palantir",
        config: { max_resolution_score: 80 },
        label: "Auto-Resolve Issues",
        icon: "Wand2",
        palantirAction: getPalantirActionById("autonomous-resolve")
      },
      {
        id: "condition-1",
        type: "condition",
        config: { field: "escalated_count", operator: "gt", value: 0 },
        label: "Escalations Needed?",
        icon: "GitBranch"
      },
      {
        id: "action-1",
        type: "action",
        config: { type: "notification", channel: "slack", message: "Manual review required for escalated issues" },
        label: "Notify Team",
        icon: "Bell"
      }
    ]
  },
  {
    id: "predictive-issues-alert",
    name: "Predictive Issues Alert",
    description: "Proactively identify potential deal issues before they occur",
    icon: "Eye",
    category: "prediction",
    trigger_type: "scheduled",
    trigger_config: { schedule: "0 8 * * *", description: "Daily at 8 AM" },
    isPalantirPowered: true,
    flow_definition: [
      {
        id: "trigger-1",
        type: "trigger",
        config: { schedule: "daily", time: "08:00" },
        label: "Daily at 8 AM",
        icon: "Clock"
      },
      {
        id: "palantir-1",
        type: "palantir",
        config: {},
        label: "Predict Issues",
        icon: "Eye",
        palantirAction: getPalantirActionById("issue-prediction")
      },
      {
        id: "condition-1",
        type: "condition",
        config: { field: "high_severity_issues", operator: "gt", value: 0 },
        label: "High Severity Issues?",
        icon: "AlertTriangle"
      },
      {
        id: "action-1",
        type: "action",
        config: { type: "notification", channel: "email", message: "Predictive alert: potential issues detected" },
        label: "Alert Deal Team",
        icon: "Mail"
      }
    ]
  }
];

// Legacy agent templates (non-Palantir)
export const agentTemplates: AgentTemplate[] = [
  {
    id: "revenue-monitor",
    name: "Revenue Monitor",
    description: "Watch for deals over $50k and alert sales team",
    icon: "TrendingUp",
    category: "finance",
    trigger_type: "event",
    trigger_config: {
      event: "deal_created",
      filters: { amount_gte: 50000 },
    },
    flow_definition: [
      {
        id: "trigger-1",
        type: "trigger",
        config: { event: "deal_created" },
        label: "New Deal Created",
        icon: "Zap",
      },
      {
        id: "condition-1",
        type: "condition",
        config: { field: "amount", operator: "gte", value: 50000 },
        label: "Amount ≥ $50k",
        icon: "GitBranch",
      },
      {
        id: "action-1",
        type: "action",
        config: { type: "notification", channel: "email", recipients: ["sales@company.com"] },
        label: "Email Sales Team",
        icon: "Mail",
      },
    ],
  },
  {
    id: "weekly-summary",
    name: "Weekly Summary",
    description: "Every Friday, summarize project status and send report",
    icon: "Calendar",
    category: "reporting",
    trigger_type: "scheduled",
    trigger_config: {
      schedule: "0 9 * * 5",
    },
    flow_definition: [
      {
        id: "trigger-1",
        type: "trigger",
        config: { schedule: "weekly", day: "friday", time: "09:00" },
        label: "Every Friday 9 AM",
        icon: "Clock",
      },
      {
        id: "action-1",
        type: "action",
        config: { type: "ai_analyze", prompt: "Summarize all deals, payments, and compliance activities from the past week" },
        label: "AI Weekly Summary",
        icon: "FileText",
      },
      {
        id: "action-2",
        type: "action",
        config: { type: "notification", channel: "email", recipients: ["team@company.com"] },
        label: "Email Report",
        icon: "Send",
      },
    ],
  },
  {
    id: "payment-tracker",
    name: "Payment Failure Alert",
    description: "Notify team when payments fail and suggest fixes",
    icon: "AlertCircle",
    category: "finance",
    trigger_type: "event",
    trigger_config: {
      event: "payment_failed",
    },
    flow_definition: [
      {
        id: "trigger-1",
        type: "trigger",
        config: { event: "payment_failed" },
        label: "Payment Failed",
        icon: "XCircle",
      },
      {
        id: "action-1",
        type: "action",
        config: { type: "ai_analyze", prompt: "Analyze failure reason and suggest remediation steps" },
        label: "AI Diagnosis",
        icon: "Stethoscope",
      },
      {
        id: "action-2",
        type: "action",
        config: { type: "notification", channel: "slack", include_ai_suggestions: true },
        label: "Alert Finance Team",
        icon: "MessageSquare",
      },
    ],
  },
];

// Combined templates for easy access
export const allAgentTemplates = [...palantirAgentTemplates, ...agentTemplates];

export const triggerTypes = [
  {
    id: "event",
    label: "Event Trigger",
    description: "React to system events",
    icon: "Zap",
    options: [
      { value: "deal_created", label: "Deal Created" },
      { value: "deal_state_change", label: "Deal State Changed" },
      { value: "payment_created", label: "Payment Created" },
      { value: "payment_failed", label: "Payment Failed" },
      { value: "kyc_submitted", label: "KYC Submitted" },
      { value: "document_uploaded", label: "Document Uploaded" },
      { value: "recipient_added", label: "Recipient Added" },
      { value: "discrepancy_detected", label: "Discrepancy Detected" },
      { value: "wire_initiated", label: "Wire Initiated" },
    ],
  },
  {
    id: "scheduled",
    label: "Scheduled",
    description: "Run on a schedule",
    icon: "Clock",
    options: [
      { value: "daily", label: "Daily" },
      { value: "weekly", label: "Weekly" },
      { value: "monthly", label: "Monthly" },
      { value: "custom", label: "Custom Cron" },
    ],
  },
  {
    id: "manual",
    label: "Manual",
    description: "Run on demand",
    icon: "Play",
    options: [],
  },
  {
    id: "conversation",
    label: "From Conversation",
    description: "Created from Newton chat",
    icon: "MessageSquare",
    options: [],
  },
];

export const actionTypes = [
  {
    id: "notification",
    label: "Send Notification",
    description: "Send email, Slack, or SMS",
    icon: "Bell",
    fields: [
      { name: "channel", type: "select", options: ["email", "slack", "sms"] },
      { name: "recipients", type: "text", placeholder: "Recipients" },
      { name: "message", type: "textarea", placeholder: "Message" },
    ],
  },
  {
    id: "ai_analyze",
    label: "AI Analysis",
    description: "Analyze with Newton AI",
    icon: "Brain",
    fields: [
      { name: "prompt", type: "textarea", placeholder: "What should Newton analyze?" },
      { name: "save_to_field", type: "text", placeholder: "Save result to field" },
    ],
  },
  {
    id: "update_record",
    label: "Update Record",
    description: "Modify database records",
    icon: "Database",
    fields: [
      { name: "table", type: "text", placeholder: "Table name" },
      { name: "field", type: "text", placeholder: "Field to update" },
      { name: "value", type: "text", placeholder: "New value" },
    ],
  },
  {
    id: "api_call",
    label: "API Call",
    description: "Call external API",
    icon: "Link",
    fields: [
      { name: "url", type: "text", placeholder: "API endpoint" },
      { name: "method", type: "select", options: ["GET", "POST", "PUT", "DELETE"] },
      { name: "body", type: "textarea", placeholder: "Request body (JSON)" },
    ],
  },
];

export const conditionTypes = [
  {
    id: "compare",
    label: "Compare Value",
    description: "Check if value meets condition",
    icon: "GitBranch",
    operators: ["equals", "not_equals", "gt", "gte", "lt", "lte", "contains"],
  },
  {
    id: "exists",
    label: "Field Exists",
    description: "Check if field has value",
    icon: "CheckCircle",
    operators: ["is_empty", "is_not_empty"],
  },
];
