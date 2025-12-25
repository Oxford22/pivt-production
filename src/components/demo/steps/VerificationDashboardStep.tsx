/**
 * Verification Dashboard Step
 * Step 4: Show recipient verification status and queue
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  User,
  Building2,
  Shield,
  CreditCard,
  FileText,
  Search,
  Filter,
  ChevronRight,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import { useDemoStore, type DemoRecipient, getVerificationStatusColor } from '@/lib/demo/demoStore';
import { OPENAI_RECIPIENTS } from '@/lib/demo/sampleData/openaiDeal';
import { cn } from '@/lib/utils';

export function VerificationDashboardStep() {
  const { recipients, setRecipients } = useDemoStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'verified' | 'pending' | 'flagged'>('all');
  const [selectedRecipient, setSelectedRecipient] = useState<DemoRecipient | null>(null);

  // Load recipients on mount if not already loaded
  useEffect(() => {
    if (recipients.length === 0) {
      setRecipients(OPENAI_RECIPIENTS);
    }
  }, [recipients.length, setRecipients]);

  // Filter recipients
  const filteredRecipients = recipients.filter((r) => {
    const matchesSearch = r.legalName.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (filterStatus === 'all') return matchesSearch;
    
    const isFullyVerified = 
      r.verificationStatus.identity === 'verified' &&
      r.verificationStatus.bank === 'verified' &&
      r.verificationStatus.sanctions === 'clear' &&
      r.verificationStatus.documents === 'complete';
    
    const hasFlagged = 
      r.verificationStatus.bank === 'flagged' ||
      r.verificationStatus.sanctions === 'flagged';
    
    const hasPending = 
      r.verificationStatus.identity === 'pending' ||
      r.verificationStatus.bank === 'pending' ||
      r.verificationStatus.sanctions === 'pending' ||
      r.verificationStatus.documents === 'pending' ||
      r.verificationStatus.documents === 'partial';
    
    if (filterStatus === 'verified') return matchesSearch && isFullyVerified;
    if (filterStatus === 'flagged') return matchesSearch && hasFlagged;
    if (filterStatus === 'pending') return matchesSearch && hasPending && !hasFlagged;
    
    return matchesSearch;
  });

  // Calculate stats
  const totalRecipients = recipients.length;
  const verifiedCount = recipients.filter(
    (r) =>
      r.verificationStatus.identity === 'verified' &&
      r.verificationStatus.bank === 'verified' &&
      r.verificationStatus.sanctions === 'clear'
  ).length;
  const flaggedCount = recipients.filter(
    (r) =>
      r.verificationStatus.bank === 'flagged' ||
      r.verificationStatus.sanctions === 'flagged'
  ).length;
  const pendingCount = totalRecipients - verifiedCount - flaggedCount;
  const verificationProgress = (verifiedCount / totalRecipients) * 100;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'verified':
      case 'clear':
      case 'complete':
        return <CheckCircle2 className="w-4 h-4 text-green-400" />;
      case 'pending':
      case 'partial':
        return <Clock className="w-4 h-4 text-yellow-400" />;
      case 'flagged':
        return <AlertTriangle className="w-4 h-4 text-red-400" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-400" />;
      default:
        return <Clock className="w-4 h-4 text-slate-400" />;
    }
  };

  const getEntityIcon = (type: string) => {
    switch (type) {
      case 'individual':
        return <User className="w-5 h-5" />;
      case 'corporation':
      case 'llc':
      case 'partnership':
        return <Building2 className="w-5 h-5" />;
      case 'trust':
        return <Shield className="w-5 h-5" />;
      default:
        return <User className="w-5 h-5" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-slate-700/50 border-slate-600">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">Total Recipients</p>
                <p className="text-2xl font-bold text-white">{totalRecipients}</p>
              </div>
              <User className="w-8 h-8 text-slate-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-green-500/10 border-green-500/30">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-400 text-sm">Verified</p>
                <p className="text-2xl font-bold text-green-300">{verifiedCount}</p>
              </div>
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-yellow-500/10 border-yellow-500/30">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-yellow-400 text-sm">Pending</p>
                <p className="text-2xl font-bold text-yellow-300">{pendingCount}</p>
              </div>
              <Clock className="w-8 h-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-red-500/10 border-red-500/30">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-red-400 text-sm">Flagged</p>
                <p className="text-2xl font-bold text-red-300">{flaggedCount}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress Bar */}
      <div className="bg-slate-700/50 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-slate-300 font-medium">Verification Progress</span>
          <span className="text-slate-400">{Math.round(verificationProgress)}%</span>
        </div>
        <Progress value={verificationProgress} className="h-2" />
      </div>

      {/* Search and Filter */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search recipients..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-slate-700 border-slate-600 text-white"
          />
        </div>
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-slate-400" />
          {(['all', 'verified', 'pending', 'flagged'] as const).map((status) => (
            <Button
              key={status}
              variant={filterStatus === status ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFilterStatus(status)}
              className={cn(
                filterStatus === status
                  ? 'bg-blue-500 text-white'
                  : 'text-slate-400 hover:text-white'
              )}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {/* Recipient Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredRecipients.map((recipient) => {
          const isFullyVerified =
            recipient.verificationStatus.identity === 'verified' &&
            recipient.verificationStatus.bank === 'verified' &&
            recipient.verificationStatus.sanctions === 'clear' &&
            recipient.verificationStatus.documents === 'complete';
          
          const hasFlagged =
            recipient.verificationStatus.bank === 'flagged' ||
            recipient.verificationStatus.sanctions === 'flagged';

          return (
            <Card
              key={recipient.id}
              className={cn(
                'cursor-pointer transition-all',
                selectedRecipient?.id === recipient.id
                  ? 'bg-slate-700 border-blue-500'
                  : 'bg-slate-700/50 border-slate-600 hover:bg-slate-700',
                hasFlagged && 'border-l-4 border-l-red-500',
                isFullyVerified && 'border-l-4 border-l-green-500'
              )}
              onClick={() => setSelectedRecipient(recipient)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className={cn(
                      'w-10 h-10 rounded-full flex items-center justify-center',
                      isFullyVerified ? 'bg-green-500/20 text-green-400' :
                      hasFlagged ? 'bg-red-500/20 text-red-400' :
                      'bg-slate-600 text-slate-400'
                    )}>
                      {getEntityIcon(recipient.entityType)}
                    </div>
                    <div>
                      <h4 className="text-white font-medium">{recipient.legalName}</h4>
                      <p className="text-slate-400 text-sm">{recipient.role}</p>
                    </div>
                  </div>
                  <Badge
                    variant="secondary"
                    className={cn(
                      isFullyVerified
                        ? 'bg-green-500/20 text-green-300'
                        : hasFlagged
                        ? 'bg-red-500/20 text-red-300'
                        : 'bg-yellow-500/20 text-yellow-300'
                    )}
                  >
                    {isFullyVerified ? 'Verified' : hasFlagged ? 'Flagged' : 'Pending'}
                  </Badge>
                </div>

                {/* Verification Checklist */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(recipient.verificationStatus.identity)}
                    <span className={cn(
                      'text-sm',
                      getVerificationStatusColor(recipient.verificationStatus.identity)
                    )}>
                      Identity
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(recipient.verificationStatus.bank)}
                    <span className={cn(
                      'text-sm',
                      getVerificationStatusColor(recipient.verificationStatus.bank)
                    )}>
                      Bank
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(recipient.verificationStatus.sanctions)}
                    <span className={cn(
                      'text-sm',
                      getVerificationStatusColor(recipient.verificationStatus.sanctions)
                    )}>
                      Sanctions
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(recipient.verificationStatus.documents)}
                    <span className={cn(
                      'text-sm',
                      getVerificationStatusColor(recipient.verificationStatus.documents)
                    )}>
                      Documents
                    </span>
                  </div>
                </div>

                {/* Payment Amount */}
                <div className="mt-3 pt-3 border-t border-slate-600 flex items-center justify-between">
                  <span className="text-slate-400 text-sm">Net Payment</span>
                  <span className="text-white font-semibold">
                    ${recipient.netPayment.toLocaleString()}
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Selected Recipient Detail */}
      {selectedRecipient && (
        <Card className="bg-slate-700/50 border-slate-600">
          <CardHeader>
            <CardTitle className="text-white flex items-center justify-between">
              <span>Recipient Details</span>
              <Button variant="ghost" size="sm" onClick={() => setSelectedRecipient(null)}>
                Close
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-slate-400 text-sm">Legal Name</p>
                <p className="text-white font-medium">{selectedRecipient.legalName}</p>
              </div>
              <div>
                <p className="text-slate-400 text-sm">Entity Type</p>
                <p className="text-white font-medium capitalize">{selectedRecipient.entityType}</p>
              </div>
              <div>
                <p className="text-slate-400 text-sm">Ownership</p>
                <p className="text-white font-medium">{selectedRecipient.ownershipPercentage}%</p>
              </div>
              <div>
                <p className="text-slate-400 text-sm">Shares</p>
                <p className="text-white font-medium">{selectedRecipient.shareCount.toLocaleString()}</p>
              </div>
            </div>

            <div className="border-t border-slate-600 pt-4">
              <h4 className="text-slate-300 font-medium mb-3">Payment Breakdown</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Gross Payment</span>
                  <span className="text-white">${selectedRecipient.grossPayment.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Escrow Holdback</span>
                  <span className="text-red-400">-${selectedRecipient.escrowHoldback.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tax Withholding</span>
                  <span className="text-red-400">-${selectedRecipient.taxWithholding.toLocaleString()}</span>
                </div>
                <div className="flex justify-between border-t border-slate-600 pt-2">
                  <span className="text-white font-medium">Net Payment</span>
                  <span className="text-green-400 font-bold">${selectedRecipient.netPayment.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {selectedRecipient.bankAccount && selectedRecipient.bankAccount.bankName !== 'Unknown' && (
              <div className="border-t border-slate-600 pt-4">
                <h4 className="text-slate-300 font-medium mb-3">Bank Account</h4>
                <div className="bg-slate-800/50 rounded-lg p-3 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400 text-sm">Bank</span>
                    <span className="text-white text-sm">{selectedRecipient.bankAccount.bankName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 text-sm">Account Holder</span>
                    <span className="text-white text-sm">{selectedRecipient.bankAccount.accountHolder}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 text-sm">Account</span>
                    <span className="text-white text-sm font-mono">{selectedRecipient.bankAccount.accountNumber}</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default VerificationDashboardStep;
