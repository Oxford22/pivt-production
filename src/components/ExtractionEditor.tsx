import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { 
  Save, 
  Plus, 
  Trash2, 
  Building2, 
  DollarSign, 
  Calendar, 
  Users,
  TrendingUp,
  CheckCircle2,
  Sparkles
} from "lucide-react";

interface ExtractedData {
  dealName?: string;
  totalConsideration?: number;
  closingDate?: string;
  parties?: { name: string; role: string; email?: string }[];
  waterfallTiers?: { name: string; type: string; amount: number; description?: string }[];
  recipients?: { name: string; email?: string; amount?: number; percentage?: number; type?: string }[];
  documentType?: string;
  confidence?: number;
}

interface ExtractionEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  originalData: ExtractedData;
  documentName: string;
  onSave: (data: ExtractedData) => void;
}

const PARTY_ROLES = ['buyer', 'seller', 'target', 'advisor', 'creditor', 'shareholder', 'legal_counsel', 'escrow_agent'];
const TIER_TYPES = ['debt', 'preferred_equity', 'common_equity', 'other'];
const DOCUMENT_TYPES = [
  'merger_agreement', 'letter_of_intent', 'cap_table', 'waterfall_schedule',
  'shareholder_agreement', 'stock_purchase_agreement', 'asset_purchase_agreement',
  'term_sheet', 'kyc_document', 'other'
];
const RECIPIENT_TYPES = ['Founder', 'Investor', 'Employee', 'Advisor', 'Institution', 'Trust', 'Other'];

