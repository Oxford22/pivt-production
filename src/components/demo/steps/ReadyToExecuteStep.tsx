/**
 * Ready to Execute Step
 * Step 5: Final summary, wire generation, and time savings
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2,
  AlertTriangle,
  Download,
  Send,
  Clock,
  TrendingDown,
  DollarSign,
  Users,
  FileText,
  Shield,
  ArrowRight,
  Sparkles,
  Calendar,
  Zap,
} from 'lucide-react';
import { useDemoStore, formatElapsedTime } from '@/lib/demo/demoStore';
import { cn } from '@/lib/utils';

export function ReadyToExecuteStep() {
  const {
    deal,
    recipients,
    discrepancies,
    documents,
    elapsedTimeSeconds,
    getResolvedCount,
    getUnresolvedCount,
    getVerifiedRecipientCount,
  } = useDemoStore();

  const [isGenerating, setIsGenerating] = useState(false);
  const [wireGenerated, setWireGenerated] = useState(false);

  const resolvedCount = getResolvedCount();
  const unresolvedCount = getUnresolvedCount();
  const verifiedCount = getVerifiedRecipientCount();
  const totalRecipients = recipients.length;

  const allDiscrepanciesResolved = unresolvedCount === 0;
  const allRecipientsVerified = verifiedCount === totalRecipients;
  const isReadyToExecute = allDiscrepanciesResolved; // Simplified for demo

  // Calculate totals
  const totalGross = recipients.reduce((sum, r) => sum + r.grossPayment, 0);
  const totalEscrow = recipients.reduce((sum, r) => sum + r.escrowHoldback, 0);
  const totalTax = recipients.reduce((sum, r) => sum + r.taxWithholding, 0);
  const totalNet = recipients.reduce((sum, r) => sum + r.netPayment, 0);

  // Time comparison
  const traditionalDays = 4; // Average traditional process
  const pivtMinutes = Math.ceil(elapsedTimeSeconds / 60);
  const timeSavedHours = traditionalDays * 8 - (pivtMinutes / 60);
  const timeSavedPercentage = Math.round((timeSavedHours / (traditionalDays * 8)) * 100);

  const handleGenerateWires = async () => {
    setIsGenerating(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setWireGenerated(true);
    setIsGenerating(false);
  };

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <div
        className={cn(
          'rounded-xl p-6 border',
          isReadyToExecute
            ? 'bg-gradient-to-r from-green-500/10 via-emerald-500/10 to-teal-500/10 border-green-500/30'
            : 'bg-gradient-to-r from-yellow-500/10 via-orange-500/10 to-red-500/10 border-yellow-500/30'
        )}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {isReadyToExecute ? (
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-green-400" />
              </div>
            ) : (
              <div className="w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-8 h-8 text-yellow-400" />
              </div>
            )}
            <div>
              <h2 className="text-2xl font-bold text-white">
                {isReadyToExecute ? 'All Checks Passed' : 'Action Required'}
              </h2>
              <p className="text-slate-300">
                {isReadyToExecute
                  ? 'Deal is ready for wire execution'
                  : `${unresolvedCount} discrepancies need resolution`}
              </p>
            </div>
          </div>
          <Button
            size="lg"
            disabled={!isReadyToExecute || isGenerating}
            onClick={handleGenerateWires}
            className={cn(
              'px-8',
              isReadyToExecute
                ? 'bg-green-500 hover:bg-green-600'
                : 'bg-slate-600 cursor-not-allowed'
            )}
          >
            {isGenerating ? (
              <>
                <Zap className="w-5 h-5 mr-2 animate-pulse" />
                Generating...
              </>
            ) : wireGenerated ? (
              <>
                <Download className="w-5 h-5 mr-2" />
                Download Wire Instructions
              </>
            ) : (
              <>
                <Send className="w-5 h-5 mr-2" />
                Generate Wire Instructions
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Checklist */}
      <div className="grid grid-cols-4 gap-4">
        <Card className={cn(
          'border',
          documents.length > 0 ? 'bg-green-500/10 border-green-500/30' : 'bg-slate-700/50 border-slate-600'
        )}>
          <CardContent className="p-4 flex items-center space-x-3">
            {documents.length > 0 ? (
              <CheckCircle2 className="w-6 h-6 text-green-400" />
            ) : (
              <Clock className="w-6 h-6 text-slate-400" />
            )}
            <div>
              <p className="text-white font-medium">Documents</p>
              <p className="text-slate-400 text-sm">{documents.length} processed</p>
            </div>
          </CardContent>
        </Card>

        <Card className={cn(
          'border',
          allDiscrepanciesResolved ? 'bg-green-500/10 border-green-500/30' : 'bg-yellow-500/10 border-yellow-500/30'
        )}>
          <CardContent className="p-4 flex items-center space-x-3">
            {allDiscrepanciesResolved ? (
              <CheckCircle2 className="w-6 h-6 text-green-400" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-yellow-400" />
            )}
            <div>
              <p className="text-white font-medium">Discrepancies</p>
              <p className="text-slate-400 text-sm">{resolvedCount}/{discrepancies.length} resolved</p>
            </div>
          </CardContent>
        </Card>

        <Card className={cn(
          'border',
          verifiedCount > 0 ? 'bg-green-500/10 border-green-500/30' : 'bg-slate-700/50 border-slate-600'
        )}>
          <CardContent className="p-4 flex items-center space-x-3">
            {verifiedCount === totalRecipients ? (
              <CheckCircle2 className="w-6 h-6 text-green-400" />
            ) : (
              <Clock className="w-6 h-6 text-yellow-400" />
            )}
            <div>
              <p className="text-white font-medium">Verification</p>
              <p className="text-slate-400 text-sm">{verifiedCount}/{totalRecipients} verified</p>
            </div>
          </CardContent>
        </Card>

        <Card className={cn(
          'border',
          wireGenerated ? 'bg-green-500/10 border-green-500/30' : 'bg-slate-700/50 border-slate-600'
        )}>
          <CardContent className="p-4 flex items-center space-x-3">
            {wireGenerated ? (
              <CheckCircle2 className="w-6 h-6 text-green-400" />
            ) : (
              <FileText className="w-6 h-6 text-slate-400" />
            )}
            <div>
              <p className="text-white font-medium">Wire Instructions</p>
              <p className="text-slate-400 text-sm">{wireGenerated ? 'Generated' : 'Pending'}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Funds Flow Summary */}
      <Card className="bg-slate-700/50 border-slate-600">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <DollarSign className="w-5 h-5 mr-2 text-green-400" />
            Funds Flow Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-600">
                  <th className="text-left text-slate-400 font-medium py-3 px-4">Recipient</th>
                  <th className="text-right text-slate-400 font-medium py-3 px-4">Gross</th>
                  <th className="text-right text-slate-400 font-medium py-3 px-4">Escrow</th>
                  <th className="text-right text-slate-400 font-medium py-3 px-4">Tax</th>
                  <th className="text-right text-slate-400 font-medium py-3 px-4">Net</th>
                  <th className="text-center text-slate-400 font-medium py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {recipients.slice(0, 8).map((recipient) => {
                  const isVerified =
                    recipient.verificationStatus.identity === 'verified' &&
                    recipient.verificationStatus.bank === 'verified';
                  
                  return (
                    <tr key={recipient.id} className="border-b border-slate-700/50">
                      <td className="py-3 px-4">
                        <p className="text-white font-medium">{recipient.legalName}</p>
                        <p className="text-slate-500 text-xs">{recipient.role}</p>
                      </td>
                      <td className="text-right text-slate-300 py-3 px-4">
                        ${recipient.grossPayment.toLocaleString()}
                      </td>
                      <td className="text-right text-red-400 py-3 px-4">
                        -${recipient.escrowHoldback.toLocaleString()}
                      </td>
                      <td className="text-right text-red-400 py-3 px-4">
                        -${recipient.taxWithholding.toLocaleString()}
                      </td>
                      <td className="text-right text-green-400 font-medium py-3 px-4">
                        ${recipient.netPayment.toLocaleString()}
                      </td>
                      <td className="text-center py-3 px-4">
                        {isVerified ? (
                          <Badge className="bg-green-500/20 text-green-300">Ready</Badge>
                        ) : (
                          <Badge className="bg-yellow-500/20 text-yellow-300">Pending</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {recipients.length > 8 && (
                  <tr>
                    <td colSpan={6} className="text-center py-3 text-slate-500">
                      ... and {recipients.length - 8} more recipients
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-600 bg-slate-800/50">
                  <td className="py-4 px-4 text-white font-bold">TOTAL</td>
                  <td className="text-right text-white font-bold py-4 px-4">
                    ${totalGross.toLocaleString()}
                  </td>
                  <td className="text-right text-red-400 font-bold py-4 px-4">
                    -${totalEscrow.toLocaleString()}
                  </td>
                  <td className="text-right text-red-400 font-bold py-4 px-4">
                    -${totalTax.toLocaleString()}
                  </td>
                  <td className="text-right text-green-400 font-bold py-4 px-4">
                    ${totalNet.toLocaleString()}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Time Savings Comparison */}
      <Card className="bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 border-blue-500/30">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Sparkles className="w-5 h-5 mr-2 text-purple-400" />
            Time Savings Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Traditional Process */}
            <div className="bg-slate-800/50 rounded-xl p-6">
              <h4 className="text-slate-400 text-sm font-medium mb-4">Traditional Process</h4>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Document review</span>
                  <span className="text-slate-300">4-6 hours</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Cross-validation</span>
                  <span className="text-slate-300">2-3 hours</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Discrepancy resolution</span>
                  <span className="text-slate-300">4-8 hours</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Wire preparation</span>
                  <span className="text-slate-300">2-3 hours</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Quality check</span>
                  <span className="text-slate-300">1-2 hours</span>
                </div>
                <div className="border-t border-slate-600 pt-3 mt-3">
                  <div className="flex justify-between">
                    <span className="text-white font-medium">Total</span>
                    <span className="text-red-400 font-bold">3-5 days</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Arrow */}
            <div className="flex items-center justify-center">
              <div className="text-center">
                <TrendingDown className="w-12 h-12 text-green-400 mx-auto mb-2" />
                <p className="text-green-400 font-bold text-2xl">{timeSavedPercentage}%</p>
                <p className="text-slate-400 text-sm">Time Saved</p>
              </div>
            </div>

            {/* With PIVT */}
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-6">
              <h4 className="text-green-400 text-sm font-medium mb-4">With PIVT</h4>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Document upload</span>
                  <span className="text-green-300">2 minutes</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Automated validation</span>
                  <span className="text-green-300">30 seconds</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Discrepancy resolution</span>
                  <span className="text-green-300">15 minutes</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Wire generation</span>
                  <span className="text-green-300">10 seconds</span>
                </div>
                <div className="border-t border-green-500/30 pt-3 mt-3">
                  <div className="flex justify-between">
                    <span className="text-white font-medium">Your Time</span>
                    <span className="text-green-400 font-bold">{formatElapsedTime(elapsedTimeSeconds)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Next Steps */}
      <div className="grid grid-cols-3 gap-4">
        <Button
          variant="outline"
          className="h-auto py-4 border-slate-600 hover:bg-slate-700"
        >
          <div className="text-center">
            <Calendar className="w-6 h-6 mx-auto mb-2 text-blue-400" />
            <p className="text-white font-medium">Schedule a Call</p>
            <p className="text-slate-400 text-xs">Talk to our team</p>
          </div>
        </Button>
        
        <Button
          variant="outline"
          className="h-auto py-4 border-slate-600 hover:bg-slate-700"
        >
          <div className="text-center">
            <FileText className="w-6 h-6 mx-auto mb-2 text-purple-400" />
            <p className="text-white font-medium">Download Summary</p>
            <p className="text-slate-400 text-xs">PDF report of this demo</p>
          </div>
        </Button>
        
        <Button
          className="h-auto py-4 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
        >
          <div className="text-center">
            <Sparkles className="w-6 h-6 mx-auto mb-2" />
            <p className="font-medium">Start Your Pilot</p>
            <p className="text-blue-100 text-xs">Begin with real data</p>
          </div>
        </Button>
      </div>
    </div>
  );
}

export default ReadyToExecuteStep;
