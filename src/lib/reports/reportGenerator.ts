// /src/lib/reports/reportGenerator.ts
// Report generation service for PDF and Excel exports

import { generatePortfolioSummary } from '@/lib/analytics/creditAnalytics';
import { generateTreasurySummary } from '@/lib/analytics/treasuryAnalytics';
import { generateAlerts, getAlertSummary } from '@/lib/alerts/alertService';

export type ReportType = 
  | 'credit_portfolio'
  | 'credit_covenant'
  | 'treasury_fund'
  | 'treasury_lp'
  | 'capital_calls'
  | 'distributions'
  | 'alert_summary'
  | 'audit_trail';

export type ExportFormat = 'pdf' | 'excel' | 'csv';

export interface ReportConfig {
  type: ReportType;
  title: string;
  dateRange?: { start: Date; end: Date };
  filters?: Record<string, any>;
  includeCharts?: boolean;
}

export interface ReportData {
  title: string;
  subtitle: string;
  generatedAt: string;
  generatedBy: string;
  sections: ReportSection[];
  metadata: Record<string, any>;
}

export interface ReportSection {
  title: string;
  type: 'summary' | 'table' | 'chart' | 'text';
  data: any;
}

// Format helpers
const formatCurrency = (value: number | null | undefined): string => {
  if (value === null || value === undefined) return '$0';
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
};

const formatPercent = (value: number | null | undefined): string => {
  if (value === null || value === undefined) return '0%';
  return `${value.toFixed(2)}%`;
};

const formatMultiple = (value: number | null | undefined): string => {
  if (value === null || value === undefined) return '0.00x';
  return `${value.toFixed(2)}x`;
};

// Generate Credit Portfolio Report
export async function generateCreditPortfolioReport(): Promise<ReportData> {
  const data = await generatePortfolioSummary();

  return {
    title: 'Credit Portfolio Report',
    subtitle: 'Comprehensive portfolio analysis and metrics',
    generatedAt: new Date().toISOString(),
    generatedBy: 'PIVT Platform',
    sections: [
      {
        title: 'Portfolio Summary',
        type: 'summary',
        data: {
          'Total Commitments': formatCurrency(data.portfolio.totalCommitments),
          'Total Funded': formatCurrency(data.portfolio.totalFunded),
          'Available': formatCurrency(data.portfolio.totalAvailable),
          'Utilization Rate': formatPercent(data.portfolio.utilizationRate),
          'Facility Count': data.portfolio.facilityCount,
          'Average Spread': `${data.portfolio.averageSpread.toFixed(0)} bps`,
          'Weighted Avg Maturity': `${data.portfolio.weightedAverageMaturity.toFixed(1)} years`,
        },
      },
      {
        title: 'Covenant Metrics',
        type: 'summary',
        data: {
          'Pass Rate': formatPercent(data.covenants.passRate),
          'Failed Covenants': data.covenants.failedCount,
          'On Watchlist': data.covenants.watchlistCount,
          'Upcoming Tests (30 days)': data.covenants.upcomingTests,
        },
      },
      {
        title: 'Concentration by Facility Type',
        type: 'table',
        data: {
          headers: ['Facility Type', 'Funded Amount', '% of Portfolio'],
          rows: Object.entries(data.portfolio.concentrationByType).map(([type, amount]) => [
            type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
            formatCurrency(amount),
            formatPercent((amount / data.portfolio.totalFunded) * 100),
          ]),
        },
      },
      {
        title: 'Concentration by Industry',
        type: 'table',
        data: {
          headers: ['Industry', 'Funded Amount', '% of Portfolio'],
          rows: Object.entries(data.portfolio.concentrationByIndustry).map(([industry, amount]) => [
            industry,
            formatCurrency(amount),
            formatPercent((amount / data.portfolio.totalFunded) * 100),
          ]),
        },
      },
      {
        title: 'Facility Performance',
        type: 'table',
        data: {
          headers: ['Borrower', 'Commitment', 'Funded', 'Utilization', 'Spread', 'Covenant Status'],
          rows: data.facilities.map(f => [
            f.borrowerName,
            formatCurrency(f.commitment),
            formatCurrency(f.funded),
            formatPercent(f.utilization),
            `${f.spread} bps`,
            f.covenantStatus,
          ]),
        },
      },
      {
        title: 'Maturity Schedule',
        type: 'table',
        data: {
          headers: ['Period', 'Maturing Amount', 'Facility Count'],
          rows: data.maturities.map(m => [
            m.quarter,
            formatCurrency(m.amount),
            m.facilityCount.toString(),
          ]),
        },
      },
    ],
    metadata: {
      reportType: 'credit_portfolio',
      dataAsOf: data.generatedAt,
    },
  };
}

