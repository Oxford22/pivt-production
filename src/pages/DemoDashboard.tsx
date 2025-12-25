/**
 * Demo Dashboard
 * Enhanced dashboard showing platform metrics and deal overview
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  DollarSign,
  Users,
  AlertTriangle,
  CheckCircle2,
  Clock,
  TrendingUp,
  ArrowRight,
  FileText,
  Shield,
  Zap,
  Activity,
  Building2,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Demo metrics
const PLATFORM_METRICS = {
  activeDeals: 4,
  totalValueUnderManagement: 435000000,
  totalRecipients: 143,
  discrepanciesCaught: 27,
  discrepanciesResolved: 24,
  errorsPrevented: 18,
  averageTimeToClose: 2.3, // days with PIVT vs 14 days traditional
  timeSaved: 83, // percentage
};

const RECENT_DEALS = [
  {
    id: 'apex',
    name: 'Apex Technologies Acquisition',
    type: 'M&A',
    value: 75000000,
    status: 'in_progress',
    phase: 'Document Review',
    progress: 65,
    recipients: 23,
    discrepancies: 4,
    resolvedDiscrepancies: 2,
    dueDate: '2024-01-15',
    buyer: 'Summit Capital Partners',
    seller: 'Apex Technologies, Inc.',
  },
  {
    id: 'healthcare',
    name: 'Healthcare Partners Roll-Up',
    type: 'Merger',
    value: 125000000,
    status: 'in_progress',
    phase: 'KYC Verification',
    progress: 45,
    recipients: 45,
    discrepancies: 8,
    resolvedDiscrepancies: 8,
    dueDate: '2024-01-22',
    buyer: 'Vista Equity Partners',
    seller: 'Healthcare Partners Holdings',
  },
  {
    id: 'manufacturing',
    name: 'Precision Manufacturing Sale',
    type: 'Asset Sale',
    value: 35000000,
    status: 'pending',
    phase: 'Document Collection',
    progress: 20,
    recipients: 8,
    discrepancies: 2,
    resolvedDiscrepancies: 0,
    dueDate: '2024-02-01',
    buyer: 'Industrial Components Corp.',
    seller: 'Thompson Precision Manufacturing',
  },
  {
    id: 'fintech',
    name: 'PayFlow Technologies Merger',
    type: 'Merger',
    value: 200000000,
    status: 'complete',
    phase: 'Complete',
    progress: 100,
    recipients: 67,
    discrepancies: 13,
    resolvedDiscrepancies: 13,
    dueDate: '2023-12-15',
    buyer: 'Global Payments, Inc.',
    seller: 'PayFlow Technologies, Inc.',
  },
];

const RECENT_ACTIVITY = [
  {
    id: 1,
    action: 'Discrepancy resolved',
    deal: 'Apex Technologies',
    user: 'Sarah Chen',
    time: '5 minutes ago',
    type: 'resolution',
  },
  {
    id: 2,
    action: 'KYC verification completed',
    deal: 'Healthcare Partners',
    user: 'System',
    time: '12 minutes ago',
    type: 'verification',
  },
  {
    id: 3,
    action: 'Document uploaded',
    deal: 'Precision Manufacturing',
    user: 'Mike Johnson',
    time: '1 hour ago',
    type: 'document',
  },
  {
    id: 4,
    action: 'Wire instructions generated',
    deal: 'PayFlow Technologies',
    user: 'System',
    time: '2 hours ago',
    type: 'payment',
  },
  {
    id: 5,
    action: 'New deal created',
    deal: 'Precision Manufacturing',
    user: 'Admin',
    time: '3 hours ago',
    type: 'deal',
  },
];

export function DemoDashboard() {
  const formatCurrency = (value: number) => {
    if (value >= 1000000000) {
      return `$${(value / 1000000000).toFixed(1)}B`;
    }
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(0)}M`;
    }
    return `$${value.toLocaleString()}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'complete':
        return 'bg-green-500/20 text-green-300 border-green-500/30';
      case 'in_progress':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      default:
        return 'bg-slate-500/20 text-slate-300 border-slate-500/30';
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'resolution':
        return <CheckCircle2 className="w-4 h-4 text-green-400" />;
      case 'verification':
        return <Shield className="w-4 h-4 text-blue-400" />;
      case 'document':
        return <FileText className="w-4 h-4 text-purple-400" />;
      case 'payment':
        return <DollarSign className="w-4 h-4 text-green-400" />;
      case 'deal':
        return <Building2 className="w-4 h-4 text-blue-400" />;
      default:
        return <Activity className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Dashboard</h1>
            <p className="text-slate-400">Platform overview and deal status</p>
          </div>
          <div className="flex items-center space-x-3">
            <Link to="/demo/live">
              <Button className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600">
                <Zap className="w-4 h-4 mr-2" />
                Try Live Demo
              </Button>
            </Link>
          </div>
        </div>

        {/* Platform Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Active Deals</p>
                  <p className="text-3xl font-bold text-white mt-1">
                    {PLATFORM_METRICS.activeDeals}
                  </p>
                </div>
                <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Total Value</p>
                  <p className="text-3xl font-bold text-white mt-1">
                    {formatCurrency(PLATFORM_METRICS.totalValueUnderManagement)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Discrepancies Caught</p>
                  <p className="text-3xl font-bold text-white mt-1">
                    {PLATFORM_METRICS.discrepanciesCaught}
                  </p>
                  <p className="text-green-400 text-xs mt-1">
                    {PLATFORM_METRICS.discrepanciesResolved} resolved
                  </p>
                </div>
                <div className="w-12 h-12 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-yellow-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Time Saved</p>
                  <p className="text-3xl font-bold text-green-400 mt-1">
                    {PLATFORM_METRICS.timeSaved}%
                  </p>
                  <p className="text-slate-500 text-xs mt-1">
                    vs traditional process
                  </p>
                </div>
                <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Deals List */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-white">Active Deals</h2>
              <Button variant="ghost" className="text-slate-400 hover:text-white">
                View All <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </div>

            <div className="space-y-4">
              {RECENT_DEALS.map((deal) => (
                <Card
                  key={deal.id}
                  className="bg-slate-800/50 border-slate-700 hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="flex items-center space-x-3">
                          <h3 className="text-white font-semibold">{deal.name}</h3>
                          <Badge variant="outline" className={getStatusColor(deal.status)}>
                            {deal.status === 'in_progress' ? 'In Progress' : 
                             deal.status === 'complete' ? 'Complete' : 'Pending'}
                          </Badge>
                        </div>
                        <p className="text-slate-400 text-sm mt-1">
                          {deal.buyer} → {deal.seller}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-white font-semibold">{formatCurrency(deal.value)}</p>
                        <p className="text-slate-500 text-xs">{deal.type}</p>
                      </div>
                    </div>

                    <div className="mb-4">
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-slate-400">{deal.phase}</span>
                        <span className="text-slate-300">{deal.progress}%</span>
                      </div>
                      <Progress value={deal.progress} className="h-2" />
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-1 text-slate-400">
                          <Users className="w-4 h-4" />
                          <span>{deal.recipients} recipients</span>
                        </div>
                        {deal.discrepancies > 0 && (
                          <div className={cn(
                            'flex items-center space-x-1',
                            deal.resolvedDiscrepancies === deal.discrepancies
                              ? 'text-green-400'
                              : 'text-yellow-400'
                          )}>
                            <AlertTriangle className="w-4 h-4" />
                            <span>
                              {deal.resolvedDiscrepancies}/{deal.discrepancies} resolved
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center space-x-1 text-slate-500">
                        <Calendar className="w-4 h-4" />
                        <span>Due {deal.dueDate}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Activity Feed */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-white">Recent Activity</h2>
            
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="p-4 space-y-4">
                {RECENT_ACTIVITY.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-start space-x-3 pb-4 border-b border-slate-700 last:border-0 last:pb-0"
                  >
                    <div className="w-8 h-8 bg-slate-700 rounded-full flex items-center justify-center flex-shrink-0">
                      {getActivityIcon(activity.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm">{activity.action}</p>
                      <p className="text-slate-400 text-xs">{activity.deal}</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-slate-500 text-xs">{activity.user}</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-500 text-xs">{activity.time}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start border-slate-600 text-slate-300 hover:bg-slate-700"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Upload Documents
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start border-slate-600 text-slate-300 hover:bg-slate-700"
                >
                  <Building2 className="w-4 h-4 mr-2" />
                  Create New Deal
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start border-slate-600 text-slate-300 hover:bg-slate-700"
                >
                  <Shield className="w-4 h-4 mr-2" />
                  View Audit Trail
                </Button>
                <Link to="/demo/live">
                  <Button className="w-full bg-blue-500 hover:bg-blue-600 mt-2">
                    <Zap className="w-4 h-4 mr-2" />
                    Launch Live Demo
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DemoDashboard;
