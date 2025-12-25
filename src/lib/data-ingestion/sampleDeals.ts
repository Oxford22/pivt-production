// Sample deal templates for trial/demo mode
// These are realistic M&A scenarios based on typical middle-market transactions

export interface SampleDeal {
  id: string;
  name: string;
  codeName: string;
  description: string;
  industry: string;
  dealType: 'acquisition' | 'merger' | 'carveout' | 'take_private';
  totalConsideration: number;
  perSharePrice: number;
  closingDate: string;
  escrowPercentage: number;
  escrowPeriodMonths: number;
  capTable: SampleCapTableEntry[];
  fundsFlow: SampleFundsFlowEntry[];
  timeline: SampleMilestone[];
  complexity: 'simple' | 'moderate' | 'complex';
}

export interface SampleCapTableEntry {
  name: string;
  type: 'founder' | 'investor' | 'employee' | 'advisor' | 'entity';
  shareClass: string;
  shares: number;
  ownershipPercent: number;
  email: string;
  vestedOptions?: number;
  unvestedOptions?: number;
}

export interface SampleFundsFlowEntry {
  recipientName: string;
  recipientType: string;
  grossAmount: number;
  escrowHoldback: number;
  taxWithholding: number;
  netAmount: number;
  bankName: string;
  kycStatus: 'verified' | 'pending' | 'incomplete';
}

export interface SampleMilestone {
  name: string;
  date: string;
  status: 'completed' | 'in_progress' | 'pending';
  description?: string;
}

// Sample Deal 1: Tech Startup Acquisition ($50M)
export const SAMPLE_TECH_STARTUP: SampleDeal = {
  id: 'sample-tech-startup',
  name: 'CloudSync Technologies Acquisition',
  codeName: 'Project Nimbus',
  description: 'Acquisition of a B2B SaaS company specializing in enterprise data synchronization',
  industry: 'Enterprise Software',
  dealType: 'acquisition',
  totalConsideration: 50_000_000,
  perSharePrice: 12.50,
  closingDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  escrowPercentage: 10,
  escrowPeriodMonths: 18,
  complexity: 'moderate',
  capTable: [
    { name: 'Sarah Chen', type: 'founder', shareClass: 'Common', shares: 1_200_000, ownershipPercent: 30, email: 'sarah.chen@cloudsync.io' },
    { name: 'Michael Rodriguez', type: 'founder', shareClass: 'Common', shares: 800_000, ownershipPercent: 20, email: 'michael.r@cloudsync.io' },
    { name: 'Sequoia Capital Fund XV', type: 'investor', shareClass: 'Series B', shares: 800_000, ownershipPercent: 20, email: 'deals@sequoiacap.com' },
    { name: 'Andreessen Horowitz', type: 'investor', shareClass: 'Series A', shares: 600_000, ownershipPercent: 15, email: 'legal@a16z.com' },
    { name: 'First Round Capital', type: 'investor', shareClass: 'Seed', shares: 200_000, ownershipPercent: 5, email: 'portfolio@firstround.com' },
    { name: 'Employee Option Pool', type: 'employee', shareClass: 'Common', shares: 300_000, ownershipPercent: 7.5, email: 'hr@cloudsync.io', vestedOptions: 200_000, unvestedOptions: 100_000 },
    { name: 'Advisory Board', type: 'advisor', shareClass: 'Common', shares: 100_000, ownershipPercent: 2.5, email: 'advisors@cloudsync.io' },
  ],
  fundsFlow: [
    { recipientName: 'Sarah Chen', recipientType: 'Founder', grossAmount: 15_000_000, escrowHoldback: 1_500_000, taxWithholding: 3_375_000, netAmount: 10_125_000, bankName: 'JPMorgan Chase', kycStatus: 'verified' },
    { recipientName: 'Michael Rodriguez', recipientType: 'Founder', grossAmount: 10_000_000, escrowHoldback: 1_000_000, taxWithholding: 2_250_000, netAmount: 6_750_000, bankName: 'Bank of America', kycStatus: 'verified' },
    { recipientName: 'Sequoia Capital Fund XV', recipientType: 'Institutional Investor', grossAmount: 10_000_000, escrowHoldback: 1_000_000, taxWithholding: 0, netAmount: 9_000_000, bankName: 'Silicon Valley Bank', kycStatus: 'verified' },
    { recipientName: 'Andreessen Horowitz', recipientType: 'Institutional Investor', grossAmount: 7_500_000, escrowHoldback: 750_000, taxWithholding: 0, netAmount: 6_750_000, bankName: 'First Republic', kycStatus: 'verified' },
    { recipientName: 'First Round Capital', recipientType: 'Institutional Investor', grossAmount: 2_500_000, escrowHoldback: 250_000, taxWithholding: 0, netAmount: 2_250_000, bankName: 'Citibank', kycStatus: 'pending' },
    { recipientName: 'Employee Option Pool', recipientType: 'Option Holders', grossAmount: 3_750_000, escrowHoldback: 375_000, taxWithholding: 843_750, netAmount: 2_531_250, bankName: 'Various', kycStatus: 'incomplete' },
    { recipientName: 'Advisory Board', recipientType: 'Advisors', grossAmount: 1_250_000, escrowHoldback: 125_000, taxWithholding: 281_250, netAmount: 843_750, bankName: 'Various', kycStatus: 'pending' },
  ],
  timeline: [
    { name: 'LOI Signed', date: '2024-10-15', status: 'completed', description: 'Non-binding letter of intent executed' },
    { name: 'Due Diligence Start', date: '2024-10-20', status: 'completed', description: 'Data room opened, advisors engaged' },
    { name: 'Definitive Agreement', date: '2024-11-30', status: 'completed', description: 'Stock Purchase Agreement executed' },
    { name: 'HSR Filing', date: '2024-12-05', status: 'completed', description: 'Hart-Scott-Rodino filing submitted' },
    { name: 'Shareholder Approval', date: '2024-12-20', status: 'in_progress', description: 'Written consent from majority shareholders' },
    { name: 'Closing', date: '2025-01-15', status: 'pending', description: 'Funds transfer and share exchange' },
  ],
};