// Generate Treasury Fund Report
export async function generateTreasuryFundReport(): Promise<ReportData> {
  const data = await generateTreasurySummary();

  return {
    title: 'Treasury Fund Report',
    subtitle: 'Fund performance and LP metrics',
    generatedAt: new Date().toISOString(),
    generatedBy: 'PIVT Platform',
    sections: [
      {
        title: 'Fund Summary',
        type: 'summary',
        data: {
          'Total AUM': formatCurrency(data.funds.totalAUM),
          'Total Commitments': formatCurrency(data.funds.totalCommitments),
          'Total Contributed': formatCurrency(data.funds.totalContributed),
          'Total Distributed': formatCurrency(data.funds.totalDistributed),
          'DPI': formatMultiple(data.funds.dpi),
          'RVPI': formatMultiple(data.funds.rvpi),
          'TVPI': formatMultiple(data.funds.tvpi),
          'Active Funds': data.funds.activeFunds,
        },
      },
      {
        title: 'LP Summary',
        type: 'summary',
        data: {
          'Total LPs': data.lps.totalLPs,
          'Verified LPs': data.lps.verifiedLPs,
          'Pending Verification': data.lps.pendingVerification,
          'Total LP Commitments': formatCurrency(data.lps.totalCommitments),
          'Average Commitment': formatCurrency(data.lps.averageCommitment),
        },
      },
      {
        title: 'Cash Position',
        type: 'summary',
        data: {
          'Current Cash': formatCurrency(data.cashFlow.currentCash),
          'Pending Inflows': formatCurrency(data.cashFlow.pendingInflows),
          'Pending Outflows': formatCurrency(data.cashFlow.pendingOutflows),
          'Net Position': formatCurrency(data.cashFlow.netCashPosition),
          'Capital Calls Pending': data.cashFlow.capitalCallsPending,
          'Distributions Pending': data.cashFlow.distributionsPending,
        },
      },
      {
        title: 'Fund Performance',
        type: 'table',
        data: {
          headers: ['Fund', 'Vintage', 'Commitments', 'Called', 'Distributed', 'NAV', 'DPI', 'TVPI', 'Status'],
          rows: data.fundPerformance.map(f => [
            f.fundName,
            f.vintage.toString(),
            formatCurrency(f.totalCommitments),
            formatCurrency(f.calledCapital),
            formatCurrency(f.distributions),
            formatCurrency(f.nav),
            formatMultiple(f.dpi),
            formatMultiple(f.tvpi),
            f.status,
          ]),
        },
      },
      {
        title: 'Vintage Performance',
        type: 'table',
        data: {
          headers: ['Vintage', 'Fund Count', 'Commitments', 'Called %', 'DPI', 'TVPI'],
          rows: data.vintagePerformance.map(v => [
            v.vintage.toString(),
            v.fundCount.toString(),
            formatCurrency(v.totalCommitments),
            formatPercent(v.calledPercent),
            formatMultiple(v.dpi),
            formatMultiple(v.tvpi),
          ]),
        },
      },
      {
        title: 'LP Summary',
        type: 'table',
        data: {
          headers: ['LP Name', 'Type', 'Commitments', 'Contributed', 'Distributed', 'Funds', 'Status'],
          rows: data.lpSummary.map(lp => [
            lp.lpName,
            lp.lpType,
            formatCurrency(lp.totalCommitments),
            formatCurrency(lp.totalContributed),
            formatCurrency(lp.totalDistributed),
            lp.fundsCount.toString(),
            lp.verificationStatus,
          ]),
        },
      },
    ],
    metadata: {
      reportType: 'treasury_fund',
      dataAsOf: data.generatedAt,
    },
  };
}

// Generate Alert Summary Report
export async function generateAlertReport(): Promise<ReportData> {
  const [alerts, summary] = await Promise.all([
    generateAlerts(),
    getAlertSummary(),
  ]);

  return {
    title: 'Alert Summary Report',
    subtitle: 'Current alerts and action items',
    generatedAt: new Date().toISOString(),
    generatedBy: 'PIVT Platform',
    sections: [
      {
        title: 'Alert Summary',
        type: 'summary',
        data: {
          'Total Alerts': summary.total,
          'Critical': summary.critical,
          'High': summary.high,
          'Medium': summary.medium,
          'Low': summary.low,
          'Action Required': summary.actionRequired,
        },
      },
      {
        title: 'Critical Alerts',
        type: 'table',
        data: {
          headers: ['Title', 'Entity', 'Message', 'Due Date', 'Created'],
          rows: alerts
            .filter(a => a.severity === 'critical')
            .map(a => [
              a.title,
              a.entityName || '-',
              a.message,
              a.dueDate ? new Date(a.dueDate).toLocaleDateString() : '-',
              new Date(a.createdAt).toLocaleDateString(),
            ]),
        },
      },
      {
        title: 'All Alerts',
        type: 'table',
        data: {
          headers: ['Severity', 'Category', 'Title', 'Entity', 'Action Required'],
          rows: alerts.map(a => [
            a.severity.toUpperCase(),
            a.category.replace(/_/g, ' '),
            a.title,
            a.entityName || '-',
            a.actionRequired ? 'Yes' : 'No',
          ]),
        },
      },
    ],
    metadata: {
      reportType: 'alert_summary',
    },
  };
}

