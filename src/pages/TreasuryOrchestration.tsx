import { useState } from 'react';
import { motion } from 'framer-motion';
import { useDemo } from '@/contexts/DemoContext';
import { useFunds, useCapitalCallCalculator } from '@/hooks/useCapitalCallCalculator';
import { WaterfallFlow } from '@/components/treasury/WaterfallFlow';
import { SettlementMap } from '@/components/treasury/SettlementMap';
import { SimulateCallButton } from '@/components/treasury/SimulateCallButton';
import { DemoTourButton, ScenarioQuickAccess } from '@/components/demo';
import { SlideToExecute } from '@/components/ui/slide-to-execute';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  DollarSign, 
  Calendar, 
  Users, 
  Send, 
  Download,
  Wallet,
  ArrowUpRight,
  Activity,
  LayoutGrid,
  List
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { OntologyMapView } from '@/components/ontology/OntologyMapView';
import { getOntologyData } from '@/data/mockOntologyData';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } }
};

export default function TreasuryOrchestration() {
  const { isDemoMode, demoCapitalCalls, demoScenarios, demoFund } = useDemo();
  const { funds } = useFunds();
  const { calculateProRata, broadcastCall, capitalCall, isCalculating, reset } = useCapitalCallCalculator();
  
  const [viewMode, setViewMode] = useState<'list' | 'graph'>('list');
  const [selectedFundId, setSelectedFundId] = useState<string>('');
  const [callAmount, setCallAmount] = useState('');
  const [purpose, setPurpose] = useState('Portfolio Investment');

  const { nodes: treasuryNodes, edges: treasuryEdges } = getOntologyData('treasury');

  const activeFunds = isDemoMode 
    ? [{ fundId: demoFund.id, fundName: demoFund.name, totalCommitment: demoFund.aum, calledCapital: demoFund.aum * 0.6, uncalledCapital: demoFund.aum * 0.4, lpCount: 8, vintage: demoFund.vintage }]
    : funds;

  const selectedFund = activeFunds.find(f => f.fundId === selectedFundId);
  const activeCall = isDemoMode ? demoCapitalCalls[0] : null;

  // Calculate summary metrics
  const totalAUM = isDemoMode ? demoFund.aum : funds.reduce((sum, f) => sum + f.totalCommitment, 0);
  const uncalledCapital = isDemoMode ? demoFund.aum * 0.4 : funds.reduce((sum, f) => sum + f.uncalledCapital, 0);
  const activeCalls = isDemoMode ? demoCapitalCalls.filter(c => c.fundedPercent < 1).length : 0;
  const lpResponseRate = isDemoMode && activeCall 
    ? (activeCall.lpStatuses.filter(s => s.status === 'funded').length / activeCall.lpStatuses.length) * 100 
    : 85;

  const handleSimulate = async () => {
    if (!selectedFundId || !callAmount) {
      toast.error('Please select a fund and enter an amount');
      return;
    }

    const amount = parseFloat(callAmount.replace(/,/g, ''));
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (selectedFund && amount > selectedFund.uncalledCapital) {
      toast.error(`Amount exceeds uncalled capital of $${(selectedFund.uncalledCapital / 1000000).toFixed(0)}M`);
      return;
    }

    await calculateProRata(selectedFundId, amount, purpose);
    toast.success('Pro-rata calculation complete');
  };

  const handleBroadcast = async () => {
    await broadcastCall();
    toast.success('Capital call broadcast initiated', {
      description: `Sending notices to ${capitalCall?.lpAllocations.length} LPs`,
    });
  };

  const handleReset = () => {
    reset();
    setCallAmount('');
    setPurpose('Portfolio Investment');
  };

  // Graph View Mode
  if (viewMode === 'graph') {
    return (
      <div className="h-[calc(100vh-120px)] flex flex-col bg-slate-950 -m-6 relative">
        <OntologyMapView
          initialNodes={treasuryNodes}
          initialEdges={treasuryEdges}
          mode="treasury"
          currentView="graph"
          onViewChange={(view) => setViewMode(view)}
        />
      </div>
    );
  }

  // List View Mode
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-6"
      >
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Treasury Command</h1>
          <p className="text-sm text-muted-foreground">Capital Call Orchestration & LP Management</p>
        </div>
        
        <div className="flex items-center gap-3">
          {/* View Toggle */}
          <div className="flex items-center bg-muted rounded-lg p-0.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('list')}
              className={cn(
                "h-8 px-3 rounded-md",
                viewMode === 'list' ? "bg-background shadow-sm" : "hover:bg-background/50"
              )}
            >
              <List className="h-4 w-4 mr-1.5" />
              List
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('graph')}
              className="h-8 px-3 rounded-md hover:bg-background/50"
            >
              <LayoutGrid className="h-4 w-4 mr-1.5" />
              Graph
            </Button>
          </div>
          
          <Select defaultValue="30d">
            <SelectTrigger className="w-[140px] h-9">
              <Calendar className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="ytd">Year to date</SelectItem>
            </SelectContent>
          </Select>
          
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          
          <DemoTourButton />
        </div>
      </motion.div>

      {/* Summary Metrics */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
      >
        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-blue-500/10">
                  <Wallet className="w-4 h-4 text-blue-500" />
                </div>
              </div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Total AUM</p>
              <p className="text-3xl font-semibold text-foreground font-mono tabular-nums">
                ${(totalAUM / 1_000_000_000).toFixed(2)}B
              </p>
              <p className="text-xs text-muted-foreground mt-1">Across all funds</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-emerald-500/10">
                  <DollarSign className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="flex items-center gap-1 text-xs font-medium text-emerald-500">
                  <ArrowUpRight className="w-3 h-3" />
                  Available
                </div>
              </div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Uncalled Capital</p>
              <p className="text-3xl font-semibold text-foreground font-mono tabular-nums">
                ${(uncalledCapital / 1_000_000).toFixed(0)}M
              </p>
              <p className="text-xs text-muted-foreground mt-1">{((uncalledCapital / totalAUM) * 100).toFixed(0)}% remaining</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-amber-500/10">
                  <Activity className="w-4 h-4 text-amber-500" />
                </div>
                {activeCalls > 0 && (
                  <Badge variant="secondary" className="text-xs">In Progress</Badge>
                )}
              </div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Active Calls</p>
              <p className="text-3xl font-semibold text-foreground font-mono tabular-nums">{activeCalls}</p>
              <p className="text-xs text-muted-foreground mt-1">Pending collection</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-purple-500/10">
                  <Users className="w-4 h-4 text-purple-500" />
                </div>
                <Badge className="bg-emerald-500/10 text-emerald-600 border-0 text-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />
                  Live
                </Badge>
              </div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">LP Response Rate</p>
              <p className="text-3xl font-semibold text-foreground font-mono tabular-nums">{lpResponseRate.toFixed(0)}%</p>
              <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${lpResponseRate}%` }}
                />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Column - Configuration */}
        <div className="lg:col-span-2 space-y-6">
          <motion.div variants={itemVariants} initial="hidden" animate="visible">
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-medium">Configure Capital Call</CardTitle>
                  {capitalCall && (
                    <button
                      onClick={handleReset}
                      className="text-sm text-muted-foreground hover:text-foreground"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="flex items-center gap-2 mb-2 text-sm">
                    <Users className="w-4 h-4" />
                    Select Fund
                  </Label>
                  <Select value={selectedFundId} onValueChange={setSelectedFundId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a fund" />
                    </SelectTrigger>
                    <SelectContent>
                      {activeFunds.map(fund => (
                        <SelectItem key={fund.fundId} value={fund.fundId}>
                          {fund.fundName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedFund && (
                  <div className="p-3 rounded-lg bg-muted/50 text-sm space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Uncalled Capital</span>
                      <span className="font-medium font-mono tabular-nums">${(selectedFund.uncalledCapital / 1_000_000).toFixed(0)}M</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">LP Count</span>
                      <span className="font-medium font-mono tabular-nums">{selectedFund.lpCount}</span>
                    </div>
                  </div>
                )}

                <div>
                  <Label className="flex items-center gap-2 mb-2 text-sm">
                    <DollarSign className="w-4 h-4" />
                    Call Amount
                  </Label>
                  <Input
                    type="text"
                    placeholder="50,000,000"
                    value={callAmount}
                    onChange={(e) => setCallAmount(e.target.value)}
                    className="font-mono"
                  />
                </div>

                <div>
                  <Label className="flex items-center gap-2 mb-2 text-sm">
                    <Calendar className="w-4 h-4" />
                    Purpose
                  </Label>
                  <Select value={purpose} onValueChange={setPurpose}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Portfolio Investment">Portfolio Investment</SelectItem>
                      <SelectItem value="Follow-on Investment">Follow-on Investment</SelectItem>
                      <SelectItem value="Management Fees">Management Fees</SelectItem>
                      <SelectItem value="Fund Expenses">Fund Expenses</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="pt-2">
                  <SimulateCallButton
                    onClick={handleSimulate}
                    isLoading={isCalculating}
                    disabled={!selectedFundId || !callAmount || !!capitalCall}
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Broadcast Action */}
          {capitalCall && capitalCall.status === 'simulated' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="bg-card border-border">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Send className="w-5 h-5 text-primary" />
                    <h3 className="font-semibold">Ready to Broadcast</h3>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    This will send secure capital call notices to {capitalCall.lpAllocations.length} LPs 
                    and initiate ledger updates.
                  </p>
                  <SlideToExecute
                    label="Broadcast Capital Call"
                    executedLabel="Broadcast Initiated"
                    onExecute={handleBroadcast}
                  />
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Demo Mode: Scenarios */}
          {isDemoMode && (
            <motion.div variants={itemVariants} initial="hidden" animate="visible">
              <Card className="bg-card border-border">
                <CardContent className="p-4">
                  <ScenarioQuickAccess scenarios={demoScenarios.filter(s => s.category === 'capital')} />
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>

        {/* Right Column - Visualization */}
        <div className="lg:col-span-3 space-y-6">
          {/* Demo Mode: Active Capital Call */}
          {isDemoMode && activeCall && (
            <motion.div variants={itemVariants} initial="hidden" animate="visible">
              <Card className="bg-card border-border">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-medium">Active Capital Call {activeCall.callNumber}</CardTitle>
                      <p className="text-sm text-muted-foreground">{activeCall.purpose} • Due {new Date(activeCall.dueDate).toLocaleDateString()}</p>
                    </div>
                    <Badge variant={activeCall.fundedPercent >= 1 ? 'default' : activeCall.fundedPercent >= 0.7 ? 'secondary' : 'destructive'}>
                      {(activeCall.fundedPercent * 100).toFixed(0)}% Funded
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div className="p-3 rounded-lg bg-muted/50">
                      <p className="text-2xl font-bold font-mono tabular-nums">${(activeCall.amount / 1_000_000).toFixed(1)}M</p>
                      <p className="text-xs text-muted-foreground">Total Call</p>
                    </div>
                    <div className="p-3 rounded-lg bg-emerald-500/10">
                      <p className="text-2xl font-bold font-mono tabular-nums text-emerald-600">
                        {activeCall.lpStatuses.filter(s => s.status === 'funded').length}
                      </p>
                      <p className="text-xs text-muted-foreground">LPs Funded</p>
                    </div>
                    <div className="p-3 rounded-lg bg-red-500/10">
                      <p className="text-2xl font-bold font-mono tabular-nums text-red-600">
                        {activeCall.lpStatuses.filter(s => s.status === 'overdue').length}
                      </p>
                      <p className="text-xs text-muted-foreground">Overdue</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">LP Funding Status</p>
                    {activeCall.lpStatuses.slice(0, 5).map(lp => (
                      <div key={lp.lpId} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                        <span className="text-sm font-medium">{lp.lpName}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-mono tabular-nums text-muted-foreground">
                            ${(lp.amount / 1_000_000).toFixed(1)}M
                          </span>
                          <Badge variant={lp.status === 'funded' ? 'default' : lp.status === 'overdue' ? 'destructive' : 'secondary'} className="capitalize">
                            {lp.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Waterfall Visualization */}
          {capitalCall && (
            <motion.div variants={itemVariants} initial="hidden" animate="visible">
              <WaterfallFlow 
                capitalCall={capitalCall}
                isSimulating={isCalculating}
              />
            </motion.div>
          )}

          {/* Settlement Map */}
          {capitalCall && capitalCall.status === 'broadcast' && (
            <motion.div variants={itemVariants} initial="hidden" animate="visible">
              <SettlementMap allocations={capitalCall.lpAllocations} />
            </motion.div>
          )}

          {/* Placeholder when no call configured */}
          {!capitalCall && !activeCall && (
            <motion.div variants={itemVariants} initial="hidden" animate="visible">
              <Card className="bg-card border-border border-dashed">
                <CardContent className="p-10 flex flex-col items-center justify-center text-center">
                  <div className="p-4 rounded-full bg-muted mb-4">
                    <DollarSign className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">Configure a Capital Call</h3>
                  <p className="text-sm text-muted-foreground max-w-md">
                    Select a fund and enter an amount to simulate pro-rata allocations 
                    and visualize the capital flow to LPs.
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
