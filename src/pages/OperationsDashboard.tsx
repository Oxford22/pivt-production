import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { LiquidityTreasuryCard } from '@/components/operations/LiquidityTreasuryCard';
import { DistributionsCard } from '@/components/operations/DistributionsCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Activity, 
  Download, 
  Calendar, 
  Building2, 
  Briefcase, 
  AlertCircle, 
  DollarSign,
  TrendingUp
} from 'lucide-react';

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

export default function OperationsDashboard() {
  const navigate = useNavigate();

  const summaryMetrics = [
    { 
      label: 'Active Funds', 
      value: '12', 
      sublabel: 'Under Management',
      icon: Building2,
      iconBg: 'bg-blue-500/10',
      iconColor: 'text-blue-500'
    },
    { 
      label: 'Portfolio Companies', 
      value: '47', 
      sublabel: 'Across All Funds',
      icon: Briefcase,
      iconBg: 'bg-emerald-500/10',
      iconColor: 'text-emerald-500'
    },
    { 
      label: 'Pending Actions', 
      value: '3', 
      sublabel: 'Require Attention',
      icon: AlertCircle,
      iconBg: 'bg-amber-500/10',
      iconColor: 'text-amber-500',
      badge: 'Action Required'
    },
    { 
      label: 'YTD Distributions', 
      value: '$124M', 
      sublabel: 'Paid to LPs',
      icon: DollarSign,
      iconBg: 'bg-purple-500/10',
      iconColor: 'text-purple-500',
      trend: '+18%'
    },
  ];

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-6"
      >
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Portfolio Command Center</h1>
          <p className="text-sm text-muted-foreground">Post-Close Operations & Treasury Management</p>
        </div>
        
        <div className="flex items-center gap-3">
          <Badge className="bg-emerald-500/10 text-emerald-600 border-0">
            <Activity className="h-3 w-3 mr-1.5 animate-pulse" />
            Live
          </Badge>
          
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
        </div>
      </motion.div>

      {/* Summary Metrics */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
      >
        {summaryMetrics.map((stat) => (
          <motion.div key={stat.label} variants={itemVariants}>
            <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-2 rounded-lg ${stat.iconBg}`}>
                    <stat.icon className={`w-4 h-4 ${stat.iconColor}`} />
                  </div>
                  {stat.badge && (
                    <Badge variant="secondary" className="text-xs">{stat.badge}</Badge>
                  )}
                  {stat.trend && (
                    <div className="flex items-center gap-1 text-xs font-medium text-emerald-500">
                      <TrendingUp className="w-3 h-3" />
                      {stat.trend}
                    </div>
                  )}
                </div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">{stat.label}</p>
                <p className="text-3xl font-semibold text-foreground font-mono tabular-nums">{stat.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{stat.sublabel}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Main Content Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border hover:shadow-lg transition-all duration-300 h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-medium">Liquidity & Treasury</CardTitle>
            </CardHeader>
            <CardContent>
              <LiquidityTreasuryCard />
            </CardContent>
          </Card>
        </motion.div>
        
        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border hover:shadow-lg transition-all duration-300 h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-medium">Distributions</CardTitle>
            </CardHeader>
            <CardContent>
              <DistributionsCard />
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}
