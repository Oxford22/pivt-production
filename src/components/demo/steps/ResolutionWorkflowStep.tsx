/**
 * Resolution Workflow Step
 * Step 3: Resolve discrepancies with justification and audit trail
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Clock,
  User,
  Hash,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useDemoStore, type DemoDiscrepancy, getSeverityColor } from '@/lib/demo/demoStore';
import { cn } from '@/lib/utils';

export function ResolutionWorkflowStep() {
  const { discrepancies, resolveDiscrepancy, auditEvents } = useDemoStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedValue, setSelectedValue] = useState<string>('');
  const [justification, setJustification] = useState('');
  const [showAuditAnimation, setShowAuditAnimation] = useState(false);

  const unresolvedDiscrepancies = discrepancies.filter((d) => !d.isResolved);
  const resolvedDiscrepancies = discrepancies.filter((d) => d.isResolved);
  const selectedDiscrepancy = discrepancies.find((d) => d.id === selectedId);

  const handleResolve = () => {
    if (!selectedId || !justification.trim()) return;

    // Show audit animation
    setShowAuditAnimation(true);

    // Resolve after animation
    setTimeout(() => {
      resolveDiscrepancy(selectedId, {
        resolvedValue: selectedValue || String(selectedDiscrepancy?.source1.value),
        justification: justification.trim(),
      });
      
      // Reset form
      setSelectedId(null);
      setSelectedValue('');
      setJustification('');
      setShowAuditAnimation(false);
    }, 1500);
  };

  const getTypeLabel = (type: DemoDiscrepancy['type']) => {
    switch (type) {
      case 'name_mismatch':
        return 'Name Mismatch';
      case 'amount_variance':
        return 'Amount Variance';
      case 'missing_recipient':
        return 'Missing Recipient';
      case 'bank_mismatch':
        return 'Bank Account Mismatch';
      case 'missing_document':
        return 'Missing Document';
    }
  };

  // Recent audit events (last 5)
  const recentAuditEvents = auditEvents.slice(0, 5);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left: Discrepancy List */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">
          Pending Resolution ({unresolvedDiscrepancies.length})
        </h3>
        
        {unresolvedDiscrepancies.length === 0 ? (
          <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-6 text-center">
            <CheckCircle2 className="w-12 h-12 mx-auto text-green-400 mb-3" />
            <h4 className="text-green-300 font-semibold mb-1">All Resolved!</h4>
            <p className="text-green-400/70 text-sm">
              All discrepancies have been addressed
            </p>
          </div>
        ) : (
          unresolvedDiscrepancies.map((discrepancy) => (
            <Card
              key={discrepancy.id}
              className={cn(
                'cursor-pointer transition-all border-l-4',
                selectedId === discrepancy.id
                  ? 'bg-slate-700 border-blue-500 border-slate-500'
                  : 'bg-slate-700/50 border-slate-600 hover:bg-slate-700',
                discrepancy.severity === 'critical' && 'border-l-red-500',
                discrepancy.severity === 'high' && 'border-l-orange-500'
              )}
              onClick={() => {
                setSelectedId(discrepancy.id);
                setSelectedValue('');
                setJustification('');
              }}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-white font-medium">
                    {getTypeLabel(discrepancy.type)}
                  </h4>
                  <Badge
                    variant="secondary"
                    className={getSeverityColor(discrepancy.severity)}
                  >
                    {discrepancy.severity}
                  </Badge>
                </div>
                <p className="text-slate-400 text-sm line-clamp-2">
                  {discrepancy.impactDescription}
                </p>
              </CardContent>
            </Card>
          ))
        )}

        {resolvedDiscrepancies.length > 0 && (
          <>
            <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider mt-6">
              Resolved ({resolvedDiscrepancies.length})
            </h3>
            {resolvedDiscrepancies.map((discrepancy) => (
              <Card
                key={discrepancy.id}
                className="bg-slate-800/30 border-slate-700 border-l-4 border-l-green-500 opacity-60"
              >
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-green-400" />
                    <span className="text-slate-400 text-sm">
                      {getTypeLabel(discrepancy.type)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </>
        )}
      </div>

      {/* Center: Resolution Form */}
      <div className="lg:col-span-1">
        {selectedDiscrepancy ? (
          <Card className="bg-slate-700/50 border-slate-600 sticky top-24">
            <CardHeader>
              <CardTitle className="text-white">Resolve Discrepancy</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Conflicting Values */}
              <div className="space-y-3">
                <Label className="text-slate-400">Select Correct Value</Label>
                <RadioGroup
                  value={selectedValue}
                  onValueChange={setSelectedValue}
                  className="space-y-3"
                >
                  <div className="flex items-center space-x-3 p-3 bg-slate-800/50 rounded-lg">
                    <RadioGroupItem value="source1" id="source1" />
                    <Label htmlFor="source1" className="flex-1 cursor-pointer">
                      <p className="text-slate-400 text-xs">
                        {selectedDiscrepancy.source1.documentType}
                      </p>
                      <p className="text-white font-medium">
                        {typeof selectedDiscrepancy.source1.value === 'number'
                          ? `$${selectedDiscrepancy.source1.value.toLocaleString()}`
                          : selectedDiscrepancy.source1.value}
                      </p>
                    </Label>
                  </div>
                  {selectedDiscrepancy.source2.value !== null && (
                    <div className="flex items-center space-x-3 p-3 bg-slate-800/50 rounded-lg">
                      <RadioGroupItem value="source2" id="source2" />
                      <Label htmlFor="source2" className="flex-1 cursor-pointer">
                        <p className="text-slate-400 text-xs">
                          {selectedDiscrepancy.source2.documentType}
                        </p>
                        <p className="text-white font-medium">
                          {typeof selectedDiscrepancy.source2.value === 'number'
                            ? `$${selectedDiscrepancy.source2.value.toLocaleString()}`
                            : selectedDiscrepancy.source2.value}
                        </p>
                      </Label>
                    </div>
                  )}
                  <div className="flex items-center space-x-3 p-3 bg-slate-800/50 rounded-lg">
                    <RadioGroupItem value="manual" id="manual" />
                    <Label htmlFor="manual" className="cursor-pointer">
                      <p className="text-white">Enter manually</p>
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Justification */}
              <div className="space-y-2">
                <Label className="text-slate-400">Justification (Required)</Label>
                <Textarea
                  placeholder="Explain why this resolution is correct..."
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  className="bg-slate-800 border-slate-600 text-white min-h-[100px]"
                />
                <p className="text-slate-500 text-xs">
                  This will be recorded in the audit trail
                </p>
              </div>

              {/* Suggested Resolution */}
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                <div className="flex items-start space-x-2">
                  <Sparkles className="w-4 h-4 text-blue-400 mt-0.5" />
                  <div>
                    <p className="text-blue-300 text-sm font-medium">Suggested</p>
                    <p className="text-blue-400/80 text-sm">
                      {selectedDiscrepancy.suggestedResolution}
                    </p>
                  </div>
                </div>
              </div>

              {/* Resolve Button */}
              <Button
                onClick={handleResolve}
                disabled={!justification.trim() || showAuditAnimation}
                className="w-full bg-green-500 hover:bg-green-600"
              >
                {showAuditAnimation ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2 animate-pulse" />
                    Recording to Audit Trail...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Resolve & Record
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="bg-slate-700/30 border-slate-600 border-dashed">
            <CardContent className="p-8 text-center">
              <FileText className="w-12 h-12 mx-auto text-slate-500 mb-4" />
              <p className="text-slate-400">
                Select a discrepancy to resolve
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Right: Audit Trail */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">
          Live Audit Trail
        </h3>
        
        <Card className="bg-slate-700/50 border-slate-600">
          <CardContent className="p-4 space-y-4">
            {/* Audit Animation */}
            {showAuditAnimation && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 animate-pulse">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center">
                    <Hash className="w-4 h-4 text-green-400" />
                  </div>
                  <div>
                    <p className="text-green-300 font-medium text-sm">
                      Creating audit entry...
                    </p>
                    <p className="text-green-400/60 text-xs">
                      Generating cryptographic hash
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Recent Events */}
            {recentAuditEvents.map((event, index) => (
              <div
                key={event.id}
                className={cn(
                  'border-l-2 pl-4 py-2',
                  index === 0 && !showAuditAnimation
                    ? 'border-l-green-500'
                    : 'border-l-slate-600'
                )}
              >
                <div className="flex items-center space-x-2 mb-1">
                  <User className="w-3 h-3 text-slate-500" />
                  <span className="text-slate-300 text-sm font-medium">
                    {event.actor}
                  </span>
                  <span className="text-slate-500 text-xs">
                    {new Date(event.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-slate-400 text-sm">{event.action}</p>
                <p className="text-slate-500 text-xs mt-1">{event.details}</p>
                <p className="text-slate-600 text-xs font-mono mt-1">
                  #{event.hash.substring(0, 16)}...
                </p>
              </div>
            ))}

            {recentAuditEvents.length === 0 && !showAuditAnimation && (
              <p className="text-slate-500 text-sm text-center py-4">
                No audit events yet
              </p>
            )}
          </CardContent>
        </Card>

        {/* Audit Info */}
        <div className="bg-slate-800/50 rounded-lg p-4">
          <h4 className="text-slate-300 font-medium mb-2 flex items-center">
            <Hash className="w-4 h-4 mr-2 text-blue-400" />
            Cryptographic Audit Trail
          </h4>
          <p className="text-slate-400 text-sm">
            Every resolution creates an immutable, hash-linked audit entry. 
            This chain can be verified for compliance and legal purposes.
          </p>
        </div>
      </div>
    </div>
  );
}

export default ResolutionWorkflowStep;
