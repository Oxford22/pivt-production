import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { 
  ArrowLeft, 
  Upload, 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  Download,
  X,
  Edit2,
  Save,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Deal {
  id: string;
  name: string;
  amount: number | null;
  status: string;
  issues_count: number;
  resolved_count: number;
  recipients_count: number;
  wire_pdf_url: string | null;
  paid: boolean;
}

interface Document {
  id: string;
  document_type: string;
  filename: string;
  processing_status: string;
  recipients_found: number;
  error_message: string | null;
}

interface Recipient {
  id: string;
  name: string;
  ownership_percentage: number | null;
  payout_amount: number | null;
  bank_name: string | null;
  has_bank_details: boolean;
}

interface Issue {
  id: string;
  type: string;
  severity: string;
  title: string;
  description: string;
  field_name: string | null;
  value_cap_table: string | null;
  value_payout: string | null;
  variance_amount: number | null;
  variance_percentage: number | null;
  status: string;
  recipient_id: string | null;
}

export default function SMBDealDetail() {
  const { dealId } = useParams<{ dealId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [deal, setDeal] = useState<Deal | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [dealName, setDealName] = useState('');
  const [generatingPdf, setGeneratingPdf] = useState(false);
  
  // Bank details modal
  const [bankModal, setBankModal] = useState<{open: boolean; issueId: string; recipientName: string} | null>(null);
  const [bankDetails, setBankDetails] = useState({
    bank_name: '',
    routing_number: '',
    account_number: '',
    account_type: 'checking'
  });

  const loadData = useCallback(async () => {
    if (!dealId) return;
    
    try {
      // Mock data - SMB tables don't exist
      setDeal({
        id: dealId,
        name: 'Demo Deal',
        amount: 1000000,
        status: 'draft',
        issues_count: 0,
        resolved_count: 0,
        recipients_count: 0,
        wire_pdf_url: null,
        paid: false
      });
      setDealName('Demo Deal');
      setDocuments([]);
      setRecipients([]);
      setIssues([]);

    } catch (error) {
      console.error('Error loading deal:', error);
      toast({
        title: 'Error',
        description: 'Failed to load deal details',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }, [dealId, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleFileUpload(documentType: 'cap_table' | 'payout_schedule', file: File) {
    if (!dealId) return;
    setUploading(documentType);

    try {
      // Upload to storage
      const storagePath = `${dealId}/${documentType}_${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from('smb-deal-documents')
        .upload(storagePath, file);

      if (uploadError) throw uploadError;

      // Check if document already exists for this type
      const existingDoc = documents.find(d => d.document_type === documentType);
      
      // Mock document handling - table doesn't exist
      toast({
        title: 'Demo Mode',
        description: 'Document upload is in demo mode. SMB tables not configured.',
      });

      // Reload data
      await loadData();

    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: 'Upload failed',
        description: 'Please try again',
        variant: 'destructive'
      });
    } finally {
      setUploading(null);
    }
  }

  async function resolveIssue(issueId: string, choice: 'cap_table' | 'payout' | 'manual', value?: string) {
    try {
      const issue = issues.find(i => i.id === issueId);
      if (!issue) return;

      let resolutionValue = value;
      if (choice === 'cap_table') {
        resolutionValue = issue.value_cap_table || '';
      } else if (choice === 'payout') {
        resolutionValue = issue.value_payout || '';
      }

      await supabase.functions.invoke('smb-resolve-issue', {
        body: { 
          issue_id: issueId, 
          resolution_choice: choice, 
          resolution_value: resolutionValue 
        }
      });

      toast({
        title: 'Issue resolved',
        description: 'The issue has been marked as resolved'
      });

      await loadData();

    } catch (error) {
      console.error('Error resolving issue:', error);
      toast({
        title: 'Error',
        description: 'Failed to resolve issue',
        variant: 'destructive'
      });
    }
  }

  async function resolveBankDetails() {
    if (!bankModal) return;

    try {
      await supabase.functions.invoke('smb-resolve-issue', {
        body: { 
          issue_id: bankModal.issueId, 
          resolution_choice: 'manual', 
          resolution_value: JSON.stringify(bankDetails)
        }
      });

      toast({
        title: 'Bank details added',
        description: 'The recipient now has bank information'
      });

      setBankModal(null);
      setBankDetails({ bank_name: '', routing_number: '', account_number: '', account_type: 'checking' });
      await loadData();

    } catch (error) {
      console.error('Error adding bank details:', error);
      toast({
        title: 'Error',
        description: 'Failed to add bank details',
        variant: 'destructive'
      });
    }
  }

  async function saveDealName() {
    if (!dealId) return;

    try {
      // Mock update - table doesn't exist
      setDeal(prev => prev ? { ...prev, name: dealName } : null);
      setEditingName(false);
      toast({ title: 'Deal name updated' });
    } catch (error) {
      console.error('Error updating name:', error);
    }
  }

  async function generateWirePdf() {
    if (!dealId) return;
    setGeneratingPdf(true);

    try {
      const { data, error } = await supabase.functions.invoke('smb-generate-wire-pdf', {
        body: { deal_id: dealId }
      });

      if (error) throw error;

      toast({
        title: 'Wire PDF generated',
        description: 'Your wire instructions are ready to download'
      });

      await loadData();

    } catch (error: any) {
      console.error('Error generating PDF:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to generate wire PDF',
        variant: 'destructive'
      });
    } finally {
      setGeneratingPdf(false);
    }
  }

  function formatCurrency(amount: number | null) {
    if (!amount) return '-';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  }

  function getDocumentStatus(type: string) {
    const doc = documents.find(d => d.document_type === type);
    if (!doc) return null;
    return doc;
  }

  const capTableDoc = getDocumentStatus('cap_table');
  const payoutDoc = getDocumentStatus('payout_schedule');
  const openIssues = issues.filter(i => i.status === 'open');
  const criticalIssues = openIssues.filter(i => i.severity === 'critical');
  const canGeneratePdf = deal?.status === 'ready' && criticalIssues.length === 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p>Deal not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/smb/dashboard')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            {editingName ? (
              <div className="flex items-center gap-2">
                <Input 
                  value={dealName} 
                  onChange={(e) => setDealName(e.target.value)}
                  className="w-64"
                />
                <Button size="sm" onClick={saveDealName}>
                  <Save className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditingName(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold">{deal.name}</h1>
                <Button size="sm" variant="ghost" onClick={() => setEditingName(true)}>
                  <Edit2 className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Document Upload Section */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Cap Table Upload */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Cap Table
              </CardTitle>
            </CardHeader>
            <CardContent>
              {capTableDoc ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{capTableDoc.filename}</span>
                    {capTableDoc.processing_status === 'complete' && (
                      <Badge variant="default" className="bg-green-100 text-green-700">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        {capTableDoc.recipients_found} recipients
                      </Badge>
                    )}
                    {capTableDoc.processing_status === 'processing' && (
                      <Badge variant="secondary">
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        Processing
                      </Badge>
                    )}
                    {capTableDoc.processing_status === 'failed' && (
                      <Badge variant="destructive">
                        <AlertCircle className="h-3 w-3 mr-1" />
                        Failed
                      </Badge>
                    )}
                  </div>
                  {capTableDoc.error_message && (
                    <p className="text-sm text-red-600">{capTableDoc.error_message}</p>
                  )}
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      className="hidden"
                      accept=".xlsx,.xls,.csv,.pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload('cap_table', file);
                      }}
                      disabled={uploading === 'cap_table'}
                    />
                    <Button variant="outline" size="sm" className="w-full" disabled={uploading === 'cap_table'}>
                      {uploading === 'cap_table' ? (
                        <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Uploading...</>
                      ) : (
                        'Replace File'
                      )}
                    </Button>
                  </label>
                </div>
              ) : (
                <label className="cursor-pointer">
                  <input
                    type="file"
                    className="hidden"
                    accept=".xlsx,.xls,.csv,.pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload('cap_table', file);
                    }}
                    disabled={uploading === 'cap_table'}
                  />
                  <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
                    {uploading === 'cap_table' ? (
                      <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin text-blue-600" />
                    ) : (
                      <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    )}
                    <p className="text-sm text-gray-600">
                      {uploading === 'cap_table' ? 'Uploading...' : 'Drop cap table here or click to upload'}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">Excel, CSV, or PDF</p>
                  </div>
                </label>
              )}
            </CardContent>
          </Card>

          {/* Payout Schedule Upload */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Payout Schedule
              </CardTitle>
            </CardHeader>
            <CardContent>
              {payoutDoc ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{payoutDoc.filename}</span>
                    {payoutDoc.processing_status === 'complete' && (
                      <Badge variant="default" className="bg-green-100 text-green-700">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        {payoutDoc.recipients_found} recipients
                      </Badge>
                    )}
                    {payoutDoc.processing_status === 'processing' && (
                      <Badge variant="secondary">
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        Processing
                      </Badge>
                    )}
                    {payoutDoc.processing_status === 'failed' && (
                      <Badge variant="destructive">
                        <AlertCircle className="h-3 w-3 mr-1" />
                        Failed
                      </Badge>
                    )}
                  </div>
                  {payoutDoc.error_message && (
                    <p className="text-sm text-red-600">{payoutDoc.error_message}</p>
                  )}
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      className="hidden"
                      accept=".xlsx,.xls,.csv,.pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload('payout_schedule', file);
                      }}
                      disabled={uploading === 'payout_schedule'}
                    />
                    <Button variant="outline" size="sm" className="w-full" disabled={uploading === 'payout_schedule'}>
                      {uploading === 'payout_schedule' ? (
                        <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Uploading...</>
                      ) : (
                        'Replace File'
                      )}
                    </Button>
                  </label>
                </div>
              ) : (
                <label className="cursor-pointer">
                  <input
                    type="file"
                    className="hidden"
                    accept=".xlsx,.xls,.csv,.pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload('payout_schedule', file);
                    }}
                    disabled={uploading === 'payout_schedule'}
                  />
                  <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
                    {uploading === 'payout_schedule' ? (
                      <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin text-blue-600" />
                    ) : (
                      <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    )}
                    <p className="text-sm text-gray-600">
                      {uploading === 'payout_schedule' ? 'Uploading...' : 'Drop payout schedule here or click to upload'}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">Excel, CSV, or PDF</p>
                  </div>
                </label>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Issues Section */}
        {openIssues.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Issues Found ({openIssues.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {openIssues.map((issue) => (
                <div 
                  key={issue.id} 
                  className={`border rounded-lg p-4 ${
                    issue.severity === 'critical' ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {issue.severity === 'critical' ? (
                        <Badge variant="destructive">Critical</Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-amber-100 text-amber-700">Warning</Badge>
                      )}
                      <span className="font-semibold">{issue.title}</span>
                    </div>
                  </div>
                  <p className="text-sm text-gray-700 mb-3">{issue.description}</p>
                  
                  {issue.type === 'name_mismatch' && (
                    <div className="space-y-2 mb-3">
                      <div className="text-sm">
                        <span className="text-gray-500">Cap Table:</span> <span className="font-medium">"{issue.value_cap_table}"</span>
                      </div>
                      <div className="text-sm">
                        <span className="text-gray-500">Payout Schedule:</span> <span className="font-medium">"{issue.value_payout}"</span>
                      </div>
                    </div>
                  )}

                  {issue.type === 'amount_variance' && (
                    <div className="space-y-2 mb-3">
                      <div className="text-sm">
                        <span className="text-gray-500">Cap Table:</span> <span className="font-medium">{formatCurrency(parseFloat(issue.value_cap_table || '0'))}</span>
                      </div>
                      <div className="text-sm">
                        <span className="text-gray-500">Payout Schedule:</span> <span className="font-medium">{formatCurrency(parseFloat(issue.value_payout || '0'))}</span>
                      </div>
                      <div className="text-sm text-gray-500">
                        Difference: {formatCurrency(issue.variance_amount)} ({issue.variance_percentage?.toFixed(2)}%)
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2">
                    {issue.type === 'name_mismatch' && (
                      <>
                        <Button size="sm" onClick={() => resolveIssue(issue.id, 'cap_table')}>
                          Use "{issue.value_cap_table}"
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => resolveIssue(issue.id, 'payout')}>
                          Use "{issue.value_payout}"
                        </Button>
                      </>
                    )}
                    {issue.type === 'amount_variance' && (
                      <>
                        <Button size="sm" onClick={() => resolveIssue(issue.id, 'cap_table')}>
                          Use {formatCurrency(parseFloat(issue.value_cap_table || '0'))}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => resolveIssue(issue.id, 'payout')}>
                          Use {formatCurrency(parseFloat(issue.value_payout || '0'))}
                        </Button>
                      </>
                    )}
                    {issue.type === 'missing_bank_details' && (
                      <Button 
                        size="sm" 
                        onClick={() => setBankModal({ 
                          open: true, 
                          issueId: issue.id,
                          recipientName: recipients.find(r => r.id === issue.recipient_id)?.name || 'Recipient'
                        })}
                      >
                        Add Bank Details
                      </Button>
                    )}
                    {(issue.type === 'missing_in_cap_table' || issue.type === 'missing_in_payout') && (
                      <Button size="sm" variant="outline" onClick={() => resolveIssue(issue.id, 'manual', 'acknowledged')}>
                        Acknowledge
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* All Issues Resolved */}
        {openIssues.length === 0 && recipients.length > 0 && (
          <Card className="border-green-200 bg-green-50">
            <CardContent className="py-6">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-8 w-8 text-green-600" />
                <div>
                  <h3 className="font-semibold text-green-900">All Issues Resolved</h3>
                  <p className="text-sm text-green-700">
                    Great! All discrepancies have been resolved. Your wire instructions are ready to download.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recipients Table */}
        {recipients.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Recipients ({recipients.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4 font-medium">Name</th>
                      <th className="text-right py-3 px-4 font-medium">Ownership</th>
                      <th className="text-right py-3 px-4 font-medium">Amount</th>
                      <th className="text-left py-3 px-4 font-medium">Bank</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recipients.map((recipient) => (
                      <tr key={recipient.id} className="border-b">
                        <td className="py-3 px-4">{recipient.name}</td>
                        <td className="py-3 px-4 text-right">
                          {recipient.ownership_percentage ? `${recipient.ownership_percentage.toFixed(2)}%` : '-'}
                        </td>
                        <td className="py-3 px-4 text-right">{formatCurrency(recipient.payout_amount)}</td>
                        <td className="py-3 px-4">
                          {recipient.has_bank_details ? (
                            <span className="flex items-center gap-1 text-green-600">
                              <CheckCircle className="h-4 w-4" />
                              {recipient.bank_name || 'Verified'}
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-amber-600">
                              <AlertTriangle className="h-4 w-4" />
                              Missing
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Download Section */}
        <Card>
          <CardContent className="py-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Wire Instructions PDF</h3>
                <p className="text-sm text-gray-600">
                  {canGeneratePdf 
                    ? `${recipients.length} recipients · ${formatCurrency(recipients.reduce((sum, r) => sum + (r.payout_amount || 0), 0))} total`
                    : criticalIssues.length > 0 
                      ? `Resolve ${criticalIssues.length} critical issue(s) before downloading`
                      : 'Upload both documents to generate wire instructions'
                  }
                </p>
              </div>
              <div className="flex gap-2">
                {deal.wire_pdf_url && (
                  <Button variant="outline" asChild>
                    <a href={deal.wire_pdf_url} download>
                      <Download className="h-4 w-4 mr-2" />
                      Download PDF
                    </a>
                  </Button>
                )}
                <Button 
                  disabled={!canGeneratePdf || generatingPdf}
                  onClick={generateWirePdf}
                >
                  {generatingPdf ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Generating...</>
                  ) : (
                    <><Download className="h-4 w-4 mr-2" />Generate Wire PDF</>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Bank Details Modal */}
      <Dialog open={bankModal?.open || false} onOpenChange={() => setBankModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Bank Details for {bankModal?.recipientName}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="bank_name">Bank Name *</Label>
              <Input
                id="bank_name"
                value={bankDetails.bank_name}
                onChange={(e) => setBankDetails({ ...bankDetails, bank_name: e.target.value })}
                placeholder="Chase Bank"
              />
            </div>
            <div>
              <Label htmlFor="routing_number">Routing Number *</Label>
              <Input
                id="routing_number"
                value={bankDetails.routing_number}
                onChange={(e) => setBankDetails({ ...bankDetails, routing_number: e.target.value })}
                placeholder="021000021"
              />
            </div>
            <div>
              <Label htmlFor="account_number">Account Number *</Label>
              <Input
                id="account_number"
                value={bankDetails.account_number}
                onChange={(e) => setBankDetails({ ...bankDetails, account_number: e.target.value })}
                placeholder="123456789"
                type="password"
              />
            </div>
            <div>
              <Label>Account Type</Label>
              <div className="flex gap-4 mt-2">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="account_type"
                    value="checking"
                    checked={bankDetails.account_type === 'checking'}
                    onChange={(e) => setBankDetails({ ...bankDetails, account_type: e.target.value })}
                  />
                  Checking
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="account_type"
                    value="savings"
                    checked={bankDetails.account_type === 'savings'}
                    onChange={(e) => setBankDetails({ ...bankDetails, account_type: e.target.value })}
                  />
                  Savings
                </label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBankModal(null)}>Cancel</Button>
            <Button 
              onClick={resolveBankDetails}
              disabled={!bankDetails.bank_name || !bankDetails.routing_number || !bankDetails.account_number}
            >
              Save Bank Details
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
