import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { 
  Plus, Trash2, CheckCircle2, FileText, Calculator, 
  ArrowRight, Lock, Unlock, Save, Send 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface LineItem {
  id: string;
  line_number: number;
  category: 'source' | 'deduction' | 'distribution' | 'holdback' | 'fee';
  description: string;
  amount: number;
  formula?: string;
  verified: boolean;
  recipient_id?: string;
  party_id?: string;
}

interface SmartFundsFlowProps {
  dealId: string;
  onApprove?: () => void;
}

const categoryLabels: Record<string, { label: string; color: string }> = {
  source: { label: 'Source of Funds', color: 'bg-green-100 text-green-800' },
  deduction: { label: 'Deduction', color: 'bg-red-100 text-red-800' },
  distribution: { label: 'Distribution', color: 'bg-blue-100 text-blue-800' },
  holdback: { label: 'Holdback', color: 'bg-yellow-100 text-yellow-800' },
  fee: { label: 'Fee', color: 'bg-purple-100 text-purple-800' },
};

export function SmartFundsFlow({ dealId, onApprove }: SmartFundsFlowProps) {
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [status, setStatus] = useState<'draft' | 'review' | 'approved' | 'executed'>('draft');
  const [isLoading, setIsLoading] = useState(false);
  const [fundsFlowId, setFundsFlowId] = useState<string | null>(null);

  useEffect(() => {
    fetchFundsFlow();
  }, [dealId]);

  const fetchFundsFlow = async () => {
    const { data: flow } = await supabase
      .from('smart_funds_flow')
      .select('*')
      .eq('deal_id', dealId)
      .order('version', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (flow) {
      setFundsFlowId(flow.id);
      setStatus(flow.status as any);

      const { data: items } = await supabase
        .from('funds_flow_line_items')
        .select('*')
        .eq('funds_flow_id', flow.id)
        .order('line_number');

      if (items) {
        setLineItems(items.map(i => ({
          ...i,
          category: i.category as LineItem['category']
        })));
      }
    } else {
      // Create default funds flow
      initializeDefaultFlow();
    }
  };

  const initializeDefaultFlow = async () => {
    // Fetch deal data to populate default items
    const { data: deal } = await supabase
      .from('deals')
      .select('*, recipients(id, full_name, net_amount), waterfall_tiers(tier_name, total_amount)')
      .eq('id', dealId)
      .single();

    if (!deal) return;

    const defaultItems: Omit<LineItem, 'id'>[] = [
      { line_number: 1, category: 'source', description: 'Purchase Price', amount: Number(deal.total_consideration) || 0, verified: false },
      { line_number: 2, category: 'holdback', description: 'Escrow Holdback', amount: Number(deal.total_consideration) * (Number(deal.escrow_percentage) / 100) || 0, formula: 'purchase_price * escrow_pct', verified: false },
    ];

    // Add distribution items for recipients
    let lineNum = 3;
    (deal.recipients || []).forEach((r: any) => {
      defaultItems.push({
        line_number: lineNum++,
        category: 'distribution',
        description: `Distribution to ${r.full_name}`,
        amount: Number(r.net_amount) || 0,
        recipient_id: r.id,
        verified: false
      });
    });

    setLineItems(defaultItems.map((item, idx) => ({
      ...item,
      id: `temp-${idx}`
    })));
  };

  const addLineItem = () => {
    const newItem: LineItem = {
      id: `temp-${Date.now()}`,
      line_number: lineItems.length + 1,
      category: 'deduction',
      description: '',
      amount: 0,
      verified: false
    };
    setLineItems([...lineItems, newItem]);
  };

  const updateLineItem = (id: string, updates: Partial<LineItem>) => {
    setLineItems(items => 
      items.map(item => item.id === id ? { ...item, ...updates } : item)
    );
  };

  const removeLineItem = (id: string) => {
    setLineItems(items => items.filter(item => item.id !== id));
  };

  const toggleVerified = (id: string) => {
    setLineItems(items =>
      items.map(item => item.id === id ? { ...item, verified: !item.verified } : item)
    );
  };

  const calculateTotals = () => {
    const sources = lineItems.filter(i => i.category === 'source').reduce((s, i) => s + i.amount, 0);
    const deductions = lineItems.filter(i => ['deduction', 'holdback', 'fee'].includes(i.category)).reduce((s, i) => s + i.amount, 0);
    const distributions = lineItems.filter(i => i.category === 'distribution').reduce((s, i) => s + i.amount, 0);
    const balance = sources - deductions - distributions;
    return { sources, deductions, distributions, balance };
  };

  const saveFundsFlow = async () => {
    setIsLoading(true);
    try {
      const totals = calculateTotals();
      
      // Create or update funds flow record
      let flowId = fundsFlowId;
      if (!flowId) {
        const { data, error } = await supabase
          .from('smart_funds_flow')
          .insert({
            deal_id: dealId,
            status,
            total_consideration: totals.sources,
            net_to_sellers: totals.distributions
          })
          .select()
          .single();
        
        if (error) throw error;
        flowId = data.id;
        setFundsFlowId(flowId);
      } else {
        await supabase
          .from('smart_funds_flow')
          .update({
            status,
            total_consideration: totals.sources,
            net_to_sellers: totals.distributions,
            updated_at: new Date().toISOString()
          })
          .eq('id', flowId);
      }

      // Delete existing line items and re-insert
      await supabase.from('funds_flow_line_items').delete().eq('funds_flow_id', flowId);

      const itemsToInsert = lineItems.map((item, idx) => ({
        funds_flow_id: flowId,
        line_number: idx + 1,
        category: item.category,
        description: item.description,
        amount: item.amount,
        formula: item.formula,
        recipient_id: item.recipient_id,
        party_id: item.party_id,
        verified: item.verified
      }));

      await supabase.from('funds_flow_line_items').insert(itemsToInsert);
      
      toast.success('Funds flow saved successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to save funds flow');
    } finally {
      setIsLoading(false);
    }
  };

  const submitForReview = async () => {
    setStatus('review');
    await saveFundsFlow();
    toast.success('Submitted for review');
  };

  const approveFundsFlow = async () => {
    setStatus('approved');
    await saveFundsFlow();
    toast.success('Funds flow approved');
    onApprove?.();
  };

  const totals = calculateTotals();
  const isBalanced = Math.abs(totals.balance) < 0.01;
  const allVerified = lineItems.every(i => i.verified);

  return (
    <Card className="border border-border">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Smart Funds Flow
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Digital replacement for Excel-based funds flow memorandum
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={status === 'approved' ? 'default' : 'outline'}>
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Badge>
          {status !== 'executed' && (
            <Button size="sm" variant="outline" onClick={saveFundsFlow} disabled={isLoading}>
              <Save className="h-4 w-4 mr-1" />
              Save
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Line Items */}
        <div className="space-y-2">
          {lineItems.map((item, idx) => (
            <div 
              key={item.id} 
              className={`flex items-center gap-3 p-3 rounded-lg border ${
                item.verified ? 'bg-green-50 border-green-200' : 'bg-background border-border'
              }`}
            >
              <span className="text-xs text-muted-foreground w-6">{idx + 1}</span>
              
              <Select 
                value={item.category} 
                onValueChange={(v) => updateLineItem(item.id, { category: v as LineItem['category'] })}
                disabled={status !== 'draft'}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(categoryLabels).map(([key, { label }]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Input
                value={item.description}
                onChange={(e) => updateLineItem(item.id, { description: e.target.value })}
                placeholder="Description"
                className="flex-1"
                disabled={status !== 'draft'}
              />

              <Input
                type="number"
                value={item.amount}
                onChange={(e) => updateLineItem(item.id, { amount: parseFloat(e.target.value) || 0 })}
                className="w-36 text-right"
                disabled={status !== 'draft'}
              />

              <Button
                size="icon"
                variant="ghost"
                onClick={() => toggleVerified(item.id)}
                className={item.verified ? 'text-green-600' : 'text-muted-foreground'}
              >
                {item.verified ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
              </Button>

              {status === 'draft' && (
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => removeLineItem(item.id)}
                  className="text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>

        {status === 'draft' && (
          <Button variant="outline" size="sm" onClick={addLineItem}>
            <Plus className="h-4 w-4 mr-1" />
            Add Line Item
          </Button>
        )}

        <Separator />

        {/* Totals */}
        <div className="grid grid-cols-4 gap-4">
          <div className="text-center p-3 rounded-lg bg-green-50">
            <div className="text-xs text-muted-foreground">Sources</div>
            <div className="text-lg font-bold text-green-700">
              ${totals.sources.toLocaleString()}
            </div>
          </div>
          <div className="text-center p-3 rounded-lg bg-red-50">
            <div className="text-xs text-muted-foreground">Deductions</div>
            <div className="text-lg font-bold text-red-700">
              ${totals.deductions.toLocaleString()}
            </div>
          </div>
          <div className="text-center p-3 rounded-lg bg-blue-50">
            <div className="text-xs text-muted-foreground">Distributions</div>
            <div className="text-lg font-bold text-blue-700">
              ${totals.distributions.toLocaleString()}
            </div>
          </div>
          <div className={`text-center p-3 rounded-lg ${isBalanced ? 'bg-green-100' : 'bg-yellow-100'}`}>
            <div className="text-xs text-muted-foreground">Balance</div>
            <div className={`text-lg font-bold ${isBalanced ? 'text-green-700' : 'text-yellow-700'}`}>
              ${Math.abs(totals.balance).toLocaleString()}
              {!isBalanced && <span className="text-xs ml-1">(Unbalanced)</span>}
            </div>
          </div>
        </div>

        {/* Actions */}
        {status === 'draft' && (
          <div className="flex justify-end gap-2">
            <Button 
              onClick={submitForReview}
              disabled={!isBalanced || isLoading}
            >
              <Send className="h-4 w-4 mr-1" />
              Submit for Review
            </Button>
          </div>
        )}

        {status === 'review' && (
          <div className="flex justify-end gap-2">
            <Button 
              onClick={approveFundsFlow}
              disabled={!allVerified || isLoading}
              className="bg-green-600 hover:bg-green-700"
            >
              <CheckCircle2 className="h-4 w-4 mr-1" />
              Approve Funds Flow
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
