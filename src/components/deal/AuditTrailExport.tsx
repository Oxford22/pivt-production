/**
 * Audit Trail Export Component
 * 
 * Export modal for audit trail:
 * - Choose format: PDF or JSON
 * - Choose date range: All time, Last 7 days, Last 30 days, Custom
 * - Choose what to include: Full event details, Chain verification, Actor info
 * - Generate and download export
 */

import React, { useState } from 'react';
import {
  FileText,
  Download,
  Loader2,
  CheckCircle,
  FileJson,
  Calendar,
  Shield,
  User,
  Copy,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface AuditTrailExportProps {
  dealId: string;
  dealName: string;
  eventCount: number;
}

type ExportFormat = 'pdf' | 'json';
type DateRange = 'all' | 'last_7_days' | 'last_30_days';

export const AuditTrailExport: React.FC<AuditTrailExportProps> = ({
  dealId,
  dealName,
  eventCount,
}) => {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  
  // Options
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const [includeChainVerification, setIncludeChainVerification] = useState(true);
  const [includeActorInfo, setIncludeActorInfo] = useState(true);

  // Generated export
  const [generatedExport, setGeneratedExport] = useState<{
    url: string;
    content: string;
    format: string;
    eventCount: number;
    hash: string;
    chainVerification: {
      status: string;
      eventsVerified: number;
      chainIntact: boolean;
    };
  } | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    
    try {
      const response = await supabase.functions.invoke('generate-audit-pdf', {
        body: {
          deal_id: dealId,
          format,
          date_range: dateRange,
          include_chain_verification: includeChainVerification,
          include_actor_info: includeActorInfo,
        },
      });

      if (response.error) {
        throw new Error(response.error.message || 'Failed to generate audit export');
      }

      setGeneratedExport({
        url: response.data.export_url,
        content: response.data.export_content,
        format: response.data.format,
        eventCount: response.data.event_count,
        hash: response.data.document_hash,
        chainVerification: response.data.chain_verification,
      });

      setIsOpen(false);
      setIsPreviewOpen(true);

      toast({
        title: 'Audit Export Generated',
        description: `Exported ${response.data.event_count} events as ${format.toUpperCase()}`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate audit export';
      toast({
        title: 'Export Failed',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (generatedExport?.content) {
      const mimeType = generatedExport.format === 'json' ? 'application/json' : 'text/html';
      const extension = generatedExport.format === 'json' ? 'json' : 'html';
      
      const blob = new Blob([generatedExport.content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit_trail_${dealId}.${extension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: 'Downloaded',
        description: 'Audit trail exported successfully',
      });
    }
  };

  const handleCopyHash = () => {
    if (generatedExport?.hash) {
      navigator.clipboard.writeText(generatedExport.hash);
      toast({
        title: 'Copied',
        description: 'Document hash copied to clipboard',
      });
    }
  };

  return (
    <>
      {/* Export Button with Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-800">
            <Download className="w-4 h-4 mr-2" />
            Export Audit Trail
          </Button>
        </DialogTrigger>
        <DialogContent className="bg-slate-900 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">Export Audit Trail</DialogTitle>
            <DialogDescription className="text-slate-400">
              Generate a compliance-ready audit export for {dealName}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Summary */}
            <div className="bg-slate-800 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Deal</span>
                <span className="text-white">{dealName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Total Events</span>
                <span className="text-white">{eventCount}</span>
              </div>
            </div>

            {/* Format Selection */}
            <div className="space-y-2">
              <Label className="text-slate-300">Export Format</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setFormat('pdf')}
                  className={`p-4 rounded-lg border transition-colors ${
                    format === 'pdf'
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-slate-700 bg-slate-800 hover:border-slate-600'
                  }`}
                >
                  <FileText className={`w-6 h-6 mx-auto mb-2 ${format === 'pdf' ? 'text-blue-400' : 'text-slate-400'}`} />
                  <div className={`text-sm font-medium ${format === 'pdf' ? 'text-white' : 'text-slate-300'}`}>PDF</div>
                  <div className="text-xs text-slate-500">Professional report</div>
                </button>
                <button
                  onClick={() => setFormat('json')}
                  className={`p-4 rounded-lg border transition-colors ${
                    format === 'json'
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-slate-700 bg-slate-800 hover:border-slate-600'
                  }`}
                >
                  <FileJson className={`w-6 h-6 mx-auto mb-2 ${format === 'json' ? 'text-blue-400' : 'text-slate-400'}`} />
                  <div className={`text-sm font-medium ${format === 'json' ? 'text-white' : 'text-slate-300'}`}>JSON</div>
                  <div className="text-xs text-slate-500">Machine readable</div>
                </button>
              </div>
            </div>

            {/* Date Range */}
            <div className="space-y-2">
              <Label className="text-slate-300">Date Range</Label>
              <Select value={dateRange} onValueChange={(v) => setDateRange(v as DateRange)}>
                <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="last_7_days">Last 7 Days</SelectItem>
                  <SelectItem value="last_30_days">Last 30 Days</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Include Options */}
            <div className="space-y-3">
              <Label className="text-slate-300">Include in Export</Label>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="chainVerification"
                    checked={includeChainVerification}
                    onCheckedChange={(checked) => setIncludeChainVerification(checked as boolean)}
                  />
                  <Label htmlFor="chainVerification" className="text-sm text-slate-300 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-slate-400" />
                    Chain verification certificate
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="actorInfo"
                    checked={includeActorInfo}
                    onCheckedChange={(checked) => setIncludeActorInfo(checked as boolean)}
                  />
                  <Label htmlFor="actorInfo" className="text-sm text-slate-300 flex items-center gap-2">
                    <User className="w-4 h-4 text-slate-400" />
                    Actor information
                  </Label>
                </div>
              </div>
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
                  <Download className="w-4 h-4 mr-2" />
                  Generate Export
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
              Audit Export Generated
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Preview and download your audit trail export.
            </DialogDescription>
          </DialogHeader>

          {generatedExport && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-slate-800 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-white">
                    {generatedExport.eventCount}
                  </div>
                  <div className="text-sm text-slate-400">Events</div>
                </div>
                <div className="bg-slate-800 rounded-lg p-4 text-center">
                  <Badge className={`${
                    generatedExport.chainVerification.chainIntact
                      ? 'bg-green-500/20 text-green-400 border-green-500/30'
                      : 'bg-red-500/20 text-red-400 border-red-500/30'
                  }`}>
                    {generatedExport.chainVerification.status.toUpperCase()}
                  </Badge>
                  <div className="text-sm text-slate-400 mt-2">Chain Status</div>
                </div>
                <div className="bg-slate-800 rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-white uppercase">
                    {generatedExport.format}
                  </div>
                  <div className="text-sm text-slate-400">Format</div>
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
                  {generatedExport.hash}
                </code>
              </div>

              {/* Preview */}
              <div className="border border-slate-700 rounded-lg overflow-hidden">
                {generatedExport.format === 'json' ? (
                  <pre className="p-4 bg-slate-950 text-slate-300 text-xs overflow-auto max-h-[400px]">
                    {generatedExport.content}
                  </pre>
                ) : (
                  <iframe
                    srcDoc={generatedExport.content}
                    className="w-full h-[400px] bg-white"
                    title="Audit Trail Preview"
                  />
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsPreviewOpen(false)}
              className="border-slate-600 text-slate-300"
            >
              Close
            </Button>
            <Button
              onClick={handleDownload}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Download className="w-4 h-4 mr-2" />
              Download {generatedExport?.format.toUpperCase()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AuditTrailExport;