export function ExtractionEditor({ 
  open, 
  onOpenChange, 
  originalData, 
  documentName,
  onSave 
}: ExtractionEditorProps) {
  const [data, setData] = useState<ExtractedData>(() => ({
    ...originalData,
    parties: originalData.parties || [],
    waterfallTiers: originalData.waterfallTiers || [],
    recipients: originalData.recipients || [],
  }));
  const [isSaving, setIsSaving] = useState(false);
  const [correctionNotes, setCorrectionNotes] = useState('');

  const hasChanges = JSON.stringify(data) !== JSON.stringify(originalData);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Save correction for learning if there were changes
      if (hasChanges) {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (user) {
          await supabase.from('extraction_corrections').insert({
            user_id: user.id,
            document_type: data.documentType || 'other',
            original_extraction: originalData as any,
            corrected_extraction: data as any,
            correction_notes: correctionNotes || null
          });
        }
      }

      onSave(data);
      toast.success('Extraction data saved' + (hasChanges ? ' — corrections will improve future extractions' : ''));
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving:', error);
      toast.error('Failed to save changes');
    } finally {
      setIsSaving(false);
    }
  };

  // Party management
  const addParty = () => {
    setData(prev => ({
      ...prev,
      parties: [...(prev.parties || []), { name: '', role: 'shareholder' }]
    }));
  };

  const updateParty = (index: number, field: string, value: string) => {
    setData(prev => ({
      ...prev,
      parties: prev.parties?.map((p, i) => i === index ? { ...p, [field]: value } : p)
    }));
  };

  const removeParty = (index: number) => {
    setData(prev => ({
      ...prev,
      parties: prev.parties?.filter((_, i) => i !== index)
    }));
  };

  // Tier management
  const addTier = () => {
    setData(prev => ({
      ...prev,
      waterfallTiers: [...(prev.waterfallTiers || []), { name: '', type: 'other', amount: 0 }]
    }));
  };

  const updateTier = (index: number, field: string, value: string | number) => {
    setData(prev => ({
      ...prev,
      waterfallTiers: prev.waterfallTiers?.map((t, i) => 
        i === index ? { ...t, [field]: field === 'amount' ? parseFloat(String(value)) || 0 : value } : t
      )
    }));
  };

  const removeTier = (index: number) => {
    setData(prev => ({
      ...prev,
      waterfallTiers: prev.waterfallTiers?.filter((_, i) => i !== index)
    }));
  };

  // Recipient management
  const addRecipient = () => {
    setData(prev => ({
      ...prev,
      recipients: [...(prev.recipients || []), { name: '', type: 'Other' }]
    }));
  };

  const updateRecipient = (index: number, field: string, value: string | number | undefined) => {
    setData(prev => ({
      ...prev,
      recipients: prev.recipients?.map((r, i) => 
        i === index ? { 
          ...r, 
          [field]: ['amount', 'percentage'].includes(field) 
            ? (value ? parseFloat(String(value)) || undefined : undefined)
            : value 
        } : r
      )
    }));
  };

  const removeRecipient = (index: number) => {
    setData(prev => ({
      ...prev,
      recipients: prev.recipients?.filter((_, i) => i !== index)
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-newton-accent" />
            Edit Extracted Data
          </DialogTitle>
          <DialogDescription>
            Correct any extraction errors for "{documentName}". Your corrections help improve future extractions.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-4">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-4 mb-4">
              <TabsTrigger value="basic" className="text-xs">Basic Info</TabsTrigger>
              <TabsTrigger value="parties" className="text-xs">
                Parties ({data.parties?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="waterfall" className="text-xs">
                Waterfall ({data.waterfallTiers?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="recipients" className="text-xs">
                Recipients ({data.recipients?.length || 0})
              </TabsTrigger>
            </TabsList>

            {/* Basic Info Tab */}
            <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    Deal Name
                  </Label>
                  <Input
                    value={data.dealName || ''}
                    onChange={(e) => setData(prev => ({ ...prev, dealName: e.target.value }))}
                    placeholder="Enter deal name"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4" />
                    Total Consideration ($)
                  </Label>
                  <Input
                    type="number"
                    value={data.totalConsideration || ''}
                    onChange={(e) => setData(prev => ({ 
                      ...prev, 
                      totalConsideration: parseFloat(e.target.value) || undefined 
                    }))}
                    placeholder="Enter amount"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Closing Date
                  </Label>
                  <Input
                    type="date"
                    value={data.closingDate || ''}
                    onChange={(e) => setData(prev => ({ ...prev, closingDate: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Document Type</Label>
                  <Select
                    value={data.documentType || 'other'}
                    onValueChange={(v) => setData(prev => ({ ...prev, documentType: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DOCUMENT_TYPES.map(type => (
                        <SelectItem key={type} value={type}>
                          {type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Confidence Score</Label>
                <div className="flex items-center gap-3">
                  <Input
                    type="number"
                    min="0"
                    max="1"
                    step="0.1"
                    value={data.confidence || 0}
                    onChange={(e) => setData(prev => ({ 
                      ...prev, 
                      confidence: Math.min(1, Math.max(0, parseFloat(e.target.value) || 0))
                    }))}
                    className="w-24"
                  />
                  <span className="text-sm text-muted-foreground">
                    {Math.round((data.confidence || 0) * 100)}%
                  </span>
                </div>
              </div>
            </TabsContent>

            {/* Parties Tab */}
            <TabsContent value="parties" className="space-y-4">
              <div className="flex justify-between items-center">
                <Label className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Transaction Parties
                </Label>
                <Button variant="outline" size="sm" onClick={addParty}>
                  <Plus className="w-4 h-4 mr-1" />
                  Add Party
                </Button>
              </div>

              <div className="space-y-3">
                {data.parties?.map((party, idx) => (
                  <div key={idx} className="flex gap-2 items-start p-3 rounded-lg border bg-muted/30">
                    <div className="flex-1 grid grid-cols-3 gap-2">
                      <Input
                        placeholder="Name"
                        value={party.name}
                        onChange={(e) => updateParty(idx, 'name', e.target.value)}
                      />
                      <Select
                        value={party.role}
                        onValueChange={(v) => updateParty(idx, 'role', v)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PARTY_ROLES.map(role => (
                            <SelectItem key={role} value={role}>
                              {role.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        placeholder="Email (optional)"
                        value={party.email || ''}
                        onChange={(e) => updateParty(idx, 'email', e.target.value)}
                      />
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => removeParty(idx)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                ))}
                {(!data.parties || data.parties.length === 0) && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No parties added. Click "Add Party" to add transaction participants.
                  </p>
                )}
              </div>
            </TabsContent>

            {/* Waterfall Tab */}
            <TabsContent value="waterfall" className="space-y-4">
              <div className="flex justify-between items-center">
                <Label className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Waterfall Tiers (in priority order)
                </Label>
                <Button variant="outline" size="sm" onClick={addTier}>
                  <Plus className="w-4 h-4 mr-1" />
                  Add Tier
                </Button>
              </div>

              <div className="space-y-3">
                {data.waterfallTiers?.map((tier, idx) => (
                  <div key={idx} className="flex gap-2 items-start p-3 rounded-lg border bg-muted/30">
                    <Badge variant="secondary" className="shrink-0 mt-2">
                      #{idx + 1}
                    </Badge>
                    <div className="flex-1 grid grid-cols-4 gap-2">
                      <Input
                        placeholder="Tier name"
                        value={tier.name}
                        onChange={(e) => updateTier(idx, 'name', e.target.value)}
                      />
                      <Select
                        value={tier.type}
                        onValueChange={(v) => updateTier(idx, 'type', v)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TIER_TYPES.map(type => (
                            <SelectItem key={type} value={type}>
                              {type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        type="number"
                        placeholder="Amount ($)"
                        value={tier.amount || ''}
                        onChange={(e) => updateTier(idx, 'amount', e.target.value)}
                      />
                      <Input
                        placeholder="Description"
                        value={tier.description || ''}
                        onChange={(e) => updateTier(idx, 'description', e.target.value)}
                      />
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => removeTier(idx)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                ))}
                {(!data.waterfallTiers || data.waterfallTiers.length === 0) && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No waterfall tiers. Click "Add Tier" to define payment priority.
                  </p>
                )}
              </div>
            </TabsContent>

            {/* Recipients Tab */}
            <TabsContent value="recipients" className="space-y-4">
              <div className="flex justify-between items-center">
                <Label className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Payment Recipients
                </Label>
                <Button variant="outline" size="sm" onClick={addRecipient}>
                  <Plus className="w-4 h-4 mr-1" />
                  Add Recipient
                </Button>
              </div>

              <div className="space-y-3">
                {data.recipients?.map((recipient, idx) => (
                  <div key={idx} className="flex gap-2 items-start p-3 rounded-lg border bg-muted/30">
                    <div className="flex-1 grid grid-cols-5 gap-2">
                      <Input
                        placeholder="Name"
                        value={recipient.name}
                        onChange={(e) => updateRecipient(idx, 'name', e.target.value)}
                      />
                      <Input
                        placeholder="Email"
                        value={recipient.email || ''}
                        onChange={(e) => updateRecipient(idx, 'email', e.target.value)}
                      />
                      <Input
                        type="number"
                        placeholder="Amount ($)"
                        value={recipient.amount || ''}
                        onChange={(e) => updateRecipient(idx, 'amount', e.target.value)}
                      />
                      <Input
                        type="number"
                        placeholder="% ownership"
                        value={recipient.percentage || ''}
                        onChange={(e) => updateRecipient(idx, 'percentage', e.target.value)}
                      />
                      <Select
                        value={recipient.type || 'Other'}
                        onValueChange={(v) => updateRecipient(idx, 'type', v)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {RECIPIENT_TYPES.map(type => (
                            <SelectItem key={type} value={type}>{type}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => removeRecipient(idx)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                ))}
                {(!data.recipients || data.recipients.length === 0) && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No recipients. Click "Add Recipient" to add shareholders.
                  </p>
                )}
              </div>
            </TabsContent>
          </Tabs>

          {/* Correction Notes */}
          {hasChanges && (
            <div className="mt-6 p-4 rounded-lg border border-newton-accent/30 bg-newton-accent/5">
              <Label className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="w-4 h-4 text-newton-accent" />
                What did you correct? (Optional)
              </Label>
              <Textarea
                placeholder="e.g., 'Fixed purchase price from $50M to $55M', 'Added missing shareholder'"
                value={correctionNotes}
                onChange={(e) => setCorrectionNotes(e.target.value)}
                className="resize-none"
                rows={2}
              />
              <p className="text-xs text-muted-foreground mt-2">
                Your corrections will be used to improve extraction accuracy for similar documents.
              </p>
            </div>
          )}
        </ScrollArea>

        <div className="flex justify-between items-center pt-4 border-t">
          <div>
            {hasChanges && (
              <Badge variant="secondary" className="text-newton-accent">
                Unsaved changes
              </Badge>
            )}
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSave}
              disabled={isSaving}
              className="bg-newton-accent hover:bg-newton-accent/90 text-newton-accent-foreground"
            >
              {isSaving ? (
                <>Saving...</>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save {hasChanges ? '& Learn' : ''}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
