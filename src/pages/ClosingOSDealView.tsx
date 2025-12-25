import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ReactFlowProvider } from '@xyflow/react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  Network, 
  CalendarDays, 
  Calculator, 
  Send,
  Database,
  AlertTriangle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  getDealById,
  getInsightsForDeal,
  getPaymentsForDeal,
  getMilestonesForDeal,
  getGraphNodesForDeal,
  getGraphEdgesForDeal,
} from '@/data/closingOSMockData';
import {
  DealGraphVisualization,
  IntelligenceFeed,
  WaterfallEngine,
  PaymentQueue,
  UnifiedTimeline,
  DataSourcesPanel,
} from '@/components/closing-os';

const formatCurrency = (amount: number) => {
  if (amount >= 1000000000) {
    return `$${(amount / 1000000000).toFixed(1)}B`;
  }
  return `$${(amount / 1000000).toFixed(0)}M`;
};

export const ClosingOSDealView: React.FC = () => {
  const { dealId } = useParams<{ dealId: string }>();
  const [activeTab, setActiveTab] = useState('graph');

  const deal = getDealById(dealId || '');
  const insights = getInsightsForDeal(dealId || '');
  const payments = getPaymentsForDeal(dealId || '');
  const milestones = getMilestonesForDeal(dealId || '');
  const graphNodes = getGraphNodesForDeal(dealId || '');
  const graphEdges = getGraphEdgesForDeal(dealId || '');

  if (!deal) {
    return (
      <div className="h-full flex items-center justify-center bg-slate-950">
        <p className="text-slate-400">Deal not found</p>
      </div>
    );
  }

  const criticalCount = insights.filter(i => i.severity === 'critical' && i.status === 'new').length;
  const newInsightCount = insights.filter(i => i.status === 'new').length;

  return (
    <div className="h-full flex flex-col bg-slate-950">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-800">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-semibold text-white">{deal.codename}</h1>
              <Badge 
                variant="outline" 
                className={cn(
                  "text-xs",
                  deal.status === 'closing' && "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
                  deal.status === 'active' && "bg-blue-500/10 text-blue-400 border-blue-500/30"
                )}
              >
                {deal.status}
              </Badge>
              {deal.blockerCount > 0 && (
                <Badge variant="outline" className="text-xs bg-red-500/10 text-red-400 border-red-500/30 gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  {deal.blockerCount} blockers
                </Badge>
              )}
            </div>
            <p className="text-sm text-slate-500 mt-1">
              {deal.buyerName} → {deal.sellerName} • {formatCurrency(deal.totalConsideration)} • {deal.recipientCount} recipients
            </p>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <div className="text-right">
              <p className="text-slate-500">Target Close</p>
              <p className="font-mono text-white">{deal.closingDate}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-500">Progress</p>
              <p className="font-mono text-cyan-400">{deal.progress}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Main Panel */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
            <div className="px-6 py-2 border-b border-slate-800">
              <TabsList className="bg-transparent h-auto p-0 gap-1">
                <TabsTrigger
                  value="graph"
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-sm",
                    "data-[state=active]:bg-slate-800 data-[state=active]:text-white",
                    "data-[state=inactive]:text-slate-400 data-[state=inactive]:hover:text-white"
                  )}
                >
                  <Network className="h-4 w-4 mr-1.5" />
                  Deal Graph
                </TabsTrigger>
                <TabsTrigger
                  value="timeline"
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-sm",
                    "data-[state=active]:bg-slate-800 data-[state=active]:text-white",
                    "data-[state=inactive]:text-slate-400 data-[state=inactive]:hover:text-white"
                  )}
                >
                  <CalendarDays className="h-4 w-4 mr-1.5" />
                  Timeline
                </TabsTrigger>
                <TabsTrigger
                  value="waterfall"
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-sm",
                    "data-[state=active]:bg-slate-800 data-[state=active]:text-white",
                    "data-[state=inactive]:text-slate-400 data-[state=inactive]:hover:text-white"
                  )}
                >
                  <Calculator className="h-4 w-4 mr-1.5" />
                  Waterfall
                </TabsTrigger>
                <TabsTrigger
                  value="payments"
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-sm",
                    "data-[state=active]:bg-slate-800 data-[state=active]:text-white",
                    "data-[state=inactive]:text-slate-400 data-[state=inactive]:hover:text-white"
                  )}
                >
                  <Send className="h-4 w-4 mr-1.5" />
                  Payments
                </TabsTrigger>
                <TabsTrigger
                  value="sources"
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-sm",
                    "data-[state=active]:bg-slate-800 data-[state=active]:text-white",
                    "data-[state=inactive]:text-slate-400 data-[state=inactive]:hover:text-white"
                  )}
                >
                  <Database className="h-4 w-4 mr-1.5" />
                  Data Sources
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="flex-1 overflow-hidden">
              <TabsContent value="graph" className="h-full m-0 p-0">
                <ReactFlowProvider>
                  <DealGraphVisualization
                    nodes={graphNodes}
                    edges={graphEdges}
                    onNodeClick={(nodeId) => console.log('Node clicked:', nodeId)}
                  />
                </ReactFlowProvider>
              </TabsContent>

              <TabsContent value="timeline" className="h-full m-0 p-4">
                <UnifiedTimeline
                  milestones={milestones}
                  onMilestoneClick={(id) => console.log('Milestone clicked:', id)}
                />
              </TabsContent>

              <TabsContent value="waterfall" className="h-full m-0 p-4">
                <WaterfallEngine
                  payments={payments}
                  totalConsideration={deal.totalConsideration}
                  onRecalculate={() => console.log('Recalculate')}
                  onExport={(format) => console.log('Export:', format)}
                />
              </TabsContent>

              <TabsContent value="payments" className="h-full m-0 p-4">
                <PaymentQueue
                  payments={payments}
                  onReleaseReady={() => console.log('Release ready')}
                  onRequestDocs={(ids) => console.log('Request docs:', ids)}
                  onExportWire={() => console.log('Export wire')}
                />
              </TabsContent>

              <TabsContent value="sources" className="h-full m-0 p-4">
                <DataSourcesPanel dealId={dealId} />
              </TabsContent>
            </div>
          </Tabs>
        </div>

        {/* Intelligence Feed - Right Sidebar */}
        <div className="w-80 flex-shrink-0 border-l border-slate-800">
          <IntelligenceFeed
            insights={insights}
            onAction={(insightId, action) => console.log('Action:', insightId, action)}
          />
        </div>
      </div>
    </div>
  );
};
