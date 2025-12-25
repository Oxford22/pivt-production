/**
 * Demo Landing Page
 * 
 * Landing page for demos:
 * - "Start Demo" button that seeds data and redirects to deal
 * - "Reset Demo" button for between meetings
 * - No login required for demo (uses anonymous auth)
 * - Auto-redirect to /demo/live/{deal_id} after seeding
 */

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Play, 
  RefreshCw, 
  CheckCircle, 
  AlertCircle, 
  Loader2,
  FileText,
  Users,
  Shield,
  Zap,
  ArrowRight,
  Clock,
  DollarSign,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useDemoMode } from '@/lib/demo/demoMode';

const Demo: React.FC = () => {
  const navigate = useNavigate();
  const { 
    isDemo, 
    dealId, 
    isLoading, 
    isResetting, 
    error, 
    startDemo, 
    resetDemo, 
    clearError,
    lastResetAt,
  } = useDemoMode();

  const [showSuccess, setShowSuccess] = useState(false);

  // Auto-redirect if already in demo mode with a deal
  useEffect(() => {
    if (isDemo && dealId && !isLoading && !isResetting) {
      // Small delay to show success state
      const timer = setTimeout(() => {
        navigate(`/demo/realtime`);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isDemo, dealId, isLoading, isResetting, navigate]);

  const handleStartDemo = async () => {
    clearError();
    const newDealId = await startDemo();
    if (newDealId) {
      setShowSuccess(true);
    }
  };

  const handleResetDemo = async () => {
    clearError();
    const newDealId = await resetDemo();
    if (newDealId) {
      setShowSuccess(true);
    }
  };

  const handleContinueDemo = () => {
    if (dealId) {
      navigate(`/demo/realtime`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/50 backdrop-blur-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="text-2xl font-bold text-white tracking-wider">PIVT</div>
              <Badge variant="outline" className="border-amber-500/50 text-amber-400">
                Demo
              </Badge>
            </div>
            {isDemo && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetDemo}
                disabled={isResetting}
                className="border-slate-600 text-slate-300 hover:bg-slate-800"
              >
                {isResetting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Resetting...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Reset Demo
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Experience PIVT
          </h1>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto">
            See how PIVT catches errors, prevents fraud, and accelerates M&A deal closings 
            in a live interactive demo.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="mb-8 max-w-2xl mx-auto">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Success Alert */}
        {showSuccess && dealId && (
          <Alert className="mb-8 max-w-2xl mx-auto border-green-500/50 bg-green-500/10">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <AlertTitle className="text-green-400">Demo Ready!</AlertTitle>
            <AlertDescription className="text-green-300">
              Your demo environment is ready. Redirecting to the deal...
            </AlertDescription>
          </Alert>
        )}

        {/* Main Action Card */}
        <Card className="max-w-2xl mx-auto bg-slate-800/50 border-slate-700 mb-12">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl text-white">
              {isDemo ? 'Demo in Progress' : 'Start Your Demo'}
            </CardTitle>
            <CardDescription className="text-slate-400">
              {isDemo 
                ? 'You have an active demo session. Continue or reset to start fresh.'
                : 'Click below to create a realistic M&A deal environment with sample data.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Demo Deal Info */}
            {isDemo && dealId && (
              <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-slate-400 text-sm">Current Demo Deal</span>
                  <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                    Active
                  </Badge>
                </div>
                <div className="text-white font-semibold text-lg mb-1">
                  Apex Technologies Acquisition
                </div>
                <div className="flex items-center gap-4 text-sm text-slate-400">
                  <span className="flex items-center gap-1">
                    <DollarSign className="w-4 h-4" />
                    $75M
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    23 Recipients
                  </span>
                  <span className="flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    4 Discrepancies
                  </span>
                </div>
                {lastResetAt && (
                  <div className="mt-2 text-xs text-slate-500">
                    Last reset: {new Date(lastResetAt).toLocaleString()}
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              {isDemo ? (
                <>
                  <Button
                    size="lg"
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={handleContinueDemo}
                    disabled={isLoading || isResetting}
                  >
                    <Play className="w-5 h-5 mr-2" />
                    Continue Demo
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-800"
                    onClick={handleResetDemo}
                    disabled={isResetting}
                  >
                    {isResetting ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Resetting...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-5 h-5 mr-2" />
                        Reset Demo
                      </>
                    )}
                  </Button>
                </>
              ) : (
                <Button
                  size="lg"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-6 text-lg"
                  onClick={handleStartDemo}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-6 h-6 mr-3 animate-spin" />
                      Creating Demo Environment...
                    </>
                  ) : (
                    <>
                      <Play className="w-6 h-6 mr-3" />
                      Start Demo
                      <ArrowRight className="w-6 h-6 ml-3" />
                    </>
                  )}
                </Button>
              )}
            </div>

            {/* No Login Required */}
            <p className="text-center text-sm text-slate-500">
              No login required. Demo data is isolated and resets automatically.
            </p>
          </CardContent>
        </Card>

        {/* What You'll See Section */}
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-white text-center mb-8">
            What You'll Experience
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <FeatureCard
              icon={<FileText className="w-6 h-6" />}
              title="Document Intelligence"
              description="Upload documents and watch AI extract shareholders, amounts, and bank details in seconds."
            />
            <FeatureCard
              icon={<AlertTriangle className="w-6 h-6" />}
              title="Discrepancy Detection"
              description="See how PIVT catches name mismatches, amount errors, and missing recipients automatically."
            />
            <FeatureCard
              icon={<Shield className="w-6 h-6" />}
              title="Verification Dashboard"
              description="Track KYC, bank verification, and sanctions screening for every recipient."
            />
            <FeatureCard
              icon={<Zap className="w-6 h-6" />}
              title="Wire Generation"
              description="Generate professional wire instructions with masked account numbers and audit trails."
            />
          </div>
        </div>

        {/* Stats Section */}
        <div className="max-w-4xl mx-auto mt-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <StatCard value="$75M" label="Deal Value" />
            <StatCard value="23" label="Recipients" />
            <StatCard value="4" label="Discrepancies" />
            <StatCard value="<5min" label="Demo Time" />
          </div>
        </div>

        {/* Demo Tips */}
        <div className="max-w-2xl mx-auto mt-12">
          <Card className="bg-slate-800/30 border-slate-700">
            <CardHeader>
              <CardTitle className="text-lg text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-400" />
                Demo Tips
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-slate-400">
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>The demo includes intentional discrepancies to showcase detection capabilities</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Try uploading the sample documents to see real-time extraction</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Click on discrepancies to see side-by-side comparisons</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Use "Reset Demo" between meetings for a fresh start</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-700/50 mt-12 py-6">
        <div className="container mx-auto px-6 text-center text-sm text-slate-500">
          <p>PIVT Demo Environment • Data is simulated and resets automatically</p>
        </div>
      </footer>
    </div>
  );
};

// Feature Card Component
const FeatureCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
}> = ({ icon, title, description }) => (
  <Card className="bg-slate-800/30 border-slate-700 hover:border-slate-600 transition-colors">
    <CardContent className="pt-6">
      <div className="flex items-start gap-4">
        <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
          {icon}
        </div>
        <div>
          <h3 className="font-semibold text-white mb-1">{title}</h3>
          <p className="text-sm text-slate-400">{description}</p>
        </div>
      </div>
    </CardContent>
  </Card>
);

// Stat Card Component
const StatCard: React.FC<{
  value: string;
  label: string;
}> = ({ value, label }) => (
  <div className="text-center p-4 rounded-lg bg-slate-800/30 border border-slate-700">
    <div className="text-2xl font-bold text-white mb-1">{value}</div>
    <div className="text-sm text-slate-400">{label}</div>
  </div>
);

export default Demo;