// Sample Deal 2: Healthcare Services Roll-up ($125M)
export const SAMPLE_HEALTHCARE_ROLLUP: SampleDeal = {
  id: 'sample-healthcare-rollup',
  name: 'MedFirst Clinics Platform Acquisition',
  codeName: 'Project Wellness',
  description: 'PE-backed roll-up of regional urgent care clinics into national platform',
  industry: 'Healthcare Services',
  dealType: 'acquisition',
  totalConsideration: 125_000_000,
  perSharePrice: 0, // Asset purchase
  closingDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  escrowPercentage: 7.5,
  escrowPeriodMonths: 24,
  complexity: 'complex',
  capTable: [
    { name: 'Dr. James Patterson', type: 'founder', shareClass: 'Class A', shares: 2_500_000, ownershipPercent: 25, email: 'jpatterson@medfirst.com' },
    { name: 'Dr. Lisa Wong', type: 'founder', shareClass: 'Class A', shares: 2_000_000, ownershipPercent: 20, email: 'lwong@medfirst.com' },
    { name: 'Healthcare Partners LP', type: 'investor', shareClass: 'Series C', shares: 2_500_000, ownershipPercent: 25, email: 'investments@healthcarepartners.com' },
    { name: 'Bain Capital Life Sciences', type: 'investor', shareClass: 'Series B', shares: 1_500_000, ownershipPercent: 15, email: 'lifesciences@baincapital.com' },
    { name: 'Regional Health Ventures', type: 'investor', shareClass: 'Series A', shares: 1_000_000, ownershipPercent: 10, email: 'deals@rhventures.com' },
    { name: 'Physician Partners Pool', type: 'employee', shareClass: 'Class B', shares: 500_000, ownershipPercent: 5, email: 'partners@medfirst.com' },
  ],
  fundsFlow: [
    { recipientName: 'Dr. James Patterson', recipientType: 'Founder/Physician', grossAmount: 31_250_000, escrowHoldback: 2_343_750, taxWithholding: 7_226_563, netAmount: 21_679_687, bankName: 'Wells Fargo', kycStatus: 'verified' },
    { recipientName: 'Dr. Lisa Wong', recipientType: 'Founder/Physician', grossAmount: 25_000_000, escrowHoldback: 1_875_000, taxWithholding: 5_781_250, netAmount: 17_343_750, bankName: 'US Bank', kycStatus: 'verified' },
    { recipientName: 'Healthcare Partners LP', recipientType: 'PE Fund', grossAmount: 31_250_000, escrowHoldback: 2_343_750, taxWithholding: 0, netAmount: 28_906_250, bankName: 'Goldman Sachs', kycStatus: 'verified' },
    { recipientName: 'Bain Capital Life Sciences', recipientType: 'PE Fund', grossAmount: 18_750_000, escrowHoldback: 1_406_250, taxWithholding: 0, netAmount: 17_343_750, bankName: 'Morgan Stanley', kycStatus: 'verified' },
    { recipientName: 'Regional Health Ventures', recipientType: 'VC Fund', grossAmount: 12_500_000, escrowHoldback: 937_500, taxWithholding: 0, netAmount: 11_562_500, bankName: 'First Republic', kycStatus: 'pending' },
    { recipientName: 'Physician Partners Pool', recipientType: 'Employee Pool', grossAmount: 6_250_000, escrowHoldback: 468_750, taxWithholding: 1_445_313, netAmount: 4_335_937, bankName: 'Various', kycStatus: 'incomplete' },
  ],
  timeline: [
    { name: 'Exclusivity Agreement', date: '2024-09-01', status: 'completed' },
    { name: 'Quality of Earnings', date: '2024-09-30', status: 'completed' },
    { name: 'Regulatory Review', date: '2024-10-15', status: 'completed' },
    { name: 'Definitive Agreement', date: '2024-11-15', status: 'completed' },
    { name: 'State License Transfers', date: '2024-12-15', status: 'in_progress' },
    { name: 'Medicare Re-enrollment', date: '2025-01-10', status: 'pending' },
    { name: 'Closing', date: '2025-02-01', status: 'pending' },
  ],
};

