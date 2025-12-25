// Policy Version Control - Types
// "Git for Financial Rules" - Core type definitions

export type PolicyType = 'covenant' | 'borrowing_base' | 'waterfall' | 'ineligibility';

export type RuleOperator = 
  | 'equals' | 'not_equals' 
  | 'greater_than' | 'greater_than_or_equal'
  | 'less_than' | 'less_than_or_equal'
  | 'between' | 'not_between'
  | 'in' | 'not_in'
  | 'contains' | 'not_contains'
  | 'exists' | 'not_exists';

export type ActionType = 
  | 'block_drawdowns' | 'trigger_default_rate' | 'notify'
  | 'exclude' | 'include' | 'adjust' | 'cap'
  | 'escalate' | 'log' | 'alert';

export type ThresholdType = 'maximum' | 'minimum' | 'range' | 'exact';

export type FrequencyType = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annually' | 'on_demand';

// ============ Core Policy Definition ============

export interface PolicyDefinition {
  id: string;
  type: PolicyType;
  name: string;
  version: string;
  description?: string;
  effectiveDate: string;
  expirationDate?: string;
  rules: PolicyRule[];
  metadata: PolicyMetadata;
}

export interface PolicyMetadata {
  author?: string;
  createdAt: string;
  updatedAt: string;
  tags?: string[];
  facilityId?: string;
  dealId?: string;
  legalReference?: string;
  notes?: string;
}

// ============ Policy Rules ============

export interface PolicyRule {
  id: string;
  name: string;
  description?: string;
  category: string;
  expression: RuleExpression;
  enabled: boolean;
  priority: number;
  actions: RuleAction[];
}

export interface RuleExpression {
  type: 'simple' | 'compound' | 'formula';
  condition?: SimpleCondition;
  conditions?: CompoundCondition;
  formula?: FormulaExpression;
}

export interface SimpleCondition {
  field: string;
  operator: RuleOperator;
  value: string | number | boolean | string[] | number[];
  valueSource?: 'literal' | 'field' | 'parameter';
}

export interface CompoundCondition {
  logic: 'AND' | 'OR' | 'NOT';
  conditions: (SimpleCondition | CompoundCondition)[];
}

export interface FormulaExpression {
  expression: string;
  variables: FormulaVariable[];
  result: string;
}

export interface FormulaVariable {
  name: string;
  source: string;
  transformations?: string[];
}

export interface RuleAction {
  type: ActionType;
  target?: string;
  value?: string | number;
  parameters?: Record<string, unknown>;
  recipients?: string[];
}

// ============ Covenant-Specific Types ============

export interface CovenantPolicy extends PolicyDefinition {
  type: 'covenant';
  covenants: CovenantRule[];
}

export interface CovenantRule {
  id: string;
  name: string;
  metric: string;
  formula: CovenantFormula;
  thresholdType: ThresholdType;
  threshold: number | ThresholdSchedule;
  frequency: FrequencyType;
  testDate: string;
  curePeriod: number;
  waiverEligible: boolean;
  breachActions: RuleAction[];
  calculationNotes?: string;
}

export interface CovenantFormula {
  expression: string;
  numerator?: FormulaComponent;
  denominator?: FormulaComponent;
  components: FormulaComponent[];
}

export interface FormulaComponent {
  name: string;
  source: string;
  addBacks?: string[];
  exclusions?: string[];
  cap?: number;
}

export interface ThresholdSchedule {
  steps: ThresholdStep[];
}

export interface ThresholdStep {
  through?: string;
  after?: string;
  value: number;
}

// ============ Borrowing Base Types ============

export interface BorrowingBasePolicy extends PolicyDefinition {
  type: 'borrowing_base';
  arRules: ARIneligibilityRule[];
  inventoryRules: InventoryRule[];
  reserves: ReserveRule[];
  advanceRates: AdvanceRateRule[];
  concentrationLimits: ConcentrationRule[];
  dilutionAdjustment?: DilutionRule;
  subLimits?: SubLimitRule[];
}

export interface ARIneligibilityRule {
  id: string;
  name: string;
  condition: RuleExpression;
  action: 'exclude' | 'reduce' | 'taint';
  priority: number;
  waivable: boolean;
  threshold?: number;
  thresholdAdjustable?: boolean;
  thresholdMin?: number;
  thresholdMax?: number;
}

export interface InventoryRule {
  id: string;
  name: string;
  categories: string[];
  excludeCategories?: string[];
  condition?: RuleExpression;
  valuationMethod: 'cost' | 'nolv' | 'lower_of';
  advanceRate: number;
}

export interface ReserveRule {
  id: string;
  name: string;
  type: 'fixed' | 'calculated' | 'conditional';
  amount?: number;
  formula?: string;
  condition?: RuleExpression;
}

export interface AdvanceRateRule {
  id: string;
  collateralType: 'ar' | 'inventory' | 'equipment';
  category?: string;
  baseRate: number;
  adjustments?: RateAdjustment[];
}

