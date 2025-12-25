import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAutonomousOps } from '@/hooks/useAutonomousOps';
import { useCountUp } from '@/hooks/useCountUp';
import { 
  PredictiveIssuesPanel, 
  AutoResolvePanel, 
  SpeedMetrics, 
  ConnectedSources 
} from '@/components/autonomous';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ArrowLeft,
  Activity,
  Users,
  DollarSign,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Zap,
  Bot,
  Shield,
  TrendingUp,
  Radio
} from 'lucide-react';

interface DealMetrics {
  totalConsideration: number;
  recipientCount: number;
  verifiedCount: number;
  discrepancyCount: number;
  pendingKYC: number;
  readyForDisbursement: boolean;
}

export default function CommandCenter() {
  const navigate = useNavigate();
  const { dealId } = useParams();
  const [deal, setDeal] = useState<any>(null);
  const [metrics, setMetrics] = useState<DealMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [autoPilot, setAutoPilot] = useState(false);

  const effectiveDealId = dealId || '550e8400-e29b-41d4-a716-446655440000';

  const {
    isResolving,
    resolutionResults,
    runAutonomousResolve,
    isPredicting,
    predictions,
    predictionSummary,
    runPredictiveAnalysis,
    executeAutoAction
  } = useAutonomousOps({ 
    dealId: effectiveDealId,
    autoRefresh: autoPilot,
    refreshInterval: 30000
  });

  useEffect(() => {
    loadDealData();
  }, [effectiveDealId]);

  const loadDealData = async () => {
    setIsLoading(true);
    try {
      // Fetch deal
      const { data: dealData } = await supabase
        .from('deals')
        .select('*')
        .eq('id', effectiveDealId)
        .single();

      if (dealData) setDeal(dealData);

      // Fetch recipients
      const { data: recipients } = await supabase
        .from('recipients')
        .select('*')
        .eq('deal_id', effectiveDealId);

      // Fetch discrepancies
      const { data: discrepancies } = await supabase
        .from('deal_discrepancies')
        .select('*')
        .eq('deal_id', effectiveDealId)
        .eq('status', 'pending');

      const verified = recipients?.filter(r => r.kyc_status === 'approved' && r.bank_validated).length || 0;
      const pendingKYC = recipients?.filter(r => r.kyc_status !== 'approved').length || 0;

      setMetrics({
        totalConsideration: dealData?.total_consideration || 0,
        recipientCount: recipients?.length || 0,
        verifiedCount: verified,
        discrepancyCount: discrepancies?.length || 0,
        pendingKYC,
        readyForDisbursement: verified === recipients?.length && (discrepancies?.length || 0) === 0
      });

      // Auto-run predictive analysis on load
      runPredictiveAnalysis();

    } catch (error) {
      console.error('Error loading deal data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const verificationProgress = metrics 
    ? (metrics.verifiedCount / Math.max(metrics.recipientCount, 1)) * 100 
    : 0;

  const { value: animatedTotal } = useCountUp({ end: metrics?.totalConsideration || 0, duration: 2000 });

  const formatCurrency = (amount: number) => {
    if (amount >= 1000000) {
      return `$${(amount / 1000000).toFixed(1)}M`;
    }
    return `$${amount.toLocaleString()}`;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/40 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-xl font-light tracking-tight text-foreground">{deal?.name || 'Autonomous System'}</h1>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Radio className="h-3 w-3 text-emerald-500 animate-pulse" />
                <span className="font-medium">Live</span>
                <span className="text-border">•</span>
                <span className="text-xs">Deal ID: {effectiveDealId.slice(0, 8)}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant={autoPilot ? 'default' : 'outline'}
              size="sm"
              onClick={() => setAutoPilot(!autoPilot)}
              className={autoPilot ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'border-border/60'}
            >
              <Bot className="h-4 w-4 mr-2" />
              Auto-Pilot {autoPilot ? 'ON' : 'OFF'}
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate(`/disbursement`)} className="border-border/60">
              <Zap className="h-4 w-4 mr-2" />
              Execute Disbursement
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 space-y-8">
        {/* Hero Metrics - Bento Grid */}
        <div className="grid grid-cols-5 gap-5">
          {/* Total Consideration */}
          <motion.div 
            className="col-span-2 glass-card-ive p-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center gap-2 text-muted-foreground mb-3">
              <DollarSign className="h-5 w-5" />
              <span className="label-caps">Total Consideration</span>
            </div>
            <div className="stat-massive text-foreground">
              {formatCurrency(animatedTotal)}
            </div>
            <p className="text-sm text-muted-foreground mt-2">Ready for settlement</p>
          </motion.div>

          {/* Recipients */}
          <motion.div 
            className="glass-card-ive p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div className="flex items-center gap-2 text-muted-foreground mb-3">
              <Users className="h-5 w-5" />
              <span className="label-caps">Recipients</span>
            </div>
            <div className="text-4xl font-extralight text-foreground">{metrics?.recipientCount || 0}</div>
            <p className="text-sm text-muted-foreground mt-2">{metrics?.verifiedCount || 0} verified</p>
          </motion.div>

          {/* Verification Progress */}
          <motion.div 
            className="glass-card-ive p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="flex items-center gap-2 text-muted-foreground mb-3">
              <Shield className="h-5 w-5" />
              <span className="label-caps">Verification</span>
            </div>
            <div className="text-4xl font-extralight text-emerald-600">{verificationProgress.toFixed(0)}%</div>
            <Progress value={verificationProgress} className="h-1 mt-3 bg-secondary" />
          </motion.div>

          {/* Issues */}
          <motion.div 
            className={`squircle p-6 border ${
              (metrics?.discrepancyCount || 0) > 0 
                ? 'bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-900/30' 
                : 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900/30'
            }`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="flex items-center gap-2 mb-3">
              {(metrics?.discrepancyCount || 0) > 0 ? (
                <AlertTriangle className="h-5 w-5 text-red-600" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              )}
              <span className="label-caps text-muted-foreground">Issues</span>
            </div>
            <div className={`text-4xl font-extralight ${
              (metrics?.discrepancyCount || 0) > 0 ? 'text-red-600' : 'text-emerald-600'
            }`}>
              {metrics?.discrepancyCount || 0}
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              {(metrics?.discrepancyCount || 0) > 0 ? 'Pending resolution' : 'All clear'}
            </p>
          </motion.div>
        </div>

        {/* Speed Metrics */}
        <SpeedMetrics />

        {/* Connected Sources */}
        <div>
          <h3 className="label-caps text-muted-foreground mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Connected Data Sources
          </h3>
          <ConnectedSources />
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="autonomous" className="space-y-6">
          <TabsList className="glass-card-ive p-1 h-auto">
            <TabsTrigger value="autonomous" className="gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-xl px-4 py-2">
              <Bot className="h-4 w-4" />
              Autonomous Ops
            </TabsTrigger>
            <TabsTrigger value="predictions" className="gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-xl px-4 py-2">
              <Zap className="h-4 w-4" />
              Predictive Analysis
              {predictionSummary && predictionSummary.critical > 0 && (
                <Badge variant="destructive" className="ml-1 h-5 px-1.5">
                  {predictionSummary.critical}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="autonomous" className="space-y-4">
            <AutoResolvePanel
              results={resolutionResults}
              isResolving={isResolving}
              onRunResolve={runAutonomousResolve}
              pendingCount={metrics?.discrepancyCount || 0}
            />
          </TabsContent>

          <TabsContent value="predictions">
            <PredictiveIssuesPanel
              predictions={predictions}
              summary={predictionSummary}
              isLoading={isPredicting}
              onRunAnalysis={runPredictiveAnalysis}
              onExecuteAction={executeAutoAction}
            />
          </TabsContent>
        </Tabs>

        {/* Status Bar */}
        <motion.div 
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 px-6 py-3 squircle backdrop-blur-xl shadow-lifted ${
            metrics?.readyForDisbursement 
              ? 'bg-emerald-50/90 border border-emerald-200 dark:bg-emerald-950/80 dark:border-emerald-800' 
              : 'bg-background/90 border border-border/60'
          }`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center gap-3">
            {metrics?.readyForDisbursement ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">Ready for Disbursement</span>
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white ml-2">
                  Execute Now
                </Button>
              </>
            ) : (
              <>
                <Clock className="h-5 w-5 text-amber-500 animate-pulse" />
                <span className="text-sm text-muted-foreground">
                  {metrics?.pendingKYC || 0} KYC pending • {metrics?.discrepancyCount || 0} issues to resolve
                </span>
              </>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );
}