// Sample Deal 3: Manufacturing Company Sale ($35M)
export const SAMPLE_MANUFACTURING: SampleDeal = {
  id: 'sample-manufacturing',
  name: 'Precision Components Inc. Sale',
  codeName: 'Project Forge',
  description: 'Sale of family-owned precision manufacturing business to strategic acquirer',
  industry: 'Industrial Manufacturing',
  dealType: 'acquisition',
  totalConsideration: 35_000_000,
  perSharePrice: 350.00,
  closingDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  escrowPercentage: 15,
  escrowPeriodMonths: 12,
  complexity: 'simple',
  capTable: [
    { name: 'Robert Johnson', type: 'founder', shareClass: 'Common', shares: 50_000, ownershipPercent: 50, email: 'rjohnson@precisioncomp.com' },
    { name: 'Johnson Family Trust', type: 'entity', shareClass: 'Common', shares: 30_000, ownershipPercent: 30, email: 'trust@johnsonfamily.com' },
    { name: 'David Miller (COO)', type: 'employee', shareClass: 'Common', shares: 10_000, ownershipPercent: 10, email: 'dmiller@precisioncomp.com' },
    { name: 'Key Employee Pool', type: 'employee', shareClass: 'Common', shares: 10_000, ownershipPercent: 10, email: 'hr@precisioncomp.com' },
  ],
  fundsFlow: [
    { recipientName: 'Robert Johnson', recipientType: 'Founder/CEO', grossAmount: 17_500_000, escrowHoldback: 2_625_000, taxWithholding: 3_718_750, netAmount: 11_156_250, bankName: 'PNC Bank', kycStatus: 'verified' },
    { recipientName: 'Johnson Family Trust', recipientType: 'Family Trust', grossAmount: 10_500_000, escrowHoldback: 1_575_000, taxWithholding: 0, netAmount: 8_925_000, bankName: 'Northern Trust', kycStatus: 'verified' },
    { recipientName: 'David Miller', recipientType: 'Executive', grossAmount: 3_500_000, escrowHoldback: 525_000, taxWithholding: 743_750, netAmount: 2_231_250, bankName: 'Chase', kycStatus: 'verified' },
    { recipientName: 'Key Employee Pool', recipientType: 'Employees', grossAmount: 3_500_000, escrowHoldback: 525_000, taxWithholding: 743_750, netAmount: 2_231_250, bankName: 'Various', kycStatus: 'pending' },
  ],
  timeline: [
    { name: 'Buyer Identified', date: '2024-11-01', status: 'completed' },
    { name: 'LOI Executed', date: '2024-11-15', status: 'completed' },
    { name: 'Due Diligence', date: '2024-12-01', status: 'completed' },
    { name: 'Purchase Agreement', date: '2024-12-15', status: 'completed' },
    { name: 'Closing', date: '2025-01-10', status: 'in_progress' },
  ],
};

