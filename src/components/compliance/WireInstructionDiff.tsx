import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Shield, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

interface WireChange {
  field: string;
  old: string;
  new: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
}

interface WireInstructionDiffProps {
  recipientName: string;
  changes: WireChange[];
  goldenRecordSource: string;
  currentSubmissionSource: string;
  onApprove: () => void;
  onReject: () => void;
  requiresCallback?: boolean;
}

const severityColors: Record<string, string> = {
  critical: 'bg-destructive text-destructive-foreground',
  high: 'bg-orange-500 text-white',
  medium: 'bg-yellow-500 text-black',
  low: 'bg-muted text-muted-foreground'
};

const fieldLabels: Record<string, string> = {
  account_number: 'Account Number',
  routing_number: 'Routing Number',
  bank_name: 'Bank Name',
  account_holder_name: 'Account Holder',
  swift_code: 'SWIFT Code'
};

export function WireInstructionDiff({
  recipientName,
  changes,
  goldenRecordSource,
  currentSubmissionSource,
  onApprove,
  onReject,
  requiresCallback = false
}: WireInstructionDiffProps) {
  const [callbackVerified, setCallbackVerified] = React.useState(false);
  const hasCriticalChanges = changes.some(c => c.severity === 'critical');

  return (
    <Card className="border-destructive/50 bg-destructive/5">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-destructive/10 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <CardTitle className="text-lg">Wire Instruction Changes Detected</CardTitle>
              <p className="text-sm text-muted-foreground">{recipientName}</p>
            </div>
          </div>
          <Badge variant="destructive">
            {changes.length} Change{changes.length > 1 ? 's' : ''}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Source Comparison Header */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="bg-background/50 rounded-lg p-3">
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Golden Record</p>
            <p className="font-medium">{goldenRecordSource}</p>
          </div>
          <div className="bg-background/50 rounded-lg p-3">
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Current Submission</p>
            <p className="font-medium">{currentSubmissionSource}</p>
          </div>
        </div>

        {/* Changes List */}
        <div className="space-y-2">
          {changes.map((change, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-background rounded-lg p-3"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium">{fieldLabels[change.field] || change.field}</span>
                <Badge className={severityColors[change.severity]}>
                  {change.severity}
                </Badge>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="flex-1 bg-destructive/10 rounded p-2 border border-destructive/20">
                  <p className="text-xs text-muted-foreground mb-1">Previous</p>
                  <p className="font-mono text-destructive line-through">{change.old}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
                <div className="flex-1 bg-green-500/10 rounded p-2 border border-green-500/20">
                  <p className="text-xs text-muted-foreground mb-1">New</p>
                  <p className="font-mono text-green-600">{change.new}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Warning Message */}
        {hasCriticalChanges && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <XCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-destructive">Critical Changes Require Verification</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Account number or routing number changes are high-risk indicators for wire fraud. 
                  A callback verification to the known contact number is required before approval.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Callback Verification Checkbox */}
        {(requiresCallback || hasCriticalChanges) && (
          <div className="flex items-start gap-3 bg-muted/50 rounded-lg p-4">
            <Checkbox
              id="callback-verified"
              checked={callbackVerified}
              onCheckedChange={(checked) => setCallbackVerified(checked === true)}
            />
            <div className="flex-1">
              <label htmlFor="callback-verified" className="font-medium cursor-pointer">
                Callback Verification Completed
              </label>
              <p className="text-sm text-muted-foreground mt-1">
                I confirm that I have called the recipient at their verified phone number 
                and confirmed these wire instruction changes are legitimate.
              </p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 pt-2">
          <Button 
            variant="destructive" 
            className="flex-1"
            onClick={onReject}
          >
            <XCircle className="w-4 h-4 mr-2" />
            Reject Changes
          </Button>
          <Button 
            className="flex-1"
            onClick={onApprove}
            disabled={(requiresCallback || hasCriticalChanges) && !callbackVerified}
          >
            <Shield className="w-4 h-4 mr-2" />
            Approve Changes
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}