// Convert report data to CSV
export function reportToCSV(report: ReportData): string {
  const lines: string[] = [];

  // Header
  lines.push(`"${report.title}"`);
  lines.push(`"${report.subtitle}"`);
  lines.push(`"Generated: ${new Date(report.generatedAt).toLocaleString()}"`);
  lines.push('');

  // Sections
  for (const section of report.sections) {
    lines.push(`"${section.title}"`);

    if (section.type === 'summary') {
      for (const [key, value] of Object.entries(section.data)) {
        lines.push(`"${key}","${value}"`);
      }
    } else if (section.type === 'table') {
      const { headers, rows } = section.data;
      lines.push(headers.map((h: string) => `"${h}"`).join(','));
      for (const row of rows) {
        lines.push(row.map((cell: string) => `"${cell}"`).join(','));
      }
    }

    lines.push('');
  }

  return lines.join('\n');
}

// Convert report data to Excel-compatible format (TSV for simplicity)
export function reportToExcel(report: ReportData): Blob {
  const csv = reportToCSV(report);
  return new Blob([csv], { type: 'text/csv;charset=utf-8;' });
}

// Download report
export function downloadReport(report: ReportData, format: ExportFormat, filename: string): void {
  let content: string | Blob;
  let mimeType: string;
  let extension: string;

  switch (format) {
    case 'csv':
      content = reportToCSV(report);
      mimeType = 'text/csv;charset=utf-8;';
      extension = 'csv';
      break;
    case 'excel':
      content = reportToExcel(report);
      mimeType = 'application/vnd.ms-excel';
      extension = 'csv'; // Using CSV for Excel compatibility
      break;
    case 'pdf':
      // For PDF, we'll generate HTML and let the browser print
      content = reportToHTML(report);
      mimeType = 'text/html;charset=utf-8;';
      extension = 'html';
      break;
    default:
      throw new Error(`Unsupported format: ${format}`);
  }

  const blob = typeof content === 'string' ? new Blob([content], { type: mimeType }) : content;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.${extension}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Convert report to printable HTML
export function reportToHTML(report: ReportData): string {
  const styles = `
    <style>
      body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
      h1 { color: #1a1a1a; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; }
      h2 { color: #1a1a1a; margin-top: 30px; }
      h3 { color: #666; font-weight: normal; margin-top: -10px; }
      .meta { color: #666; font-size: 12px; margin-bottom: 30px; }
      .summary { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin: 20px 0; }
      .summary-item { background: #f5f5f5; padding: 10px; border-radius: 4px; }
      .summary-label { font-size: 12px; color: #666; }
      .summary-value { font-size: 18px; font-weight: bold; }
      table { width: 100%; border-collapse: collapse; margin: 20px 0; }
      th { background: #3b82f6; color: white; padding: 10px; text-align: left; }
      td { padding: 10px; border-bottom: 1px solid #ddd; }
      tr:nth-child(even) { background: #f9f9f9; }
      @media print { body { margin: 20px; } }
    </style>
  `;

  let html = `<!DOCTYPE html><html><head><title>${report.title}</title>${styles}</head><body>`;
  html += `<h1>${report.title}</h1>`;
  html += `<h3>${report.subtitle}</h3>`;
  html += `<div class="meta">Generated: ${new Date(report.generatedAt).toLocaleString()} | By: ${report.generatedBy}</div>`;

  for (const section of report.sections) {
    html += `<h2>${section.title}</h2>`;

    if (section.type === 'summary') {
      html += '<div class="summary">';
      for (const [key, value] of Object.entries(section.data)) {
        html += `<div class="summary-item"><div class="summary-label">${key}</div><div class="summary-value">${value}</div></div>`;
      }
      html += '</div>';
    } else if (section.type === 'table') {
      const { headers, rows } = section.data;
      html += '<table><thead><tr>';
      for (const header of headers) {
        html += `<th>${header}</th>`;
      }
      html += '</tr></thead><tbody>';
      for (const row of rows) {
        html += '<tr>';
        for (const cell of row) {
          html += `<td>${cell}</td>`;
        }
        html += '</tr>';
      }
      html += '</tbody></table>';
    }
  }

  html += '</body></html>';
  return html;
}

// Open print dialog for PDF
export function printReport(report: ReportData): void {
  const html = reportToHTML(report);
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
    };
  }
}