// Sample Deal 4: Fintech Merger ($200M)
export const SAMPLE_FINTECH_MERGER: SampleDeal = {
  id: 'sample-fintech-merger',
  name: 'PayFlow & TransactPro Merger',
  codeName: 'Project Velocity',
  description: 'Merger of two complementary payment processing platforms',
  industry: 'Financial Technology',
  dealType: 'merger',
  totalConsideration: 200_000_000,
  perSharePrice: 25.00,
  closingDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  escrowPercentage: 5,
  escrowPeriodMonths: 12,
  complexity: 'complex',
  capTable: [
    { name: 'PayFlow Holdings LLC', type: 'entity', shareClass: 'Common', shares: 3_200_000, ownershipPercent: 40, email: 'legal@payflow.io' },
    { name: 'Tiger Global Management', type: 'investor', shareClass: 'Series D', shares: 1_600_000, ownershipPercent: 20, email: 'investments@tigerglobal.com' },
    { name: 'Ribbit Capital', type: 'investor', shareClass: 'Series C', shares: 1_200_000, ownershipPercent: 15, email: 'deals@ribbitcap.com' },
    { name: 'Index Ventures', type: 'investor', shareClass: 'Series B', shares: 800_000, ownershipPercent: 10, email: 'portfolio@indexventures.com' },
    { name: 'Founders Pool', type: 'founder', shareClass: 'Common', shares: 800_000, ownershipPercent: 10, email: 'founders@payflow.io' },
    { name: 'Employee ESOP', type: 'employee', shareClass: 'Common', shares: 400_000, ownershipPercent: 5, email: 'people@payflow.io', vestedOptions: 300_000, unvestedOptions: 100_000 },
  ],
  fundsFlow: [
    { recipientName: 'PayFlow Holdings LLC', recipientType: 'Holding Company', grossAmount: 80_000_000, escrowHoldback: 4_000_000, taxWithholding: 0, netAmount: 76_000_000, bankName: 'JPMorgan', kycStatus: 'verified' },
    { recipientName: 'Tiger Global Management', recipientType: 'Hedge Fund', grossAmount: 40_000_000, escrowHoldback: 2_000_000, taxWithholding: 0, netAmount: 38_000_000, bankName: 'Goldman Sachs', kycStatus: 'verified' },
    { recipientName: 'Ribbit Capital', recipientType: 'VC Fund', grossAmount: 30_000_000, escrowHoldback: 1_500_000, taxWithholding: 0, netAmount: 28_500_000, bankName: 'Morgan Stanley', kycStatus: 'verified' },
    { recipientName: 'Index Ventures', recipientType: 'VC Fund', grossAmount: 20_000_000, escrowHoldback: 1_000_000, taxWithholding: 0, netAmount: 19_000_000, bankName: 'Credit Suisse', kycStatus: 'verified' },
    { recipientName: 'Founders Pool', recipientType: 'Founders', grossAmount: 20_000_000, escrowHoldback: 1_000_000, taxWithholding: 4_750_000, netAmount: 14_250_000, bankName: 'Various', kycStatus: 'pending' },
    { recipientName: 'Employee ESOP', recipientType: 'Employees', grossAmount: 10_000_000, escrowHoldback: 500_000, taxWithholding: 2_375_000, netAmount: 7_125_000, bankName: 'Various', kycStatus: 'incomplete' },
  ],
  timeline: [
    { name: 'Strategic Discussion', date: '2024-08-01', status: 'completed' },
    { name: 'Term Sheet', date: '2024-09-15', status: 'completed' },
    { name: 'Due Diligence', date: '2024-10-01', status: 'completed' },
    { name: 'Merger Agreement', date: '2024-11-30', status: 'completed' },
    { name: 'HSR Clearance', date: '2024-12-20', status: 'in_progress' },
    { name: 'Shareholder Vote', date: '2025-01-15', status: 'pending' },
    { name: 'Regulatory Approval', date: '2025-02-01', status: 'pending' },
    { name: 'Closing', date: '2025-02-15', status: 'pending' },
  ],
};

export const SAMPLE_DEALS: SampleDeal[] = [
  SAMPLE_TECH_STARTUP,
  SAMPLE_HEALTHCARE_ROLLUP,
  SAMPLE_MANUFACTURING,
  SAMPLE_FINTECH_MERGER,
];

export function getSampleDealById(id: string): SampleDeal | undefined {
  return SAMPLE_DEALS.find(deal => deal.id === id);
}

export function generateCSVFromSampleDeal(deal: SampleDeal): { capTableCSV: string; fundsFlowCSV: string } {
  // Generate Cap Table CSV
  const capTableHeaders = ['Name', 'Type', 'Share Class', 'Shares', 'Ownership %', 'Email', 'Vested Options', 'Unvested Options'];
  const capTableRows = deal.capTable.map(entry => [
    entry.name,
    entry.type,
    entry.shareClass,
    entry.shares.toString(),
    entry.ownershipPercent.toFixed(2),
    entry.email,
    (entry.vestedOptions || 0).toString(),
    (entry.unvestedOptions || 0).toString(),
  ]);
  const capTableCSV = [capTableHeaders, ...capTableRows].map(row => row.join(',')).join('\n');

  // Generate Funds Flow CSV
  const fundsFlowHeaders = ['Recipient', 'Type', 'Gross Amount', 'Escrow Holdback', 'Tax Withholding', 'Net Amount', 'Bank', 'KYC Status'];
  const fundsFlowRows = deal.fundsFlow.map(entry => [
    entry.recipientName,
    entry.recipientType,
    entry.grossAmount.toString(),
    entry.escrowHoldback.toString(),
    entry.taxWithholding.toString(),
    entry.netAmount.toString(),
    entry.bankName,
    entry.kycStatus,
  ]);
  const fundsFlowCSV = [fundsFlowHeaders, ...fundsFlowRows].map(row => row.join(',')).join('\n');

  return { capTableCSV, fundsFlowCSV };
}
