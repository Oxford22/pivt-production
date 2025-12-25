import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Plug, 
  Key, 
  Webhook, 
  Activity, 
  CheckCircle, 
  AlertTriangle,
  ArrowRight,
  TrendingUp 
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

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

// Animated value component
const AnimatedValue = ({ end }: { end: number }) => {
  const [value, setValue] = useState(0);
  
  useEffect(() => {
    const duration = 1000;
    const steps = 60;
    const increment = end / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (current >= end) {
        setValue(end);
        clearInterval(timer);
      } else {
        setValue(current);
      }
    }, duration / steps);
    
    return () => clearInterval(timer);
  }, [end]);
  
  return <span>{Math.round(value).toLocaleString()}</span>;
};

const stats = [
  { 
    label: 'Connected Integrations', 
    value: 8, 
    total: 32,
    icon: Plug, 
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500/10',
  },
  { 
    label: 'Active API Keys', 
    value: 2, 
    icon: Key, 
    color: 'text-indigo-500',
    bgColor: 'bg-indigo-500/10',
  },
  { 
    label: 'Webhook Endpoints', 
    value: 2, 
    icon: Webhook, 
    color: 'text-amber-500',
    bgColor: 'bg-amber-500/10',
  },
  { 
    label: 'API Calls (24h)', 
    value: 12847, 
    icon: Activity, 
    color: 'text-cyan-500',
    bgColor: 'bg-cyan-500/10',
  },
];

const recentActivity = [
  { integration: 'Carta', event: 'Cap table synced', status: 'success', time: '2 mins ago' },
  { integration: 'Plaid', event: 'Account verified', status: 'success', time: '5 mins ago' },
  { integration: 'Modern Treasury', event: 'Payment failed', status: 'error', time: '12 mins ago' },
  { integration: 'Persona', event: 'KYC approved', status: 'success', time: '15 mins ago' },
  { integration: 'Datasite', event: 'Documents syncing', status: 'pending', time: '18 mins ago' },
];

const quickLinks = [
  { label: 'Manage Integrations', path: '/admin/integrations', icon: Plug },
  { label: 'Generate API Key', path: '/admin/api-keys', icon: Key },
  { label: 'Configure Webhooks', path: '/admin/webhooks', icon: Webhook },
  { label: 'View Logs', path: '/admin/logs', icon: Activity },
];

export default function AdminDashboard() {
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
            <h1 className="text-2xl font-semibold text-foreground">Admin Dashboard</h1>
            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">8 Connected</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Manage integrations, API keys, and system settings
          </p>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat) => (
          <Card key={stat.label} className="bg-card border-border hover:shadow-lg transition-all duration-300">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className={cn("p-2 rounded-lg", stat.bgColor)}>
                  <stat.icon className={cn("w-4 h-4", stat.color)} />
                </div>
                {stat.total && (
                  <Badge variant="outline" className="text-xs text-muted-foreground">
                    of {stat.total}
                  </Badge>
                )}
              </div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                {stat.label}
              </p>
              <p className="text-3xl font-semibold text-foreground">
                <AnimatedValue end={stat.value} />
              </p>
            </CardContent>
          </Card>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Links */}
        <motion.div variants={itemVariants} className="lg:col-span-1">
          <h2 className="text-lg font-medium text-foreground mb-4">Quick Actions</h2>
          <div className="space-y-2">
            {quickLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className="flex items-center justify-between p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <link.icon className="w-4 h-4 text-muted-foreground" />
                  <span className="text-foreground text-sm">{link.label}</span>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Recent Activity */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <h2 className="text-lg font-medium text-foreground mb-4">Recent Activity</h2>
          <Card className="bg-card border-border overflow-hidden">
            <div className="divide-y divide-border">
              {recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    {activity.status === 'success' && (
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                    )}
                    {activity.status === 'error' && (
                      <AlertTriangle className="w-4 h-4 text-red-500" />
                    )}
                    {activity.status === 'pending' && (
                      <TrendingUp className="w-4 h-4 text-amber-500 animate-pulse" />
                    )}
                    <div>
                      <div className="text-sm text-foreground">{activity.event}</div>
                      <div className="text-xs text-muted-foreground">{activity.integration}</div>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">{activity.time}</span>
                </div>
              ))}
            </div>
            <Link
              to="/admin/logs"
              className="block p-3 text-center text-sm text-primary hover:text-primary/80 border-t border-border"
            >
              View all logs →
            </Link>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
