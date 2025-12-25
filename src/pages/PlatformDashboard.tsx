/**
 * Platform Dashboard
 * 
 * Unified dashboard showing M&A, Credit, and Treasury modules
 * with cross-module metrics and navigation.
 */
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  DollarSign,
  FileText,
  Users,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  ArrowRight,
  BarChart3,
  PieChart,
  Briefcase,
  CreditCard,
  Wallet,
  Activity,
  Bell,
  ChevronRight,
} from 'lucide-react';

// Mock data for unified dashboard
const PLATFORM_METRICS = {
  mna: {
    active_deals: 8,
    total_value: 425000000,
    pending_disbursements: 3,
    discrepancies_caught: 47,
    time_saved_hours: 312,
  },
  credit: {
    active_facilities: 12,
    total_commitments: 185000000,
    total_outstanding: 142000000,
    covenant_breaches: 1,
    near_breaches: 2,
  },
  treasury: {
    active_funds: 4,
    total_aum: 2100000000,
    pending_capital_calls: 2,
    pending_distributions: 1,
    lps_managed: 156,
  },
};

const RECENT_ACTIVITY = [
  { id: 1, module: 'mna', type: 'discrepancy', title: 'Discrepancy Detected', description: 'Name mismatch in Apex Technologies deal', time: '5 min ago', severity: 'high' },
  { id: 2, module: 'treasury', type: 'capital_call', title: 'Capital Call Generated', description: 'Fund VII - $12.5M call created', time: '1 hour ago', severity: 'info' },
  { id: 3, module: 'credit', type: 'covenant', title: 'Covenant Test Passed', description: 'Healthcare Partners Q3 compliance', time: '2 hours ago', severity: 'success' },
  { id: 4, module: 'mna', type: 'document', title: 'Document Processed', description: 'Cap table extracted for TechFlow merger', time: '3 hours ago', severity: 'info' },
  { id: 5, module: 'credit', type: 'draw', title: 'Draw Request Approved', description: 'Apex Manufacturing - $2.5M', time: '4 hours ago', severity: 'info' },
  { id: 6, module: 'treasury', type: 'distribution', title: 'Distribution Completed', description: 'Fund V - $8.2M distributed to 45 LPs', time: '1 day ago', severity: 'success' },
];

const ALERTS = [
  { id: 1, module: 'credit', severity: 'critical', title: 'Covenant Breach', description: 'Precision Components - FCCR below minimum' },
  { id: 2, module: 'mna', severity: 'high', title: 'Unresolved Discrepancy', description: 'Bank account mismatch - TechFlow deal' },
  { id: 3, module: 'treasury', severity: 'medium', title: 'Capital Call Due', description: 'Fund VII Call #13 due in 5 days' },
];