export interface RateAdjustment {
  condition: RuleExpression;
  adjustment: number;
  adjustmentType: 'add' | 'subtract' | 'multiply';
}

export interface ConcentrationRule {
  id: string;
  name: string;
  type: 'debtor' | 'industry' | 'geography' | 'currency';
  limit: number;
  limitType: 'percentage' | 'absolute';
  exceptions?: ConcentrationException[];
}

export interface ConcentrationException {
  name: string;
  limit: number;
  condition: RuleExpression;
}

export interface DilutionRule {
  baseThreshold: number;
  adjustmentFormula: string;
  lookbackPeriod: number;
}

export interface SubLimitRule {
  id: string;
  name: string;
  collateralType: string;
  limit: number;
  limitType: 'percentage' | 'absolute';
}

// ============ Version Control Types ============

export interface PolicyRepository {
  id: string;
  name: string;
  type: PolicyType;
  facilityId?: string;
  dealId?: string;
  description?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PolicyCommit {
  id: string;
  repositoryId: string;
  commitHash: string;
  parentHash?: string;
  authorId: string;
  message: string;
  policyContent: PolicyDefinition;
  policySchemaVersion: string;
  createdAt: string;
  signature?: string;
}

export interface PolicyBranch {
  id: string;
  repositoryId: string;
  name: string;
  headCommitId?: string;
  isProtected: boolean;
  createdAt: string;
}

export interface PolicyDeployment {
  id: string;
  repositoryId: string;
  commitId: string;
  environment: 'staging' | 'production';
  deployedBy: string;
  deployedAt: string;
  rollbackFromId?: string;
  status: 'active' | 'rolled_back' | 'superseded';
}

export interface PolicyChangeRequest {
  id: string;
  repositoryId: string;
  sourceBranch: string;
  targetBranch: string;
  title: string;
  description?: string;
  status: 'open' | 'approved' | 'rejected' | 'merged';
  createdBy: string;
  reviewedBy?: string;
  createdAt: string;
  mergedAt?: string;
}

export interface PolicyApproval {
  id: string;
  changeRequestId: string;
  approverId: string;
  approvalType: 'legal' | 'credit' | 'compliance' | 'executive';
  status: 'pending' | 'approved' | 'rejected';
  comments?: string;
  createdAt: string;
}

// ============ Testing Types ============

export interface PolicyTestSuite {
  id: string;
  repositoryId: string;
  name: string;
  description?: string;
  testCases: PolicyTestCase[];
  createdBy: string;
  createdAt: string;
}

export interface PolicyTestCase {
  id: string;
  name: string;
  description?: string;
  inputs: Record<string, unknown>;
  expectedOutputs: Record<string, unknown>;
  assertions: TestAssertion[];
}

export interface TestAssertion {
  field: string;
  operator: RuleOperator;
  value: unknown;
  message?: string;
}

export interface PolicyTestRun {
  id: string;
  suiteId: string;
  commitId: string;
  status: 'running' | 'passed' | 'failed';
  passedCount: number;
  failedCount: number;
  results: TestCaseResult[];
  runBy: string;
  runAt: string;
  durationMs: number;
}

export interface TestCaseResult {
  testCaseId: string;
  passed: boolean;
  actualOutputs: Record<string, unknown>;
  assertionResults: AssertionResult[];
  error?: string;
  durationMs: number;
}

export interface AssertionResult {
  assertion: TestAssertion;
  passed: boolean;
  actualValue: unknown;
  message?: string;
}

// ============ Diff Types ============

export interface PolicyDiff {
  commitA: string;
  commitB: string;
  changes: PolicyChange[];
  summary: DiffSummary;
}

export interface PolicyChange {
  path: string;
  type: 'added' | 'removed' | 'modified';
  oldValue?: unknown;
  newValue?: unknown;
  impactAnalysis?: ChangeImpact;
}

export interface ChangeImpact {
  severity: 'low' | 'medium' | 'high' | 'critical';
  affectedEntities: string[];
  financialImpact?: number;
  description: string;
}

export interface DiffSummary {
  totalChanges: number;
  added: number;
  removed: number;
  modified: number;
  impactLevel: 'low' | 'medium' | 'high' | 'critical';
}

// ============ Execution Types ============

export interface PolicyExecutionContext {
  policyId: string;
  commitHash: string;
  inputs: Record<string, unknown>;
  timestamp: string;
  executedBy?: string;
}

export interface PolicyExecutionResult {
  success: boolean;
  outputs: Record<string, unknown>;
  ruleResults: RuleExecutionResult[];
  errors?: string[];
  warnings?: string[];
  executionTimeMs: number;
}

export interface RuleExecutionResult {
  ruleId: string;
  ruleName: string;
  triggered: boolean;
  conditionMet: boolean;
  actionsExecuted: string[];
  outputs: Record<string, unknown>;
}
