/**
 * Compliance Audit Trail Page
 * Chronological event timeline with hash chain verification
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Search,
  Filter,
  Download,
  CheckCircle2,
  AlertTriangle,
  FileText,
  User,
  Building2,
  Shield,
  CreditCard,
  Clock,
  Hash,
  ExternalLink,
  Copy,
  ChevronDown,
  ChevronRight,
  Lock,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface AuditEvent {
  id: string;
  timestamp: Date;
  eventType: string;
  category: string;
  actor: {
    name: string;
    role: string;
    email: string;
  };
  action: string;
  details: string;
  entityType: string;
  entityId: string;
  entityName: string;
  dealId: string;
  dealName: string;
  hash: string;
  previousHash: string;
  metadata: Record<string, any>;
  severity: 'info' | 'warning' | 'critical';
}

// Sample audit events
const AUDIT_EVENTS: AuditEvent[] = [
  {
    id: 'evt_001',
    timestamp: new Date('2024-01-10T14:32:15Z'),
    eventType: 'discrepancy_resolved',
    category: 'Validation',
    actor: { name: 'Sarah Chen', role: 'Deal Manager', email: 'sarah@summitcapital.com' },
    action: 'Resolved name mismatch discrepancy',
    details: 'Confirmed "Michael Chen" vs "Michael J. Chen" - same person, middle initial difference',
    entityType: 'discrepancy',
    entityId: 'disc_001',
    entityName: 'Name Mismatch - Michael Chen',
    dealId: 'deal_apex',
    dealName: 'Apex Technologies Acquisition',
    hash: 'a7f3b2c1d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1',
    previousHash: '9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7',
    metadata: {
      source1Value: 'Michael Chen',
      source2Value: 'Michael J. Chen',
      resolution: 'source1',
      justification: 'Verified via government ID - middle initial not required',
    },
    severity: 'info',
  },
  {
    id: 'evt_002',
    timestamp: new Date('2024-01-10T14:28:42Z'),
    eventType: 'kyc_verified',
    category: 'Identity',
    actor: { name: 'System', role: 'Automated', email: 'system@pivt.com' },
    action: 'KYC verification completed',
    details: 'Identity verified via Persona - all checks passed',
    entityType: 'recipient',
    entityId: 'rec_002',
    entityName: 'Sarah Williams',
    dealId: 'deal_apex',
    dealName: 'Apex Technologies Acquisition',
    hash: '9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7',
    previousHash: 'b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9',
    metadata: {
      provider: 'Persona',
      verificationId: 'inq_abc123',
      documentType: 'passport',
      matchScore: 0.98,
    },
    severity: 'info',
  },
  {
    id: 'evt_003',
    timestamp: new Date('2024-01-10T14:15:33Z'),
    eventType: 'document_uploaded',
    category: 'Document',
    actor: { name: 'Mike Johnson', role: 'Associate', email: 'mike@kirkland.com' },
    action: 'Uploaded cap table document',
    details: 'Cap table Excel file uploaded and processed',
    entityType: 'document',
    entityId: 'doc_001',
    entityName: 'Apex_CapTable_Final.xlsx',
    dealId: 'deal_apex',
    dealName: 'Apex Technologies Acquisition',
    hash: 'b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9',
    previousHash: 'c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8',
    metadata: {
      fileSize: 245678,
      fileType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      extractedRecipients: 23,
      processingTimeMs: 2340,
    },
    severity: 'info',
  },
  {
    id: 'evt_004',
    timestamp: new Date('2024-01-10T13:45:12Z'),
    eventType: 'discrepancy_detected',
    category: 'Validation',
    actor: { name: 'System', role: 'Automated', email: 'system@pivt.com' },
    action: 'Detected amount variance',
    details: 'Payment amount differs between cap table ($2,450,000) and payout schedule ($2,445,000)',
    entityType: 'discrepancy',
    entityId: 'disc_002',
    entityName: 'Amount Variance - TechVentures Fund III',
    dealId: 'deal_apex',
    dealName: 'Apex Technologies Acquisition',
    hash: 'c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8',
    previousHash: 'd6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7',
    metadata: {
      source1: 'Cap Table',
      source1Value: 2450000,
      source2: 'Payout Schedule',
      source2Value: 2445000,
      variance: 5000,
      variancePercentage: 0.2,
    },
    severity: 'warning',
  },
  {
    id: 'evt_005',
    timestamp: new Date('2024-01-10T13:30:00Z'),
    eventType: 'bank_flagged',
    category: 'Banking',
    actor: { name: 'System', role: 'Automated', email: 'system@pivt.com' },
    action: 'Bank account verification flagged',
    details: 'Account holder name does not match recipient name - requires manual review',
    entityType: 'recipient',
    entityId: 'rec_005',
    entityName: 'Innovation Partners LLC',
    dealId: 'deal_apex',
    dealName: 'Apex Technologies Acquisition',
    hash: 'd6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7',
    previousHash: 'e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6',
    metadata: {
      recipientName: 'Innovation Partners LLC',
      accountHolderName: 'Innovation Partners Holdings LLC',
      bankName: 'First Republic Bank',
      matchScore: 0.72,
    },
    severity: 'critical',
  },
  {
    id: 'evt_006',
    timestamp: new Date('2024-01-10T12:00:00Z'),
    eventType: 'deal_created',
    category: 'Deal',
    actor: { name: 'Admin', role: 'Administrator', email: 'admin@pivt.com' },
    action: 'Created new deal',
    details: 'Apex Technologies Acquisition deal created',
    entityType: 'deal',
    entityId: 'deal_apex',
    entityName: 'Apex Technologies Acquisition',
    dealId: 'deal_apex',
    dealName: 'Apex Technologies Acquisition',
    hash: 'e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6',
    previousHash: '0000000000000000000000000000000000000000000000000000000000000000',
    metadata: {
      dealType: 'M&A',
      purchasePrice: 75000000,
      buyer: 'Summit Capital Partners',
      seller: 'Apex Technologies, Inc.',
    },
    severity: 'info',
  },
];

const CATEGORIES = ['All', 'Deal', 'Document', 'Identity', 'Banking', 'Validation', 'Payment'];

export function ComplianceAudit() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedEvent, setSelectedEvent] = useState<AuditEvent | null>(null);
  const [showVerification, setShowVerification] = useState(false);

  const filteredEvents = AUDIT_EVENTS.filter((event) => {
    const matchesSearch =
      event.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.details.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.actor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.entityName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === 'All' || event.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Deal':
        return <Building2 className="w-4 h-4" />;
      case 'Document':
        return <FileText className="w-4 h-4" />;
      case 'Identity':
        return <Shield className="w-4 h-4" />;
      case 'Banking':
        return <CreditCard className="w-4 h-4" />;
      case 'Validation':
        return <CheckCircle2 className="w-4 h-4" />;
      case 'Payment':
        return <CreditCard className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'warning':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default:
        return 'bg-slate-700 text-slate-400 border-slate-600';
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const verifyChain = () => {
    setShowVerification(true);
    // In production, this would actually verify the hash chain
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Compliance Audit Trail</h1>
            <p className="text-slate-400">
              Immutable, cryptographically-linked event history
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <Button variant="outline" className="border-slate-600 text-slate-300" onClick={verifyChain}>
              <Lock className="w-4 h-4 mr-2" />
              Verify Chain
            </Button>
            <Button variant="outline" className="border-slate-600 text-slate-300">
              <Download className="w-4 h-4 mr-2" />
              Export PDF
            </Button>
            <Button variant="outline" className="border-slate-600 text-slate-300">
              <Download className="w-4 h-4 mr-2" />
              Export JSON
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <p className="text-slate-400 text-sm">Total Events</p>
              <p className="text-2xl font-bold text-white">{AUDIT_EVENTS.length}</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <p className="text-slate-400 text-sm">Chain Verified</p>
              <p className="text-2xl font-bold text-green-400">100%</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <p className="text-slate-400 text-sm">Last Event</p>
              <p className="text-lg font-bold text-white">2 min ago</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4">
              <p className="text-slate-400 text-sm">Unique Actors</p>
              <p className="text-2xl font-bold text-white">4</p>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search events..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-slate-800 border-slate-700 text-white"
            />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-48 bg-slate-800 border-slate-700 text-white">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Timeline */}
        <div className="space-y-4">
          {filteredEvents.map((event, index) => (
            <Card
              key={event.id}
              className={cn(
                'bg-slate-800/50 border-slate-700 cursor-pointer hover:bg-slate-800 transition-colors',
                selectedEvent?.id === event.id && 'ring-2 ring-blue-500'
              )}
              onClick={() => setSelectedEvent(event)}
            >
              <CardContent className="p-4">
                <div className="flex items-start space-x-4">
                  {/* Timeline indicator */}
                  <div className="flex flex-col items-center">
                    <div className={cn(
                      'w-10 h-10 rounded-full flex items-center justify-center',
                      event.severity === 'critical'
                        ? 'bg-red-500/20 text-red-400'
                        : event.severity === 'warning'
                        ? 'bg-yellow-500/20 text-yellow-400'
                        : 'bg-slate-700 text-slate-400'
                    )}>
                      {getCategoryIcon(event.category)}
                    </div>
                    {index < filteredEvents.length - 1 && (
                      <div className="w-0.5 h-full bg-slate-700 mt-2" />
                    )}
                  </div>

                  {/* Event content */}
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="text-white font-medium">{event.action}</h3>
                        <p className="text-slate-400 text-sm">{event.details}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-slate-300 text-sm">
                          {event.timestamp.toLocaleString()}
                        </p>
                        <Badge variant="outline" className={getSeverityColor(event.severity)}>
                          {event.category}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4 text-sm">
                      <div className="flex items-center space-x-1 text-slate-400">
                        <User className="w-3 h-3" />
                        <span>{event.actor.name}</span>
                        <span className="text-slate-600">({event.actor.role})</span>
                      </div>
                      <div className="flex items-center space-x-1 text-slate-500">
                        <Building2 className="w-3 h-3" />
                        <span>{event.dealName}</span>
                      </div>
                    </div>

                    {/* Hash preview */}
                    <div className="mt-2 flex items-center space-x-2">
                      <Hash className="w-3 h-3 text-slate-600" />
                      <code className="text-slate-600 text-xs font-mono">
                        {event.hash.substring(0, 16)}...
                      </code>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Event Detail Modal */}
        <Dialog open={!!selectedEvent} onOpenChange={() => setSelectedEvent(null)}>
          <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
            {selectedEvent && (
              <>
                <DialogHeader>
                  <DialogTitle className="text-white">{selectedEvent.action}</DialogTitle>
                  <DialogDescription className="text-slate-400">
                    {selectedEvent.details}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-6 mt-4">
                  {/* Event Info */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-slate-400 text-sm">Timestamp</p>
                      <p className="text-white">{selectedEvent.timestamp.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-sm">Category</p>
                      <Badge variant="outline" className={getSeverityColor(selectedEvent.severity)}>
                        {selectedEvent.category}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-slate-400 text-sm">Actor</p>
                      <p className="text-white">{selectedEvent.actor.name}</p>
                      <p className="text-slate-500 text-xs">{selectedEvent.actor.email}</p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-sm">Entity</p>
                      <p className="text-white">{selectedEvent.entityName}</p>
                      <p className="text-slate-500 text-xs">{selectedEvent.entityType}</p>
                    </div>
                  </div>

                  {/* Hash Chain */}
                  <div className="bg-slate-900 rounded-lg p-4">
                    <h4 className="text-white font-medium mb-3 flex items-center">
                      <Lock className="w-4 h-4 mr-2 text-green-400" />
                      Cryptographic Verification
                    </h4>
                    <div className="space-y-3">
                      <div>
                        <p className="text-slate-400 text-xs mb-1">Current Hash (SHA-256)</p>
                        <div className="flex items-center space-x-2">
                          <code className="text-green-400 text-xs font-mono bg-slate-800 p-2 rounded flex-1 overflow-x-auto">
                            {selectedEvent.hash}
                          </code>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(selectedEvent.hash)}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      <div>
                        <p className="text-slate-400 text-xs mb-1">Previous Hash</p>
                        <div className="flex items-center space-x-2">
                          <code className="text-slate-500 text-xs font-mono bg-slate-800 p-2 rounded flex-1 overflow-x-auto">
                            {selectedEvent.previousHash}
                          </code>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(selectedEvent.previousHash)}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Metadata */}
                  <div>
                    <h4 className="text-white font-medium mb-3">Event Metadata</h4>
                    <div className="bg-slate-900 rounded-lg p-4">
                      <pre className="text-slate-300 text-sm overflow-x-auto">
                        {JSON.stringify(selectedEvent.metadata, null, 2)}
                      </pre>
                    </div>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Chain Verification Modal */}
        <Dialog open={showVerification} onOpenChange={setShowVerification}>
          <DialogContent className="bg-slate-800 border-slate-700">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center">
                <CheckCircle2 className="w-5 h-5 mr-2 text-green-400" />
                Chain Verification Complete
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                The audit trail hash chain has been verified
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <CheckCircle2 className="w-8 h-8 text-green-400" />
                  <div>
                    <p className="text-green-300 font-medium">All Hashes Valid</p>
                    <p className="text-green-400/70 text-sm">
                      {AUDIT_EVENTS.length} events verified with no tampering detected
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-700/50 rounded-lg p-3">
                  <p className="text-slate-400 text-sm">First Event</p>
                  <p className="text-white text-sm">
                    {AUDIT_EVENTS[AUDIT_EVENTS.length - 1].timestamp.toLocaleString()}
                  </p>
                </div>
                <div className="bg-slate-700/50 rounded-lg p-3">
                  <p className="text-slate-400 text-sm">Last Event</p>
                  <p className="text-white text-sm">
                    {AUDIT_EVENTS[0].timestamp.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="bg-slate-700/50 rounded-lg p-3">
                <p className="text-slate-400 text-sm mb-1">Chain Root Hash</p>
                <code className="text-blue-400 text-xs font-mono">
                  {AUDIT_EVENTS[0].hash}
                </code>
              </div>

              <Button className="w-full bg-blue-500 hover:bg-blue-600">
                <Download className="w-4 h-4 mr-2" />
                Download Verification Certificate
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

export default ComplianceAudit;
