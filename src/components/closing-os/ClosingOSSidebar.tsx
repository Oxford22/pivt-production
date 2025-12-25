import React from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { 
  Briefcase, 
  Users, 
  FileText, 
  Send, 
  Brain, 
  Settings,
  ChevronRight,
  Circle,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { mockDeals, getInsightsForDeal, getPaymentsForDeal } from '@/data/closingOSMockData';
import { ScrollArea } from '@/components/ui/scroll-area';

interface SidebarSection {
  id: string;
  label: string;
  icon: React.ElementType;
  path: string;
  badge?: number;
  badgeType?: 'warning' | 'error' | 'success';
}

export const ClosingOSSidebar: React.FC = () => {
  const { dealId } = useParams<{ dealId: string }>();
  
  const selectedDeal = dealId ? mockDeals.find(d => d.id === dealId) : null;
  const insights = selectedDeal ? getInsightsForDeal(selectedDeal.id) : [];
  const payments = selectedDeal ? getPaymentsForDeal(selectedDeal.id) : [];
  
  const blockedPayments = payments.filter(p => p.status === 'blocked' || p.status === 'pending_docs').length;
  const newInsights = insights.filter(i => i.status === 'new').length;

  const sections: SidebarSection[] = [
    { id: 'deals', label: 'Active Deals', icon: Briefcase, path: '/closing', badge: mockDeals.length },
    { id: 'parties', label: 'Parties', icon: Users, path: dealId ? `/closing/${dealId}/parties` : '/closing' },
    { id: 'documents', label: 'Documents', icon: FileText, path: dealId ? `/closing/${dealId}/documents` : '/closing' },
    { id: 'payments', label: 'Payments', icon: Send, path: dealId ? `/closing/${dealId}/payments` : '/closing', badge: blockedPayments, badgeType: blockedPayments > 0 ? 'warning' : undefined },
    { id: 'intelligence', label: 'Intelligence', icon: Brain, path: dealId ? `/closing/${dealId}/intelligence` : '/closing', badge: newInsights, badgeType: newInsights > 0 ? 'error' : undefined },
    { id: 'admin', label: 'Admin', icon: Settings, path: '/closing/admin' },
  ];

  const getStatusColor = (status: string, blockerCount: number) => {
    if (blockerCount > 0) return 'text-red-400';
    if (status === 'closing') return 'text-emerald-400';
    return 'text-amber-400';
  };

  const getStatusIcon = (status: string, blockerCount: number) => {
    if (blockerCount > 0) return <AlertTriangle className="h-3 w-3" />;
    if (status === 'closing') return <CheckCircle2 className="h-3 w-3" />;
    return <Circle className="h-3 w-3 fill-current" />;
  };

  return (
    <div className="w-64 bg-slate-950 border-r border-slate-800 flex flex-col h-full">
      {/* Logo */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
            <span className="text-white font-bold text-sm">P</span>
          </div>
          <div>
            <h1 className="text-white font-semibold text-sm">PIVT 2.0</h1>
            <p className="text-slate-500 text-xs">Closing OS</p>
          </div>
        </div>
      </div>

      {/* Navigation Sections */}
      <div className="p-2">
        {sections.map((section) => (
          <NavLink
            key={section.id}
            to={section.path}
            className={({ isActive }) => cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
              isActive || (section.id === 'deals' && !dealId)
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:text-white hover:bg-slate-900"
            )}
          >
            <section.icon className="h-4 w-4" />
            <span className="flex-1">{section.label}</span>
            {section.badge !== undefined && section.badge > 0 && (
              <span className={cn(
                "px-1.5 py-0.5 rounded text-xs font-mono",
                section.badgeType === 'error' && "bg-red-500/20 text-red-400",
                section.badgeType === 'warning' && "bg-amber-500/20 text-amber-400",
                section.badgeType === 'success' && "bg-emerald-500/20 text-emerald-400",
                !section.badgeType && "bg-slate-700 text-slate-300"
              )}>
                {section.badge}
              </span>
            )}
          </NavLink>
        ))}
      </div>

      {/* Deals List */}
      <div className="flex-1 border-t border-slate-800 mt-2">
        <div className="p-3 pb-1">
          <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wider">Deals</h3>
        </div>
        <ScrollArea className="h-[calc(100%-40px)]">
          <div className="px-2 pb-2 space-y-1">
            {mockDeals.map((deal) => (
              <NavLink
                key={deal.id}
                to={`/closing/${deal.id}`}
                className={({ isActive }) => cn(
                  "block p-2 rounded-lg transition-colors group",
                  isActive
                    ? "bg-slate-800"
                    : "hover:bg-slate-900"
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={cn("flex-shrink-0", getStatusColor(deal.status, deal.blockerCount))}>
                      {getStatusIcon(deal.status, deal.blockerCount)}
                    </span>
                    <span className="text-sm text-white truncate">{deal.codename}</span>
                  </div>
                  <ChevronRight className="h-3 w-3 text-slate-600 group-hover:text-slate-400 flex-shrink-0" />
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 font-mono">
                  <span>${(deal.totalConsideration / 1000000).toFixed(0)}M</span>
                  <span>•</span>
                  <span>{deal.recipientCount} recipients</span>
                  {deal.blockerCount > 0 && (
                    <>
                      <span>•</span>
                      <span className="text-red-400">{deal.blockerCount} blockers</span>
                    </>
                  )}
                </div>
              </NavLink>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};
