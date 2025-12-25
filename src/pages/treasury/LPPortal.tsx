/**
 * LP Portal Page
 * 
 * Self-service portal for Limited Partners to view their
 * capital account, documents, and transaction history.
 */
import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Building2, 
  DollarSign, 
  FileText, 
  Download, 
  TrendingUp,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
  ExternalLink,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 100, damping: 15 }
  }
};

// AnimatedValue component for smooth number transitions
function AnimatedValue({ 
  end, 
  prefix = '', 
  suffix = '', 
  decimals = 0 
}: { 
  end: number; 
  prefix?: string; 
  suffix?: string; 
  decimals?: number;
}) {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  
  useEffect(() => {
    const duration = 1500;
    const startTime = Date.now();
    const startValue = 0;
    
    const animate = () => {
      const now = Date.now();
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(startValue + (end - startValue) * eased);
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    requestAnimationFrame(animate);
  }, [end]);
  
  return (
    <span ref={ref}>
      {prefix}{value.toFixed(decimals)}{suffix}
    </span>
  );
}

// Mock LP data for demo
const MOCK_LP_DATA = {
  id: 'lp_001',
  legal_name: 'Evergreen Capital Partners, LP',
  fund_name: 'Growth Equity Partners VII',
  commitment_amount: 25000000,
  total_contributions: 15000000,
  total_distributions: 3500000,
  unfunded_commitment: 10000000,
  ownership_percentage: 5.0,
  nav: 14200000,
  multiple: 1.18,
  irr: 12.5,
  contact_name: 'Sarah Johnson',
  contact_email: 'sjohnson@evergreencap.com',
};

const MOCK_TRANSACTIONS = [
  { id: 1, date: '2024-12-15', type: 'Distribution', amount: 1500000, status: 'completed', reference: 'DIST-007-001' },
  { id: 2, date: '2024-11-01', type: 'Capital Call', amount: -2500000, status: 'completed', reference: 'CC-012-001' },
  { id: 3, date: '2024-09-15', type: 'Distribution', amount: 2000000, status: 'completed', reference: 'DIST-006-001' },
  { id: 4, date: '2024-07-01', type: 'Capital Call', amount: -5000000, status: 'completed', reference: 'CC-011-001' },
  { id: 5, date: '2024-04-01', type: 'Capital Call', amount: -7500000, status: 'completed', reference: 'CC-010-001' },
];

const MOCK_DOCUMENTS = [
  { id: 1, name: 'Q3 2024 Quarterly Report', type: 'quarterly_report', date: '2024-10-15', status: 'available' },
  { id: 2, name: 'Capital Account Statement - Q3 2024', type: 'capital_statement', date: '2024-10-15', status: 'available' },
  { id: 3, name: '2023 K-1 Tax Document', type: 'k1', date: '2024-03-15', status: 'available' },
  { id: 4, name: 'Capital Call Notice #12', type: 'capital_call', date: '2024-11-01', status: 'available' },
  { id: 5, name: 'Distribution Notice #7', type: 'distribution', date: '2024-12-15', status: 'available' },
];

const MOCK_PENDING_ITEMS = [
  { id: 1, type: 'Capital Call', description: 'Capital Call #13 - Investment in TechCo', amount: 1250000, due_date: '2025-01-15' },
];

export default function LPPortal() {
  const { lpId } = useParams();
  const [activeTab, setActiveTab] = useState<'overview' | 'transactions' | 'documents'>('overview');
  const [lp, setLp] = useState(MOCK_LP_DATA);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const calledPercentage = (lp.total_contributions / lp.commitment_amount) * 100;
  const dpiPercentage = (lp.total_distributions / lp.total_contributions) * 100;

  return (
    <motion.div 
      className="min-h-screen bg-background p-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-semibold text-foreground">LP Portal</h1>
            <Badge className="bg-primary/10 text-primary border-0">
              {lp.fund_name}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            View your capital account, documents, and transaction history
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Card className="bg-card border-border px-4 py-2">
            <div className="text-right">
              <p className="text-sm font-medium text-foreground">{lp.legal_name}</p>
              <p className="text-xs text-muted-foreground">{lp.contact_email}</p>
            </div>
          </Card>
        </div>
      </motion.div>

      {/* Pending Items Alert */}
      {MOCK_PENDING_ITEMS.length > 0 && (
        <motion.div variants={itemVariants}>
          <Card className="bg-amber-500/10 border-amber-500/20 mb-6">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-amber-500/20">
                  <AlertCircle className="w-5 h-5 text-amber-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-amber-700">Action Required</h3>
                  {MOCK_PENDING_ITEMS.map(item => (
                    <div key={item.id} className="mt-2 flex items-center justify-between">
                      <div>
                        <p className="text-sm text-amber-700">{item.description}</p>
                        <p className="text-xs text-amber-600">Due: {formatDate(item.due_date)}</p>
                      </div>
                      <div className="text-right flex items-center gap-3">
                        <p className="text-sm font-semibold text-amber-700">{formatCurrency(item.amount)}</p>
                        <Button size="sm" variant="outline" className="border-amber-500/30 text-amber-700 hover:bg-amber-500/10">
                          View Details
                          <ExternalLink className="w-3 h-3 ml-1" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Summary Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <DollarSign className="w-4 h-4 text-emerald-500" />
              </div>
              <Badge className="bg-emerald-500/10 text-emerald-600 border-0">
                {calledPercentage.toFixed(0)}% called
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Commitment
            </p>
            <p className="text-3xl font-semibold text-foreground tabular-nums">
              <AnimatedValue end={25} prefix="$" suffix="M" />
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <TrendingUp className="w-4 h-4 text-blue-500" />
              </div>
              <Badge className="bg-blue-500/10 text-blue-600 border-0">
                +{((lp.nav / lp.total_contributions - 1) * 100).toFixed(1)}%
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Net Asset Value
            </p>
            <p className="text-3xl font-semibold text-foreground tabular-nums">
              <AnimatedValue end={14.2} prefix="$" suffix="M" decimals={1} />
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-purple-500/10">
                <PieChart className="w-4 h-4 text-purple-500" />
              </div>
              <Badge className="bg-purple-500/10 text-purple-600 border-0">
                TVPI
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Total Value
            </p>
            <p className="text-3xl font-semibold text-foreground tabular-nums">
              <AnimatedValue end={lp.multiple} suffix="x" decimals={2} />
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
              </div>
              <Badge className="bg-emerald-500/10 text-emerald-600 border-0">
                Since Inception
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Net IRR
            </p>
            <p className="text-3xl font-semibold text-emerald-600 tabular-nums">
              <AnimatedValue end={lp.irr} suffix="%" decimals={1} />
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Capital Account Summary */}
      <motion.div variants={itemVariants}>
        <Card className="bg-card border-border mb-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold text-foreground">Capital Account Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 rounded-md bg-blue-500/10">
                    <ArrowDownRight className="w-3.5 h-3.5 text-blue-500" />
                  </div>
                  <span className="text-sm text-muted-foreground">Total Contributions</span>
                </div>
                <p className="text-xl font-semibold text-foreground mb-2">{formatCurrency(lp.total_contributions)}</p>
                <Progress value={calledPercentage} className="h-2 mb-1" />
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(lp.unfunded_commitment)} unfunded
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 rounded-md bg-emerald-500/10">
                    <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
                  </div>
                  <span className="text-sm text-muted-foreground">Total Distributions</span>
                </div>
                <p className="text-xl font-semibold text-foreground mb-2">{formatCurrency(lp.total_distributions)}</p>
                <Progress value={dpiPercentage} className="h-2 mb-1" />
                <p className="text-xs text-muted-foreground">
                  {dpiPercentage.toFixed(0)}% DPI
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 rounded-md bg-purple-500/10">
                    <PieChart className="w-3.5 h-3.5 text-purple-500" />
                  </div>
                  <span className="text-sm text-muted-foreground">Ownership</span>
                </div>
                <p className="text-xl font-semibold text-foreground mb-2">{lp.ownership_percentage.toFixed(2)}%</p>
                <p className="text-xs text-muted-foreground mt-3">
                  of total fund commitments
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Tabs */}
      <motion.div variants={itemVariants} className="border-b border-border mb-6">
        <nav className="flex gap-8">
          {(['overview', 'transactions', 'documents'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </nav>
      </motion.div>

      {/* Tab Content */}
      {activeTab === 'transactions' && (
        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border overflow-hidden">
            <CardHeader className="border-b border-border">
              <CardTitle className="text-base font-semibold text-foreground">Transaction History</CardTitle>
            </CardHeader>
            <div className="divide-y divide-border">
              {MOCK_TRANSACTIONS.map(tx => (
                <div key={tx.id} className="px-6 py-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      tx.type === 'Distribution' ? 'bg-emerald-500/10' : 'bg-blue-500/10'
                    }`}>
                      {tx.type === 'Distribution' 
                        ? <ArrowUpRight className="w-5 h-5 text-emerald-500" />
                        : <ArrowDownRight className="w-5 h-5 text-blue-500" />
                      }
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{tx.type}</p>
                      <p className="text-sm text-muted-foreground">{formatDate(tx.date)} • {tx.reference}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold ${tx.amount > 0 ? 'text-emerald-600' : 'text-foreground'}`}>
                      {tx.amount > 0 ? '+' : ''}{formatCurrency(Math.abs(tx.amount))}
                    </p>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      Completed
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      )}

      {activeTab === 'documents' && (
        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border overflow-hidden">
            <CardHeader className="border-b border-border">
              <CardTitle className="text-base font-semibold text-foreground">Documents</CardTitle>
            </CardHeader>
            <div className="divide-y divide-border">
              {MOCK_DOCUMENTS.map(doc => (
                <div key={doc.id} className="px-6 py-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center">
                      <FileText className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{doc.name}</p>
                      <p className="text-sm text-muted-foreground">{formatDate(doc.date)}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      )}

      {activeTab === 'overview' && (
        <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Transactions */}
          <Card className="bg-card border-border overflow-hidden">
            <CardHeader className="border-b border-border flex flex-row items-center justify-between py-4">
              <CardTitle className="text-base font-semibold text-foreground">Recent Transactions</CardTitle>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setActiveTab('transactions')}
                className="text-primary hover:text-primary/80"
              >
                View All <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </CardHeader>
            <div className="divide-y divide-border">
              {MOCK_TRANSACTIONS.slice(0, 3).map(tx => (
                <div key={tx.id} className="px-6 py-3 flex items-center justify-between hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      tx.type === 'Distribution' ? 'bg-emerald-500/10' : 'bg-blue-500/10'
                    }`}>
                      {tx.type === 'Distribution' 
                        ? <ArrowUpRight className="w-4 h-4 text-emerald-500" />
                        : <ArrowDownRight className="w-4 h-4 text-blue-500" />
                      }
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{tx.type}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(tx.date)}</p>
                    </div>
                  </div>
                  <p className={`text-sm font-semibold ${tx.amount > 0 ? 'text-emerald-600' : 'text-foreground'}`}>
                    {tx.amount > 0 ? '+' : ''}{formatCurrency(Math.abs(tx.amount))}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          {/* Recent Documents */}
          <Card className="bg-card border-border overflow-hidden">
            <CardHeader className="border-b border-border flex flex-row items-center justify-between py-4">
              <CardTitle className="text-base font-semibold text-foreground">Recent Documents</CardTitle>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setActiveTab('documents')}
                className="text-primary hover:text-primary/80"
              >
                View All <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </CardHeader>
            <div className="divide-y divide-border">
              {MOCK_DOCUMENTS.slice(0, 3).map(doc => (
                <div key={doc.id} className="px-6 py-3 flex items-center justify-between hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="p-1.5 rounded-md bg-muted">
                      <FileText className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{doc.name}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(doc.date)}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-primary hover:text-primary/80">
                    <Download className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
}
