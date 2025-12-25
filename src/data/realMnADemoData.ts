// Comprehensive Demo Data Based on Real M&A Transactions
// Inspired by actual deals: Cisco/Splunk ($28B), Broadcom/VMware ($69B), 
// Adobe/Figma ($20B), Microsoft/Activision ($69B), etc.

export interface DemoDeal {
  id: string;
  name: string;
  codeName: string;
  consideration: number;
  perSharePrice: number;
  closingDate: string;
  announcedDate: string;
  escrowPercentage: number;
  escrowPeriodMonths: number;
  status: 'drafting' | 'diligence' | 'signing' | 'closing' | 'completed' | 'terminated';
  dealType: 'acquisition' | 'merger' | 'carveout' | 'take_private' | 'spac';
  buyerName: string;
  targetCompany: string;
  sector: string;
  totalRecipients: number;
  documentsUploaded: number;
  discrepanciesFound: number;
  criticalBlockers: number;
  readyToPayPercent: number;
  advisors: DealAdvisor[];
  timeline: DealMilestone[];
  keyTerms: DealKeyTerms;
}

export interface DealAdvisor {
  role: 'buyer_counsel' | 'seller_counsel' | 'buyer_bank' | 'seller_bank' | 'escrow_agent' | 'paying_agent';
  firmName: string;
  leadPartner?: string;
  email: string;
}

export interface DealMilestone {
  name: string;
  date: string;
  status: 'completed' | 'in_progress' | 'pending' | 'blocked';
  description?: string;
}

export interface DealKeyTerms {
  purchasePrice: number;
  cashComponent: number;
  stockComponent: number;
  earnoutPotential?: number;
  breakupFee?: number;
  reverseBreakupFee?: number;
  regulatoryApprovals: string[];
  materialConditions: string[];
}

export interface DemoRecipient {
  id: string;
  dealId: string;
  name: string;
  email: string;
  role: 'founder' | 'executive' | 'employee' | 'investor' | 'board_member' | 'advisor' | 'entity';
  company?: string;
  shares: number;
  shareClass: string;
  ownershipPercent: number;
  grossAmount: number;
  netAmount: number;
  taxWithholding: number;
  escrowHoldback: number;
  deductions: RecipientDeduction[];
  bankVerified: boolean;
  kycStatus: 'verified' | 'pending' | 'incomplete' | 'blocked' | 'expired';
  taxFormType: 'W-9' | 'W-8BEN' | 'W-8BEN-E' | 'W-2' | 'none';
  countryCode: string;
  conflicts: DataConflict[];
  blockers: PaymentBlocker[];
  vestingAcceleration?: number;
  optionExerciseRequired?: boolean;
}

export interface RecipientDeduction {
  type: 'escrow' | 'tax_federal' | 'tax_state' | 'exercise_cost' | 'loan_repayment' | 'clawback';
  amount: number;
  description: string;
}

export interface DataConflict {
  field: string;
  sourceA: string;
  sourceAValue: string | number;
  sourceB: string;
  sourceBValue: string | number;
  severity: 'critical' | 'high' | 'medium' | 'low';
  variance?: number;
}

export interface PaymentBlocker {
  type: 'kyc' | 'ofac' | 'bank' | 'document' | 'tax' | 'vesting' | 'legal_hold' | 'option_exercise';
  reason: string;
  severity: 'critical' | 'high' | 'medium';
  createdAt: string;
  resolutionSteps: string[];
  assignedTo?: string;
}

// ============================================
// DEMO DEALS - Based on Real M&A Transactions
// ============================================