export default function PlatformDashboard() {
  const [selectedModule, setSelectedModule] = useState<'all' | 'mna' | 'credit' | 'treasury'>('all');

  const formatCurrency = (amount: number) => {
    if (amount >= 1000000000) {
      return `$${(amount / 1000000000).toFixed(1)}B`;
    }
    if (amount >= 1000000) {
      return `$${(amount / 1000000).toFixed(0)}M`;
    }
    return `$${amount.toLocaleString()}`;
  };

  const getModuleIcon = (module: string) => {
    switch (module) {
      case 'mna': return <Briefcase className="w-4 h-4" />;
      case 'credit': return <CreditCard className="w-4 h-4" />;
      case 'treasury': return <Wallet className="w-4 h-4" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  const getModuleColor = (module: string) => {
    switch (module) {
      case 'mna': return 'bg-blue-100 text-blue-700';
      case 'credit': return 'bg-purple-100 text-purple-700';
      case 'treasury': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'high': return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      case 'success': return <CheckCircle className="w-4 h-4 text-green-500" />;
      default: return <Clock className="w-4 h-4 text-blue-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">PIVT Platform</h1>
          <p className="text-gray-500">Unified view across M&A, Credit, and Treasury</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>
          <select
            value={selectedModule}
            onChange={(e) => setSelectedModule(e.target.value as any)}
            className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Modules</option>
            <option value="mna">M&A Deals</option>
            <option value="credit">Private Credit</option>
            <option value="treasury">Treasury</option>
          </select>
        </div>
      </div>

      {/* Module Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* M&A Module */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 bg-blue-50 border-b border-blue-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <Briefcase className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-900">M&A Deals</h2>
                <p className="text-sm text-gray-500">Transaction management</p>
              </div>
            </div>
            <Link to="/demo/dashboard" className="text-blue-600 hover:text-blue-700">
              <ChevronRight className="w-5 h-5" />
            </Link>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-sm text-gray-500">Active Deals</p>
                <p className="text-2xl font-bold text-gray-900">{PLATFORM_METRICS.mna.active_deals}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Value</p>
                <p className="text-2xl font-bold text-gray-900">{formatCurrency(PLATFORM_METRICS.mna.total_value)}</p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Discrepancies Caught</span>
                <span className="font-medium text-green-600">{PLATFORM_METRICS.mna.discrepancies_caught}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Time Saved</span>
                <span className="font-medium">{PLATFORM_METRICS.mna.time_saved_hours} hours</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Pending Disbursements</span>
                <span className="font-medium text-amber-600">{PLATFORM_METRICS.mna.pending_disbursements}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Credit Module */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 bg-purple-50 border-b border-purple-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-900">Private Credit</h2>
                <p className="text-sm text-gray-500">Lending portfolio</p>
              </div>
            </div>
            <Link to="/credit/dashboard" className="text-purple-600 hover:text-purple-700">
              <ChevronRight className="w-5 h-5" />
            </Link>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-sm text-gray-500">Active Facilities</p>
                <p className="text-2xl font-bold text-gray-900">{PLATFORM_METRICS.credit.active_facilities}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Outstanding</p>
                <p className="text-2xl font-bold text-gray-900">{formatCurrency(PLATFORM_METRICS.credit.total_outstanding)}</p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Total Commitments</span>
                <span className="font-medium">{formatCurrency(PLATFORM_METRICS.credit.total_commitments)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Utilization</span>
                <span className="font-medium">{((PLATFORM_METRICS.credit.total_outstanding / PLATFORM_METRICS.credit.total_commitments) * 100).toFixed(0)}%</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Covenant Issues</span>
                <span className="font-medium text-red-600">{PLATFORM_METRICS.credit.covenant_breaches} breach, {PLATFORM_METRICS.credit.near_breaches} near</span>
              </div>
            </div>
          </div>
        </div>

        {/* Treasury Module */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 bg-green-50 border-b border-green-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center">
                <Wallet className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-900">Treasury</h2>
                <p className="text-sm text-gray-500">Fund operations</p>
              </div>
            </div>
            <Link to="/treasury/lp-portal" className="text-green-600 hover:text-green-700">
              <ChevronRight className="w-5 h-5" />
            </Link>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-sm text-gray-500">Active Funds</p>
                <p className="text-2xl font-bold text-gray-900">{PLATFORM_METRICS.treasury.active_funds}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total AUM</p>
                <p className="text-2xl font-bold text-gray-900">{formatCurrency(PLATFORM_METRICS.treasury.total_aum)}</p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">LPs Managed</span>
                <span className="font-medium">{PLATFORM_METRICS.treasury.lps_managed}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Pending Capital Calls</span>
                <span className="font-medium text-amber-600">{PLATFORM_METRICS.treasury.pending_capital_calls}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Pending Distributions</span>
                <span className="font-medium text-blue-600">{PLATFORM_METRICS.treasury.pending_distributions}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Recent Activity</h2>
            <button className="text-sm text-blue-600 hover:text-blue-700">View All</button>
          </div>
          <div className="divide-y divide-gray-100">
            {RECENT_ACTIVITY.filter(a => selectedModule === 'all' || a.module === selectedModule).map(activity => (
              <div key={activity.id} className="px-6 py-4 flex items-start gap-4 hover:bg-gray-50">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${getModuleColor(activity.module)}`}>
                  {getModuleIcon(activity.module)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900">{activity.title}</p>
                    {getSeverityIcon(activity.severity)}
                  </div>
                  <p className="text-sm text-gray-500 truncate">{activity.description}</p>
                </div>
                <span className="text-xs text-gray-400 whitespace-nowrap">{activity.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Alerts */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Active Alerts</h2>
            <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-700 rounded-full">
              {ALERTS.filter(a => a.severity === 'critical').length} Critical
            </span>
          </div>
          <div className="divide-y divide-gray-100">
            {ALERTS.map(alert => (
              <div 
                key={alert.id} 
                className={`px-6 py-4 border-l-4 ${
                  alert.severity === 'critical' ? 'border-red-500 bg-red-50' :
                  alert.severity === 'high' ? 'border-amber-500 bg-amber-50' :
                  'border-blue-500 bg-blue-50'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className={`px-2 py-0.5 text-xs font-medium rounded ${getModuleColor(alert.module)}`}>
                    {alert.module.toUpperCase()}
                  </span>
                  <span className={`text-xs font-medium ${
                    alert.severity === 'critical' ? 'text-red-600' :
                    alert.severity === 'high' ? 'text-amber-600' : 'text-blue-600'
                  }`}>
                    {alert.severity.toUpperCase()}
                  </span>
                </div>
                <p className="font-medium text-gray-900 text-sm">{alert.title}</p>
                <p className="text-xs text-gray-600 mt-1">{alert.description}</p>
              </div>
            ))}
          </div>
          <div className="px-6 py-3 bg-gray-50 border-t border-gray-100">
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1">
              View All Alerts <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8 bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <Link to="/demo/live" className="flex flex-col items-center gap-2 p-4 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors">
            <FileText className="w-6 h-6 text-blue-600" />
            <span className="text-sm font-medium text-gray-700">Upload Document</span>
          </Link>
          <Link to="/demo/realtime" className="flex flex-col items-center gap-2 p-4 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors">
            <Activity className="w-6 h-6 text-blue-600" />
            <span className="text-sm font-medium text-gray-700">Live Demo</span>
          </Link>
          <button className="flex flex-col items-center gap-2 p-4 rounded-lg border border-gray-200 hover:border-purple-300 hover:bg-purple-50 transition-colors">
            <BarChart3 className="w-6 h-6 text-purple-600" />
            <span className="text-sm font-medium text-gray-700">Run Covenant Test</span>
          </button>
          <button className="flex flex-col items-center gap-2 p-4 rounded-lg border border-gray-200 hover:border-green-300 hover:bg-green-50 transition-colors">
            <DollarSign className="w-6 h-6 text-green-600" />
            <span className="text-sm font-medium text-gray-700">Create Capital Call</span>
          </button>
          <button className="flex flex-col items-center gap-2 p-4 rounded-lg border border-gray-200 hover:border-green-300 hover:bg-green-50 transition-colors">
            <TrendingUp className="w-6 h-6 text-green-600" />
            <span className="text-sm font-medium text-gray-700">Calculate Distribution</span>
          </button>
          <button className="flex flex-col items-center gap-2 p-4 rounded-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-colors">
            <Users className="w-6 h-6 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Add LP</span>
          </button>
        </div>
      </div>
    </div>
  );
}
