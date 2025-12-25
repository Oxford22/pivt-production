export interface PalantirAction {
  id: string;
  name: string;
  description: string;
  category: 'intelligence' | 'compliance' | 'prediction' | 'document' | 'automation' | 'simulation';
  icon: string;
  inputs: PalantirActionInput[];
  outputs: string[];
  estimatedDuration: string;
  requiresDealContext: boolean;
  edgeFunctionName: string;
  actionType: string;
}

export interface PalantirActionInput {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'select';
  required: boolean;
  options?: string[];
  placeholder?: string;
}

export const palantirActions: PalantirAction[] = [
  // Intelligence Actions
  {
    id: 'fraud-scoring',
    name: 'Fraud Scoring',
    description: 'Calculate fraud risk score for deal recipients using ML analysis',
    category: 'intelligence',
    icon: 'ShieldAlert',
    inputs: [
      { name: 'threshold', type: 'number', required: false, placeholder: 'Alert threshold (0-100)' }
    ],
    outputs: ['fraud_score', 'risk_factors', 'recommendation'],
    estimatedDuration: '2-5s',
    requiresDealContext: true,
    edgeFunctionName: 'fraud-scoring',
    actionType: 'palantir_fraud_scoring'
  },
  {
    id: 'conflict-detection',
    name: 'Conflict Detection',
    description: 'Detect conflicts of interest across parties and deals',
    category: 'intelligence',
    icon: 'Radar',
    inputs: [],
    outputs: ['conflicts', 'severity', 'affected_parties'],
    estimatedDuration: '3-8s',
    requiresDealContext: true,
    edgeFunctionName: 'conflict-detection',
    actionType: 'palantir_conflict_detection'
  },
  {
    id: 'network-analysis',
    name: 'Network Intelligence',
    description: 'Analyze entity network for suspicious patterns and shell companies',
    category: 'intelligence',
    icon: 'Network',
    inputs: [
      { name: 'depth', type: 'number', required: false, placeholder: 'Connection depth (1-5)' }
    ],
    outputs: ['network_graph', 'hub_entities', 'risk_patterns'],
    estimatedDuration: '5-15s',
    requiresDealContext: false,
    edgeFunctionName: 'network-intelligence',
    actionType: 'palantir_network_analysis'
  },
  {
    id: 'risk-assessment',
    name: 'Risk Assessment',
    description: 'Comprehensive deal risk analysis with AI-powered insights',
    category: 'intelligence',
    icon: 'AlertTriangle',
    inputs: [],
    outputs: ['risk_score', 'risk_categories', 'mitigation_steps'],
    estimatedDuration: '4-10s',
    requiresDealContext: true,
    edgeFunctionName: 'palantir-aip-agent',
    actionType: 'palantir_risk_assessment'
  },

  // Compliance Actions
  {
    id: 'ofac-screening',
    name: 'OFAC Screening',
    description: 'Screen recipients against OFAC sanctions list',
    category: 'compliance',
    icon: 'Shield',
    inputs: [
      { name: 'auto_quarantine', type: 'boolean', required: false }
    ],
    outputs: ['matches', 'quarantined_recipients', 'screening_status'],
    estimatedDuration: '2-5s',
    requiresDealContext: true,
    edgeFunctionName: 'regulatory-feed',
    actionType: 'palantir_ofac_screening'
  },
  {
    id: 'kyc-verification',
    name: 'KYC Verification',
    description: 'Check KYC completion status for all parties',
    category: 'compliance',
    icon: 'UserCheck',
    inputs: [],
    outputs: ['kyc_status', 'missing_documents', 'verification_summary'],
    estimatedDuration: '1-3s',
    requiresDealContext: true,
    edgeFunctionName: 'alloy-orchestration',
    actionType: 'palantir_kyc_check'
  },
  {
    id: 'compliance-remediation',
    name: 'Auto Remediation',
    description: 'Automatically send remediation requests for compliance gaps',
    category: 'compliance',
    icon: 'Send',
    inputs: [
      { name: 'email_template', type: 'select', required: false, options: ['default', 'urgent', 'reminder'] }
    ],
    outputs: ['emails_sent', 'pending_responses', 'remediation_status'],
    estimatedDuration: '2-5s',
    requiresDealContext: true,
    edgeFunctionName: 'compliance-remediation',
    actionType: 'palantir_compliance_remediation'
  },

  // Prediction Actions
  {
    id: 'closing-prediction',
    name: 'Closing Timeline',
    description: 'Predict deal closing timeline and identify bottlenecks',
    category: 'prediction',
    icon: 'Clock',
    inputs: [],
    outputs: ['predicted_close_date', 'confidence', 'bottleneck_conditions'],
    estimatedDuration: '3-8s',
    requiresDealContext: true,
    edgeFunctionName: 'closing-prediction',
    actionType: 'palantir_closing_prediction'
  },
  {
    id: 'claim-likelihood',
    name: 'Claim Prediction',
    description: 'Predict indemnity claim likelihood based on deal structure',
    category: 'prediction',
    icon: 'TrendingUp',
    inputs: [],
    outputs: ['claim_probability', 'risk_factors', 'exposure_amount'],
    estimatedDuration: '4-10s',
    requiresDealContext: true,
    edgeFunctionName: 'palantir-aip-agent',
    actionType: 'palantir_claim_likelihood'
  },
  {
    id: 'issue-prediction',
    name: 'Predictive Issues',
    description: 'Proactively identify potential deal issues before they occur',
    category: 'prediction',
    icon: 'Eye',
    inputs: [],
    outputs: ['predicted_issues', 'severity_scores', 'prevention_actions'],
    estimatedDuration: '5-12s',
    requiresDealContext: true,
    edgeFunctionName: 'predict-issues',
    actionType: 'palantir_issue_prediction'
  },

  // Document Actions
  {
    id: 'document-compare',
    name: 'Document Comparison',
    description: 'Semantically compare document versions for material changes',
    category: 'document',
    icon: 'FileDiff',
    inputs: [
      { name: 'document_a_id', type: 'string', required: true, placeholder: 'First document ID' },
      { name: 'document_b_id', type: 'string', required: true, placeholder: 'Second document ID' }
    ],
    outputs: ['material_changes', 'risk_level', 'semantic_diff'],
    estimatedDuration: '10-30s',
    requiresDealContext: true,
    edgeFunctionName: 'document-compare',
    actionType: 'palantir_document_compare'
  },
  {
    id: 'data-extraction',
    name: 'Data Extraction',
    description: 'Extract structured data from uploaded documents using AI',
    category: 'document',
    icon: 'FileSearch',
    inputs: [],
    outputs: ['extracted_fields', 'confidence_scores', 'discrepancies'],
    estimatedDuration: '15-45s',
    requiresDealContext: true,
    edgeFunctionName: 'extract-document-data',
    actionType: 'palantir_data_extraction'
  },
  {
    id: 'discrepancy-detection',
    name: 'Discrepancy Detection',
    description: 'Detect data mismatches across documents',
    category: 'document',
    icon: 'AlertCircle',
    inputs: [],
    outputs: ['discrepancies', 'severity_breakdown', 'total_exposure'],
    estimatedDuration: '5-15s',
    requiresDealContext: true,
    edgeFunctionName: 'detect-discrepancies',
    actionType: 'palantir_discrepancy_detection'
  },

  // Automation Actions
  {
    id: 'wire-monitoring',
    name: 'Wire Monitoring',
    description: 'Monitor wire corridor for anomalies and status updates',
    category: 'automation',
    icon: 'Radio',
    inputs: [],
    outputs: ['wire_status', 'anomalies', 'eta'],
    estimatedDuration: '1-3s',
    requiresDealContext: true,
    edgeFunctionName: 'wire-monitoring',
    actionType: 'palantir_wire_monitoring'
  },
  {
    id: 'autonomous-resolve',
    name: 'Auto-Resolve Issues',
    description: 'Automatically resolve discrepancies using authoritative sources',
    category: 'automation',
    icon: 'Wand2',
    inputs: [
      { name: 'max_resolution_score', type: 'number', required: false, placeholder: 'Min confidence (0-100)' }
    ],
    outputs: ['resolved_count', 'escalated_count', 'resolution_details'],
    estimatedDuration: '5-20s',
    requiresDealContext: true,
    edgeFunctionName: 'autonomous-resolve',
    actionType: 'palantir_autonomous_resolve'
  },
  {
    id: 'lp-report',
    name: 'LP Report Generation',
    description: 'Generate LP performance reports with IRR/MOIC calculations',
    category: 'automation',
    icon: 'FileBarChart',
    inputs: [],
    outputs: ['report_url', 'metrics_summary', 'performance_data'],
    estimatedDuration: '10-30s',
    requiresDealContext: false,
    edgeFunctionName: 'lp-performance',
    actionType: 'palantir_lp_report'
  },

  // Simulation Actions
  {
    id: 'what-if-scenario',
    name: 'What-If Scenario',
    description: 'Run waterfall simulation with modified deal parameters',
    category: 'simulation',
    icon: 'FlaskConical',
    inputs: [
      { name: 'purchase_price_delta', type: 'number', required: false, placeholder: 'Price change ($)' },
      { name: 'escrow_percentage', type: 'number', required: false, placeholder: 'New escrow %' }
    ],
    outputs: ['waterfall_impact', 'recipient_changes', 'scenario_summary'],
    estimatedDuration: '3-8s',
    requiresDealContext: true,
    edgeFunctionName: 'simulation-engine',
    actionType: 'palantir_what_if'
  },
  {
    id: 'deal-memo',
    name: 'Deal Memo Generation',
    description: 'Generate comprehensive deal memo with AI analysis',
    category: 'simulation',
    icon: 'FileText',
    inputs: [],
    outputs: ['memo_content', 'key_terms', 'risk_summary'],
    estimatedDuration: '15-45s',
    requiresDealContext: true,
    edgeFunctionName: 'palantir-aip-agent',
    actionType: 'palantir_deal_memo'
  },

  // NEW: Document Intelligence Actions
  {
    id: 'aip-document-intelligence',
    name: 'AIP Document Intelligence',
    description: 'Multi-strategy AI extraction with 97%+ accuracy and per-field confidence',
    category: 'document',
    icon: 'Brain',
    inputs: [
      { name: 'strategies', type: 'select', required: false, options: ['all', 'layout_analysis', 'semantic_nlp', 'pattern_matching'] }
    ],
    outputs: ['extracted_data', 'confidence_map', 'extraction_methods', 'validation_results'],
    estimatedDuration: '15-60s',
    requiresDealContext: true,
    edgeFunctionName: 'aip-document-intelligence',
    actionType: 'palantir_aip_intelligence'
  },
  {
    id: 'autonomous-doc-collect',
    name: 'Autonomous Document Collector',
    description: 'Proactively chase missing documents with auto-escalation and smart reminders',
    category: 'automation',
    icon: 'Send',
    inputs: [
      { name: 'autoSend', type: 'boolean', required: false },
      { name: 'escalationLevel', type: 'number', required: false, placeholder: 'Escalation level (0-3)' }
    ],
    outputs: ['gaps_identified', 'requests_sent', 'completeness_score', 'estimated_completion'],
    estimatedDuration: '5-15s',
    requiresDealContext: true,
    edgeFunctionName: 'autonomous-document-collector',
    actionType: 'palantir_doc_collector'
  },
  {
    id: 'semantic-cross-verify',
    name: 'Semantic Cross-Verification',
    description: 'AI-powered entity resolution, amount reconciliation, and cross-document validation',
    category: 'document',
    icon: 'GitCompare',
    inputs: [
      { name: 'verificationDepth', type: 'select', required: false, options: ['basic', 'standard', 'thorough'] },
      { name: 'autoResolveThreshold', type: 'number', required: false, placeholder: 'Auto-resolve confidence (0-100)' }
    ],
    outputs: ['entity_matches', 'amount_variances', 'date_conflicts', 'banking_validation', 'recommendations'],
    estimatedDuration: '10-30s',
    requiresDealContext: true,
    edgeFunctionName: 'semantic-cross-verify',
    actionType: 'palantir_semantic_verify'
  },
  {
    id: 'vdr-intelligence',
    name: 'VDR Intelligence Feed',
    description: 'Real-time data room monitoring with intelligent classification and version detection',
    category: 'document',
    icon: 'Radar',
    inputs: [],
    outputs: ['new_documents', 'classifications', 'version_changes', 'completeness_score', 'alerts'],
    estimatedDuration: '2-5s',
    requiresDealContext: true,
    edgeFunctionName: 'vdr-intelligence',
    actionType: 'palantir_vdr_intelligence'
  },
  {
    id: 'ontology-requirements',
    name: 'Ontology-Driven Requirements',
    description: 'Dynamic document checklist based on deal structure and party relationships',
    category: 'document',
    icon: 'ListChecks',
    inputs: [],
    outputs: ['requirements', 'completeness_score', 'critical_gaps', 'next_actions'],
    estimatedDuration: '3-8s',
    requiresDealContext: true,
    edgeFunctionName: 'ontology-requirements',
    actionType: 'palantir_ontology_requirements'
  }
];

export const palantirActionCategories = [
  { id: 'intelligence', name: 'Intelligence', icon: 'Brain', color: 'emerald' },
  { id: 'compliance', name: 'Compliance', icon: 'Shield', color: 'cyan' },
  { id: 'prediction', name: 'Prediction', icon: 'TrendingUp', color: 'violet' },
  { id: 'document', name: 'Documents', icon: 'FileText', color: 'amber' },
  { id: 'automation', name: 'Automation', icon: 'Zap', color: 'rose' },
  { id: 'simulation', name: 'Simulation', icon: 'FlaskConical', color: 'blue' }
] as const;

export const getPalantirActionsByCategory = (category: string) => {
  return palantirActions.filter(a => a.category === category);
};

export const getPalantirActionById = (id: string) => {
  return palantirActions.find(a => a.id === id);
};
