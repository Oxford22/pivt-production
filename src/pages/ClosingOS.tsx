import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, TrendingUp, AlertTriangle, Clock, ArrowRight } from 'lucide-react';
import { mockDeals, getInsightsForDeal, getPaymentsForDeal } from '@/data/closingOSMockData';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

const formatCurrency = (amount: number) => {
  if (amount >= 1000000000) {
    return `$${(amount / 1000000000).toFixed(1)}B`;
  }
  return `$${(amount / 1000000).toFixed(0)}M`;
};

export const ClosingOS: React.FC = () => {
  const navigate = useNavigate();

  // Calculate totals
  const totalConsideration = mockDeals.reduce((sum, d) => sum + d.totalConsideration, 0);
  const totalRecipients = mockDeals.reduce((sum, d) => sum + d.recipientCount, 0);
  const totalBlockers = mockDeals.reduce((sum, d) => sum + d.blockerCount, 0);
  const activeDeals = mockDeals.filter(d => d.status === 'active' || d.status === 'closing').length;

  return (
    <div className="h-full overflow-auto bg-slate-950 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white">Closing Command Center</h1>
        <p className="text-slate-400 mt-1">
          Monitor all active deals, track blockers, and manage disbursements.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
              <Briefcase className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <p className="text-2xl font-semibold text-white font-mono">{activeDeals}</p>
              <p className="text-xs text-slate-500">Active Deals</p>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-semibold text-white font-mono">{formatCurrency(totalConsideration)}</p>
              <p className="text-xs text-slate-500">Total Consideration</p>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
              <Clock className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-semibold text-white font-mono">{totalRecipients}</p>
              <p className="text-xs text-slate-500">Total Recipients</p>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-semibold text-white font-mono">{totalBlockers}</p>
              <p className="text-xs text-slate-500">Active Blockers</p>
            </div>
          </div>
        </div>
      </div>

      {/* Deals List */}
      <div className="space-y-4">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider">All Deals</h2>
        
        {mockDeals.map((deal) => {
          const insights = getInsightsForDeal(deal.id);
          const payments = getPaymentsForDeal(deal.id);
          const criticalInsights = insights.filter(i => i.severity === 'critical' && i.status === 'new');
          const readyPayments = payments.filter(p => p.status === 'ready');

          return (
            <div
              key={deal.id}
              className="bg-slate-900/50 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-colors cursor-pointer group"
              onClick={() => navigate(`/closing/${deal.id}`)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-medium text-white group-hover:text-cyan-400 transition-colors">
                      {deal.codename}
                    </h3>
                    <Badge 
                      variant="outline" 
                      className={cn(
                        "text-xs",
                        deal.status === 'closing' && "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
                        deal.status === 'active' && "bg-blue-500/10 text-blue-400 border-blue-500/30",
                        deal.status === 'complete' && "bg-slate-500/10 text-slate-400 border-slate-500/30"
                      )}
                    >
                      {deal.status}
                    </Badge>
                    {deal.blockerCount > 0 && (
                      <Badge variant="outline" className="text-xs bg-red-500/10 text-red-400 border-red-500/30">
                        {deal.blockerCount} blockers
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-slate-500 mt-1">
                    {deal.buyerName} acquiring {deal.sellerName}
                  </p>
                  
                  <div className="flex items-center gap-6 mt-4 text-sm">
                    <div>
                      <span className="text-slate-500">Consideration</span>
                      <span className="ml-2 font-mono text-white">{formatCurrency(deal.totalConsideration)}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Recipients</span>
                      <span className="ml-2 font-mono text-white">{deal.recipientCount}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Close Date</span>
                      <span className="ml-2 font-mono text-white">{deal.closingDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Ready to Pay</span>
                      <span className="ml-2 font-mono text-emerald-400">{readyPayments.length}/{payments.length}</span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-slate-500">Completion</span>
                      <span className="text-xs text-slate-400 font-mono">{deal.progress}%</span>
                    </div>
                    <Progress 
                      value={deal.progress} 
                      className="h-1.5 bg-slate-800"
                    />
                  </div>

                  {/* Critical alerts */}
                  {criticalInsights.length > 0 && (
                    <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                      <div className="flex items-center gap-2 text-red-400">
                        <AlertTriangle className="h-4 w-4" />
                        <span className="text-sm font-medium">
                          {criticalInsights.length} critical issue{criticalInsights.length > 1 ? 's' : ''} requiring attention
                        </span>
                      </div>
                      <p className="text-xs text-red-400/70 mt-1 ml-6">
                        {criticalInsights[0].title}
                      </p>
                    </div>
                  )}
                </div>

                <ArrowRight className="h-5 w-5 text-slate-600 group-hover:text-cyan-400 transition-colors ml-4" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
