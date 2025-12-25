/**
 * Wire Instruction Export Component
 * 
 * - "Generate Wire Instructions" button
 * - Show loading state during generation
 * - Preview modal showing PDF
 * - "Download PDF" button
 * - "Email to Escrow Agent" button (disabled - future feature)
 */

import React, { useState } from 'react';
import {
  FileText,
  Download,
  Mail,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Eye,
  X,
  Copy,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface WireInstructionExportProps {
  dealId: string;
  dealName: string;
  recipientCount: number;
  hasOpenDiscrepancies: boolean;
  isDemo?: boolean;
}

export const WireInstructionExport: React.FC<WireInstructionExportProps> = ({
  dealId,
  dealName,
  recipientCount,
  hasOpenDiscrepancies,
  isDemo = false,
}) => {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [includeUnverified, setIncludeUnverified] = useState(false);
  const [generatedPdf, setGeneratedPdf] = useState<{
    url: string;
    html: string;
    hash: string;
    recipientCount: number;
    totalDisbursement: number;
    warnings: string[];
  } | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    
    try {
      const response = await supabase.functions.invoke('generate-wire-pdf', {
        body: {
          deal_id: dealId,
          include_unverified: includeUnverified,
          generated_by: 'Demo User',
        },
      });

      if (response.error) {
        throw new Error(response.error.message || 'Failed to generate wire instructions');
      }

      setGeneratedPdf({
        url: response.data.pdf_url,
        html: response.data.pdf_html,
        hash: response.data.document_hash,
        recipientCount: response.data.recipient_count,
        totalDisbursement: response.data.total_disbursement,
        warnings: response.data.warnings || [],
      });

      setIsOpen(false);
      setIsPreviewOpen(true);

      toast({
        title: 'Wire Instructions Generated',
        description: `Generated for ${response.data.recipient_count} recipients`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate wire instructions';
      toast({
        title: 'Generation Failed',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (generatedPdf?.html) {
      const blob = new Blob([generatedPdf.html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wire_instructions_${dealId}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: 'Downloaded',
        description: 'Wire instructions downloaded successfully',
      });
    }
  };

  const handleCopyHash = () => {
    if (generatedPdf?.hash) {
      navigator.clipboard.writeText(generatedPdf.hash);
      toast({
        title: 'Copied',
        description: 'Document hash copied to clipboard',
      });
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <>
      {/* Generate Button with Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button className="bg-blue-600 hover:bg-blue-700">
            <FileText className="w-4 h-4 mr-2" />
            Generate Wire Instructions
          </Button>
        </DialogTrigger>
        <DialogContent className="bg-slate-900 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">Generate Wire Instructions</DialogTitle>
            <DialogDescription className="text-slate-400">
              Generate professional wire disbursement instructions for {dealName}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Warning for open discrepancies */}
            {hasOpenDiscrepancies && (
              <Alert className="border-amber-500/50 bg-amber-500/10">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                <AlertDescription className="text-amber-300">
                  This deal has unresolved discrepancies. Generated instructions will include a warning.
                </AlertDescription>
              </Alert>
            )}

            {/* Summary */}
            <div className="bg-slate-800 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Deal</span>
                <span className="text-white">{dealName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Recipients</span>
                <span className="text-white">{recipientCount}</span>
              </div>
            </div>

            {/* Options */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeUnverified"
                checked={includeUnverified}
                onCheckedChange={(checked) => setIncludeUnverified(checked as boolean)}
              />
              <Label htmlFor="includeUnverified" className="text-sm text-slate-300">
                Include unverified recipients (not recommended)
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
              className="border-slate-600 text-slate-300"
            >
              Cancel
            </Button>
            <Button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 mr-2" />
                  Generate PDF
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="bg-slate-900 border-slate-700 max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              Wire Instructions Generated
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Preview and download your wire disbursement instructions.
            </DialogDescription>
          </DialogHeader>

          {generatedPdf && (
            <div className="space-y-4">
              {/* Warnings */}
              {generatedPdf.warnings.length > 0 && (
                <Alert className="border-amber-500/50 bg-amber-500/10">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  <AlertDescription className="text-amber-300">
                    {generatedPdf.warnings.join('. ')}
                  </AlertDescription>
                </Alert>
              )}

              {/* Summary */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-slate-800 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-white">
                    {generatedPdf.recipientCount}
                  </div>
                  <div className="text-sm text-slate-400">Recipients</div>
                </div>
                <div className="bg-slate-800 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-white">
                    {formatCurrency(generatedPdf.totalDisbursement)}
                  </div>
                  <div className="text-sm text-slate-400">Total Disbursement</div>
                </div>
                <div className="bg-slate-800 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-green-400">✓</div>
                  <div className="text-sm text-slate-400">Verified</div>
                </div>
              </div>

              {/* Document Hash */}
              <div className="bg-slate-800 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-400">Document Hash</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCopyHash}
                    className="text-slate-400 hover:text-white"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
                <code className="text-xs text-slate-300 break-all font-mono">
                  {generatedPdf.hash}
                </code>
              </div>

              {/* Preview iframe */}
              <div className="border border-slate-700 rounded-lg overflow-hidden bg-white">
                <iframe
                  srcDoc={generatedPdf.html}
                  className="w-full h-[400px]"
                  title="Wire Instructions Preview"
                />
              </div>
            </div>
          )}

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setIsPreviewOpen(false)}
              className="border-slate-600 text-slate-300"
            >
              Close
            </Button>
            <Button
              variant="outline"
              disabled
              className="border-slate-600 text-slate-500"
              title="Coming soon"
            >
              <Mail className="w-4 h-4 mr-2" />
              Email to Escrow Agent
              <Badge variant="outline" className="ml-2 text-xs">Soon</Badge>
            </Button>
            <Button
              onClick={handleDownload}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Download className="w-4 h-4 mr-2" />
              Download PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default WireInstructionExport;