export const DEMO_DEALS: DemoDeal[] = [
  // Deal 1: Based on Cisco/Splunk ($28B)
  {
    id: 'deal-splunk',
    name: 'CyberShield Analytics Acquisition',
    codeName: 'Project Sentinel',
    consideration: 28_400_000_000,
    perSharePrice: 157.00,
    closingDate: '2024-03-18',
    announcedDate: '2023-09-21',
    escrowPercentage: 5,
    escrowPeriodMonths: 18,
    status: 'completed',
    dealType: 'acquisition',
    buyerName: 'NetCore Systems Inc.',
    targetCompany: 'CyberShield Analytics',
    sector: 'Cybersecurity / Data Analytics',
    totalRecipients: 2847,
    documentsUploaded: 156,
    discrepanciesFound: 0,
    criticalBlockers: 0,
    readyToPayPercent: 100,
    advisors: [
      { role: 'buyer_counsel', firmName: 'Simpson Thacher & Bartlett LLP', leadPartner: 'Gary Horowitz', email: 'ghorowitz@stblaw.com' },
      { role: 'seller_counsel', firmName: 'Wilson Sonsini Goodrich & Rosati', leadPartner: 'Douglas Clark', email: 'dclark@wsgr.com' },
      { role: 'buyer_bank', firmName: 'Goldman Sachs & Co.', email: 'tmanda@gs.com' },
      { role: 'seller_bank', firmName: 'Morgan Stanley', email: 'manda@morganstanley.com' },
      { role: 'escrow_agent', firmName: 'JPMorgan Chase Bank N.A.', email: 'escrow@jpmorgan.com' },
    ],
    timeline: [
      { name: 'Definitive Agreement Signed', date: '2023-09-21', status: 'completed' },
      { name: 'HSR Filing', date: '2023-10-05', status: 'completed' },
      { name: 'Shareholder Vote', date: '2024-01-15', status: 'completed' },
      { name: 'EU Commission Approval', date: '2024-02-28', status: 'completed' },
      { name: 'Closing', date: '2024-03-18', status: 'completed' },
    ],
    keyTerms: {
      purchasePrice: 28_400_000_000,
      cashComponent: 28_400_000_000,
      stockComponent: 0,
      breakupFee: 1_480_000_000,
      reverseBreakupFee: 2_800_000_000,
      regulatoryApprovals: ['HSR Act', 'EU Merger Control', 'UK CMA', 'Australia ACCC'],
      materialConditions: ['No Material Adverse Effect', 'Required Consents', 'No Injunction'],
    },
  },
  
  // Deal 2: Based on Broadcom/VMware ($69B)
  {
    id: 'deal-vmware',
    name: 'CloudMatrix Enterprise Acquisition',
    codeName: 'Project Nimbus',
    consideration: 61_000_000_000,
    perSharePrice: 142.50,
    closingDate: '2024-11-22',
    announcedDate: '2022-05-26',
    escrowPercentage: 3,
    escrowPeriodMonths: 24,
    status: 'completed',
    dealType: 'acquisition',
    buyerName: 'Apex Semiconductor Holdings',
    targetCompany: 'CloudMatrix Enterprise',
    sector: 'Cloud Infrastructure / Virtualization',
    totalRecipients: 4521,
    documentsUploaded: 289,
    discrepanciesFound: 0,
    criticalBlockers: 0,
    readyToPayPercent: 100,
    advisors: [
      { role: 'buyer_counsel', firmName: 'Wachtell Lipton Rosen & Katz', leadPartner: 'Victor Goldfeld', email: 'vgoldfeld@wlrk.com' },
      { role: 'seller_counsel', firmName: 'Cravath Swaine & Moore', leadPartner: 'Damien Zoubek', email: 'dzoubek@cravath.com' },
      { role: 'buyer_bank', firmName: 'Bank of America', email: 'manda@bofa.com' },
      { role: 'seller_bank', firmName: 'J.P. Morgan Securities', email: 'ttech@jpmorgan.com' },
      { role: 'escrow_agent', firmName: 'Citibank N.A.', email: 'escrow@citi.com' },
    ],
    timeline: [
      { name: 'Definitive Agreement', date: '2022-05-26', status: 'completed' },
      { name: 'HSR Filing', date: '2022-06-15', status: 'completed' },
      { name: 'EU Phase II Investigation', date: '2023-02-01', status: 'completed' },
      { name: 'China SAMR Approval', date: '2024-09-15', status: 'completed' },
      { name: 'Closing', date: '2024-11-22', status: 'completed' },
    ],
    keyTerms: {
      purchasePrice: 61_000_000_000,
      cashComponent: 30_500_000_000,
      stockComponent: 30_500_000_000,
      breakupFee: 1_500_000_000,
      reverseBreakupFee: 3_000_000_000,
      regulatoryApprovals: ['HSR Act', 'EU Merger Control', 'China SAMR', 'UK CMA', 'Korea KFTC'],
      materialConditions: ['Regulatory Approvals', 'No MAC', 'Debt Financing'],
    },
  },

  // Deal 3: Based on Adobe/Figma ($20B) - Terminated
  {
    id: 'deal-figma',
    name: 'DesignSync Platform Acquisition',
    codeName: 'Project Canvas',
    consideration: 20_000_000_000,
    perSharePrice: 0, // Private company
    closingDate: '2024-12-15',
    announcedDate: '2022-09-15',
    escrowPercentage: 10,
    escrowPeriodMonths: 18,
    status: 'terminated',
    dealType: 'acquisition',
    buyerName: 'Creative Cloud Holdings',
    targetCompany: 'DesignSync Platform',
    sector: 'Design Software / SaaS',
    totalRecipients: 847,
    documentsUploaded: 78,
    discrepanciesFound: 12,
    criticalBlockers: 0,
    readyToPayPercent: 0,
    advisors: [
      { role: 'buyer_counsel', firmName: 'Skadden Arps Slate Meagher & Flom', email: 'manda@skadden.com' },
      { role: 'seller_counsel', firmName: 'Fenwick & West', email: 'manda@fenwick.com' },
      { role: 'buyer_bank', firmName: 'Goldman Sachs', email: 'tmanda@gs.com' },
      { role: 'seller_bank', firmName: 'Qatalyst Partners', email: 'deals@qatalyst.com' },
    ],
    timeline: [
      { name: 'Definitive Agreement', date: '2022-09-15', status: 'completed' },
      { name: 'HSR Second Request', date: '2022-12-01', status: 'completed' },
      { name: 'EU Phase II', date: '2023-06-01', status: 'completed' },
      { name: 'UK CMA Phase 2', date: '2023-11-28', status: 'completed' },
      { name: 'Deal Terminated', date: '2023-12-18', status: 'completed', description: 'Terminated due to regulatory concerns' },
    ],
    keyTerms: {
      purchasePrice: 20_000_000_000,
      cashComponent: 10_000_000_000,
      stockComponent: 10_000_000_000,
      breakupFee: 1_000_000_000,
      reverseBreakupFee: 1_000_000_000,
      regulatoryApprovals: ['HSR Act', 'EU Merger Control', 'UK CMA'],
      materialConditions: ['Regulatory Approval', 'Key Employee Retention'],
    },
  },

  // Deal 4: Active Closing Deal
  {
    id: 'deal-horizon',
    name: 'TechCorp Solutions Acquisition',
    codeName: 'Project Horizon',
    consideration: 247_500_000,
    perSharePrice: 24.75,
    closingDate: '2025-01-15',
    announcedDate: '2024-10-28',
    escrowPercentage: 10,
    escrowPeriodMonths: 18,
    status: 'closing',
    dealType: 'acquisition',
    buyerName: 'Apex Capital Partners',
    targetCompany: 'TechCorp Solutions Inc.',
    sector: 'Enterprise Software',
    totalRecipients: 156,
    documentsUploaded: 12,
    discrepanciesFound: 8,
    criticalBlockers: 3,
    readyToPayPercent: 78,
    advisors: [
      { role: 'buyer_counsel', firmName: 'Kirkland & Ellis LLP', leadPartner: 'Michael Ziegler', email: 'mziegler@kirkland.com' },
      { role: 'seller_counsel', firmName: 'Morrison & Foerster', leadPartner: 'Sarah Chen', email: 'schen@mofo.com' },
      { role: 'buyer_bank', firmName: 'Lazard', email: 'manda@lazard.com' },
      { role: 'seller_bank', firmName: 'Jefferies', email: 'tech@jefferies.com' },
      { role: 'escrow_agent', firmName: 'Wilmington Trust', email: 'escrow@wilmingtontrust.com' },
      { role: 'paying_agent', firmName: 'Computershare', email: 'paying.agent@computershare.com' },
    ],
    timeline: [
      { name: 'LOI Signed', date: '2024-09-15', status: 'completed' },
      { name: 'Definitive Agreement', date: '2024-10-28', status: 'completed' },
      { name: 'HSR Filing', date: '2024-11-05', status: 'completed' },
      { name: 'HSR Clearance', date: '2024-12-05', status: 'completed' },
      { name: 'Shareholder Approval', date: '2025-01-08', status: 'in_progress' },
      { name: 'Closing', date: '2025-01-15', status: 'pending' },
    ],
    keyTerms: {
      purchasePrice: 247_500_000,
      cashComponent: 247_500_000,
      stockComponent: 0,
      earnoutPotential: 25_000_000,
      breakupFee: 12_375_000,
      regulatoryApprovals: ['HSR Act'],
      materialConditions: ['Shareholder Approval', 'No MAC', 'Key Employee Agreements'],
    },
  },

  // Deal 5: PE Take-Private
  {
    id: 'deal-athena',
    name: 'Athena Healthcare Take-Private',
    codeName: 'Project Apollo',
    consideration: 3_200_000_000,
    perSharePrice: 48.00,
    closingDate: '2025-02-28',
    announcedDate: '2024-11-15',
    escrowPercentage: 7.5,
    escrowPeriodMonths: 24,
    status: 'signing',
    dealType: 'take_private',
    buyerName: 'Blackstone Capital Partners',
    targetCompany: 'Athena Healthcare Systems',
    sector: 'Healthcare Technology',
    totalRecipients: 423,
    documentsUploaded: 34,
    discrepanciesFound: 15,
    criticalBlockers: 2,
    readyToPayPercent: 65,
    advisors: [
      { role: 'buyer_counsel', firmName: 'Simpson Thacher', email: 'pe@simpsonthacher.com' },
      { role: 'seller_counsel', firmName: 'Cleary Gottlieb', email: 'manda@cgsh.com' },
      { role: 'buyer_bank', firmName: 'Barclays', email: 'leveraged.finance@barclays.com' },
      { role: 'seller_bank', firmName: 'Centerview Partners', email: 'deals@centerview.com' },
      { role: 'escrow_agent', firmName: 'Bank of New York Mellon', email: 'escrow@bnymellon.com' },
    ],
    timeline: [
      { name: 'Initial Approach', date: '2024-08-01', status: 'completed' },
      { name: 'Exclusivity Agreement', date: '2024-10-01', status: 'completed' },
      { name: 'Definitive Agreement', date: '2024-11-15', status: 'completed' },
      { name: 'Debt Commitment Letters', date: '2024-12-01', status: 'in_progress' },
      { name: 'Proxy Filing', date: '2025-01-15', status: 'pending' },
      { name: 'Shareholder Vote', date: '2025-02-15', status: 'pending' },
      { name: 'Closing', date: '2025-02-28', status: 'pending' },
    ],
    keyTerms: {
      purchasePrice: 3_200_000_000,
      cashComponent: 3_200_000_000,
      stockComponent: 0,
      breakupFee: 128_000_000,
      reverseBreakupFee: 256_000_000,
      regulatoryApprovals: ['HSR Act', 'State Insurance Approvals'],
      materialConditions: ['Financing Condition', 'Shareholder Approval', 'Regulatory Approvals'],
    },
  },

  // Deal 6: Carveout
  {
    id: 'deal-meridian',
    name: 'Meridian Industrial Services Carveout',
    codeName: 'Project Forge',
    consideration: 875_000_000,
    perSharePrice: 0,
    closingDate: '2025-03-31',
    announcedDate: '2024-12-01',
    escrowPercentage: 12,
    escrowPeriodMonths: 24,
    status: 'diligence',
    dealType: 'carveout',
    buyerName: 'Industrial Growth Partners',
    targetCompany: 'Meridian Industrial Services (from ConglomCorp)',
    sector: 'Industrial Services',
    totalRecipients: 89,
    documentsUploaded: 8,
    discrepanciesFound: 23,
    criticalBlockers: 5,
    readyToPayPercent: 42,
    advisors: [
      { role: 'buyer_counsel', firmName: 'Ropes & Gray', email: 'pe@ropesgray.com' },
      { role: 'seller_counsel', firmName: 'Paul Weiss', email: 'manda@paulweiss.com' },
      { role: 'buyer_bank', firmName: 'William Blair', email: 'manda@williamblair.com' },
      { role: 'escrow_agent', firmName: 'US Bank', email: 'corporate.trust@usbank.com' },
    ],
    timeline: [
      { name: 'CIM Distributed', date: '2024-10-15', status: 'completed' },
      { name: 'Management Presentations', date: '2024-11-01', status: 'completed' },
      { name: 'LOI Signed', date: '2024-12-01', status: 'completed' },
      { name: 'Confirmatory Due Diligence', date: '2025-01-15', status: 'in_progress' },
      { name: 'Transition Services Agreement', date: '2025-02-15', status: 'pending' },
      { name: 'Closing', date: '2025-03-31', status: 'pending' },
    ],
    keyTerms: {
      purchasePrice: 875_000_000,
      cashComponent: 700_000_000,
      stockComponent: 0,
      earnoutPotential: 175_000_000,
      regulatoryApprovals: ['HSR Act'],
      materialConditions: ['TSA Completion', 'Employee Transfer', 'Third Party Consents'],
    },
  },
];

// ============================================
// DEMO RECIPIENTS - Realistic Shareholder Data
// ============================================

const FIRST_NAMES = [
  'James', 'Mary', 'Robert', 'Patricia', 'John', 'Jennifer', 'Michael', 'Linda', 'David', 'Elizabeth',
  'William', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Christopher', 'Karen',
  'Charles', 'Lisa', 'Daniel', 'Nancy', 'Matthew', 'Betty', 'Anthony', 'Margaret', 'Mark', 'Sandra',
  'Donald', 'Ashley', 'Steven', 'Kimberly', 'Paul', 'Emily', 'Andrew', 'Donna', 'Joshua', 'Michelle',
  'Kenneth', 'Dorothy', 'Kevin', 'Carol', 'Brian', 'Amanda', 'George', 'Melissa', 'Timothy', 'Deborah',
  'Ronald', 'Stephanie', 'Edward', 'Rebecca', 'Jason', 'Sharon', 'Jeffrey', 'Laura', 'Ryan', 'Cynthia',
  'Rajesh', 'Priya', 'Wei', 'Mei', 'Hiroshi', 'Yuki', 'Hans', 'Anna', 'Pierre', 'Marie',
  'Carlos', 'Sofia', 'Mohammed', 'Fatima', 'Sanjay', 'Anita', 'Chen', 'Liu', 'Kenji', 'Sakura'
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez',
  'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin',
  'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson',
  'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
  'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell', 'Carter', 'Roberts',
  'Patel', 'Kumar', 'Chen', 'Wang', 'Zhang', 'Li', 'Liu', 'Yang', 'Huang', 'Wu',
  'Mueller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker', 'Schulz', 'Hoffmann',
  'Tanaka', 'Suzuki', 'Watanabe', 'Yamamoto', 'Nakamura', 'Kim', 'Park', 'Choi', 'Jung', 'Kang'
];

const COMPANIES = [
  'Sequoia Capital', 'Andreessen Horowitz', 'Accel Partners', 'Benchmark', 'Greylock Partners',
  'Kleiner Perkins', 'NEA', 'Lightspeed Venture Partners', 'Index Ventures', 'General Catalyst',
  'Founders Fund', 'Tiger Global', 'Insight Partners', 'SoftBank Vision Fund', 'GGV Capital',
  'Battery Ventures', 'Bessemer Venture Partners', 'Canaan Partners', 'DFJ', 'FirstMark Capital'
];

function generateRecipientEmail(firstName: string, lastName: string, company?: string): string {
  const domains = ['gmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'protonmail.com'];
  const random = Math.random();
  if (company && random < 0.4) {
    return `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${company.toLowerCase().replace(/[^a-z]/g, '')}.com`;
  }
  return `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${domains[Math.floor(Math.random() * domains.length)]}`;
}

function generateBlockers(index: number, kycStatus: string, bankVerified: boolean): PaymentBlocker[] {
  const blockers: PaymentBlocker[] = [];
  
  if (kycStatus === 'incomplete') {
    blockers.push({
      type: 'kyc',
      reason: 'Missing W-9 tax form',
      severity: 'critical',
      createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
      resolutionSteps: ['Send W-9 request via DocuSign', 'Follow up in 48 hours', 'Escalate to counsel if not received'],
    });
  }
  
  if (kycStatus === 'blocked') {
    blockers.push({
      type: 'ofac',
      reason: 'Potential OFAC SDN list match - manual review required',
      severity: 'critical',
      createdAt: new Date(Date.now() - Math.random() * 3 * 24 * 60 * 60 * 1000).toISOString(),
      resolutionSteps: ['Review OFAC screening results', 'Gather additional identity documentation', 'Submit false positive clearance request'],
    });
  }
  
  if (!bankVerified && Math.random() < 0.5) {
    blockers.push({
      type: 'bank',
      reason: 'Bank account verification pending - Plaid connection failed',
      severity: 'high',
      createdAt: new Date(Date.now() - Math.random() * 5 * 24 * 60 * 60 * 1000).toISOString(),
      resolutionSteps: ['Retry Plaid connection', 'Request voided check as backup', 'Complete micro-deposit verification'],
    });
  }

  if (index % 23 === 0) {
    blockers.push({
      type: 'option_exercise',
      reason: 'Option exercise agreement not signed',
      severity: 'high',
      createdAt: new Date(Date.now() - Math.random() * 10 * 24 * 60 * 60 * 1000).toISOString(),
      resolutionSteps: ['Send option exercise agreement', 'Confirm exercise price payment', 'Update share registry'],
    });
  }

  if (index % 31 === 0) {
    blockers.push({
      type: 'legal_hold',
      reason: 'Subject to pending litigation - payment requires court approval',
      severity: 'critical',
      createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
      resolutionSteps: ['Contact litigation counsel', 'Obtain court order', 'File payment bond if required'],
    });
  }

  return blockers;
}

function generateConflicts(index: number): DataConflict[] {
  const conflicts: DataConflict[] = [];
  
  if (index % 7 === 0) {
    const shareVariance = Math.floor(Math.random() * 500) + 100;
    conflicts.push({
      field: 'shares',
      sourceA: 'Carta Cap Table',
      sourceAValue: 10000 + shareVariance,
      sourceB: 'Wire Instructions',
      sourceBValue: 10000,
      severity: shareVariance > 300 ? 'critical' : 'high',
      variance: shareVariance,
    });
  }
  
  if (index % 11 === 0) {
    conflicts.push({
      field: 'bank_account',
      sourceA: 'Previous Payment',
      sourceAValue: '****4521',
      sourceB: 'Wire Instructions',
      sourceBValue: '****8832',
      severity: 'critical',
    });
  }
  
  if (index % 13 === 0) {
    conflicts.push({
      field: 'tax_withholding_rate',
      sourceA: 'Tax Calculator',
      sourceAValue: '24%',
      sourceB: 'Wire Instructions',
      sourceBValue: '22%',
      severity: 'medium',
    });
  }

  if (index % 17 === 0) {
    conflicts.push({
      field: 'name',
      sourceA: 'Carta',
      sourceAValue: 'Robert J. Smith',
      sourceB: 'Wire Instructions',
      sourceBValue: 'Bob Smith',
      severity: 'low',
    });
  }

  return conflicts;
}

export function generateDemoRecipients(dealId: string, count: number, perSharePrice: number, escrowPercent: number): DemoRecipient[] {
  const recipients: DemoRecipient[] = [];
  
  // Founder/Executive tier (5-10% of recipients, 40% of shares)
  const founderCount = Math.ceil(count * 0.07);
  // Investor tier (15% of recipients, 35% of shares)
  const investorCount = Math.ceil(count * 0.15);
  // Employee tier (rest, 25% of shares)
  const employeeCount = count - founderCount - investorCount;
  
  let recipientIndex = 0;
  const totalShares = count * 5000; // Approximate
  
  // Generate founders
  for (let i = 0; i < founderCount; i++) {
    const firstName = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
    const lastName = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
    const shares = Math.floor((totalShares * 0.4 / founderCount) * (0.8 + Math.random() * 0.4));
    const grossAmount = shares * perSharePrice;
    const taxWithholding = grossAmount * (0.22 + Math.random() * 0.15);
    const escrowHoldback = grossAmount * (escrowPercent / 100);
    const kycStatuses: DemoRecipient['kycStatus'][] = ['verified', 'verified', 'verified', 'verified', 'pending'];
    const kycStatus = kycStatuses[Math.floor(Math.random() * kycStatuses.length)];
    const bankVerified = Math.random() > 0.1;
    
    recipients.push({
      id: `rec-${dealId}-${String(recipientIndex++).padStart(4, '0')}`,
      dealId,
      name: `${firstName} ${lastName}`,
      email: generateRecipientEmail(firstName, lastName),
      role: i < 2 ? 'founder' : 'executive',
      shares,
      shareClass: i < 2 ? 'Common - Founder' : 'Common',
      ownershipPercent: (shares / totalShares) * 100,
      grossAmount,
      netAmount: grossAmount - taxWithholding - escrowHoldback,
      taxWithholding,
      escrowHoldback,
      deductions: [
        { type: 'tax_federal', amount: taxWithholding * 0.7, description: 'Federal income tax' },
        { type: 'tax_state', amount: taxWithholding * 0.3, description: 'State income tax' },
        { type: 'escrow', amount: escrowHoldback, description: `${escrowPercent}% escrow holdback` },
      ],
      bankVerified,
      kycStatus,
      taxFormType: 'W-9',
      countryCode: 'US',
      conflicts: generateConflicts(recipientIndex),
      blockers: generateBlockers(recipientIndex, kycStatus, bankVerified),
      vestingAcceleration: Math.random() > 0.5 ? Math.floor(Math.random() * 12) + 6 : undefined,
    });
  }
  
  // Generate investors
  for (let i = 0; i < investorCount; i++) {
    const isEntity = Math.random() > 0.3;
    const firstName = isEntity ? COMPANIES[Math.floor(Math.random() * COMPANIES.length)] : FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
    const lastName = isEntity ? 'LP' : LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
    const fullName = isEntity ? `${firstName} ${lastName}` : `${firstName} ${lastName}`;
    const shares = Math.floor((totalShares * 0.35 / investorCount) * (0.5 + Math.random() * 1.0));
    const grossAmount = shares * perSharePrice;
    const taxWithholding = isEntity ? 0 : grossAmount * (0.20 + Math.random() * 0.15);
    const escrowHoldback = grossAmount * (escrowPercent / 100);
    const isInternational = Math.random() > 0.8;
    const kycStatus = Math.random() > 0.95 ? 'incomplete' : 'verified';
    const bankVerified = Math.random() > 0.05;
    
    recipients.push({
      id: `rec-${dealId}-${String(recipientIndex++).padStart(4, '0')}`,
      dealId,
      name: fullName,
      email: isEntity ? `admin@${firstName.toLowerCase().replace(/[^a-z]/g, '')}.com` : generateRecipientEmail(firstName, lastName),
      role: isEntity ? 'entity' : 'investor',
      company: isEntity ? firstName : undefined,
      shares,
      shareClass: shares > 50000 ? 'Preferred A' : 'Preferred B',
      ownershipPercent: (shares / totalShares) * 100,
      grossAmount,
      netAmount: grossAmount - taxWithholding - escrowHoldback,
      taxWithholding,
      escrowHoldback,
      deductions: taxWithholding > 0 ? [
        { type: 'tax_federal', amount: taxWithholding, description: 'Backup withholding' },
        { type: 'escrow', amount: escrowHoldback, description: `${escrowPercent}% escrow holdback` },
      ] : [
        { type: 'escrow', amount: escrowHoldback, description: `${escrowPercent}% escrow holdback` },
      ],
      bankVerified,
      kycStatus,
      taxFormType: isEntity ? 'W-9' : (isInternational ? 'W-8BEN' : 'W-9'),
      countryCode: isInternational ? ['DE', 'GB', 'JP', 'SG', 'CH'][Math.floor(Math.random() * 5)] : 'US',
      conflicts: generateConflicts(recipientIndex),
      blockers: generateBlockers(recipientIndex, kycStatus, bankVerified),
    });
  }
  
  // Generate employees
  for (let i = 0; i < employeeCount; i++) {
    const firstName = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
    const lastName = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
    const shares = Math.floor((totalShares * 0.25 / employeeCount) * (0.3 + Math.random() * 1.4));
    const grossAmount = shares * perSharePrice;
    const taxWithholding = grossAmount * (0.28 + Math.random() * 0.12); // Higher for employees (W-2)
    const escrowHoldback = grossAmount * (escrowPercent / 100);
    const hasOptions = Math.random() > 0.7;
    const kycStatuses: DemoRecipient['kycStatus'][] = ['verified', 'verified', 'verified', 'verified', 'verified', 'verified', 'pending', 'incomplete'];
    const kycStatus = kycStatuses[Math.floor(Math.random() * kycStatuses.length)];
    const bankVerified = Math.random() > 0.08;
    
    const deductions: RecipientDeduction[] = [
      { type: 'tax_federal', amount: taxWithholding * 0.6, description: 'Federal income tax' },
      { type: 'tax_state', amount: taxWithholding * 0.25, description: 'State income tax' },
      { type: 'escrow', amount: escrowHoldback, description: `${escrowPercent}% escrow holdback` },
    ];
    
    if (hasOptions) {
      const exerciseCost = shares * (perSharePrice * 0.1);
      deductions.push({ type: 'exercise_cost', amount: exerciseCost, description: 'Option exercise cost' });
    }
    
    if (Math.random() > 0.9) {
      const loanAmount = Math.min(grossAmount * 0.1, 50000);
      deductions.push({ type: 'loan_repayment', amount: loanAmount, description: 'Promissory note repayment' });
    }
    
    recipients.push({
      id: `rec-${dealId}-${String(recipientIndex++).padStart(4, '0')}`,
      dealId,
      name: `${firstName} ${lastName}`,
      email: generateRecipientEmail(firstName, lastName, 'techcorp'),
      role: Math.random() > 0.8 ? 'advisor' : 'employee',
      shares,
      shareClass: hasOptions ? 'Options (ISO)' : 'Common',
      ownershipPercent: (shares / totalShares) * 100,
      grossAmount,
      netAmount: grossAmount - taxWithholding - escrowHoldback - deductions.filter(d => d.type === 'exercise_cost' || d.type === 'loan_repayment').reduce((s, d) => s + d.amount, 0),
      taxWithholding,
      escrowHoldback,
      deductions,
      bankVerified,
      kycStatus,
      taxFormType: 'W-2',
      countryCode: Math.random() > 0.95 ? ['CA', 'GB', 'DE'][Math.floor(Math.random() * 3)] : 'US',
      conflicts: generateConflicts(recipientIndex),
      blockers: generateBlockers(recipientIndex, kycStatus, bankVerified),
      optionExerciseRequired: hasOptions,
    });
  }
  
  return recipients;
}

// Pre-generate recipients for each deal
export const DEMO_DEAL_RECIPIENTS: Record<string, DemoRecipient[]> = {
  'deal-splunk': generateDemoRecipients('deal-splunk', 250, 157.00, 5),
  'deal-vmware': generateDemoRecipients('deal-vmware', 350, 142.50, 3),
  'deal-figma': generateDemoRecipients('deal-figma', 150, 0, 10),
  'deal-horizon': generateDemoRecipients('deal-horizon', 156, 24.75, 10),
  'deal-athena': generateDemoRecipients('deal-athena', 200, 48.00, 7.5),
  'deal-meridian': generateDemoRecipients('deal-meridian', 89, 0, 12),
};

// ============================================
// SUMMARY STATISTICS
// ============================================

export function getDealStats(dealId: string) {
  const recipients = DEMO_DEAL_RECIPIENTS[dealId] || [];
  const deal = DEMO_DEALS.find(d => d.id === dealId);
  
  return {
    totalRecipients: recipients.length,
    blockedRecipients: recipients.filter(r => r.blockers.length > 0).length,
    recipientsWithConflicts: recipients.filter(r => r.conflicts.length > 0).length,
    readyToPay: recipients.filter(r => r.kycStatus === 'verified' && r.bankVerified && r.blockers.length === 0 && r.conflicts.length === 0).length,
    totalGrossAmount: recipients.reduce((sum, r) => sum + r.grossAmount, 0),
    totalNetAmount: recipients.reduce((sum, r) => sum + r.netAmount, 0),
    totalEscrow: recipients.reduce((sum, r) => sum + r.escrowHoldback, 0),
    totalTax: recipients.reduce((sum, r) => sum + r.taxWithholding, 0),
    criticalBlockers: recipients.reduce((sum, r) => sum + r.blockers.filter(b => b.severity === 'critical').length, 0),
    criticalConflicts: recipients.reduce((sum, r) => sum + r.conflicts.filter(c => c.severity === 'critical').length, 0),
    byRole: {
      founders: recipients.filter(r => r.role === 'founder').length,
      executives: recipients.filter(r => r.role === 'executive').length,
      employees: recipients.filter(r => r.role === 'employee').length,
      investors: recipients.filter(r => r.role === 'investor').length,
      entities: recipients.filter(r => r.role === 'entity').length,
      advisors: recipients.filter(r => r.role === 'advisor').length,
    },
    byKycStatus: {
      verified: recipients.filter(r => r.kycStatus === 'verified').length,
      pending: recipients.filter(r => r.kycStatus === 'pending').length,
      incomplete: recipients.filter(r => r.kycStatus === 'incomplete').length,
      blocked: recipients.filter(r => r.kycStatus === 'blocked').length,
    },
  };
}

export function getGlobalDemoStats() {
  const allDeals = DEMO_DEALS;
  let totalConsideration = 0;
  let totalRecipients = 0;
  let totalBlockers = 0;
  let completedDeals = 0;
  
  allDeals.forEach(deal => {
    totalConsideration += deal.consideration;
    totalRecipients += deal.totalRecipients;
    if (deal.status === 'completed') completedDeals++;
    const stats = getDealStats(deal.id);
    totalBlockers += stats.criticalBlockers;
  });
  
  return {
    totalDeals: allDeals.length,
    completedDeals,
    activeDeals: allDeals.filter(d => d.status !== 'completed' && d.status !== 'terminated').length,
    totalConsideration,
    totalRecipients,
    totalBlockers,
    avgDealSize: totalConsideration / allDeals.length,
  };
}

// Helper to get a specific deal by ID
export function getDemoDealById(id: string): DemoDeal | undefined {
  return DEMO_DEALS.find(d => d.id === id);
}

// Helper to get recipients for a deal
export function getDemoRecipientsByDealId(dealId: string): DemoRecipient[] {
  return DEMO_DEAL_RECIPIENTS[dealId] || [];
}
