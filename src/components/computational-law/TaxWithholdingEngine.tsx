import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { 
  AlertTriangle, CheckCircle2, Globe, FileText, 
  Calculator, Info, RefreshCw 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface TaxDetermination {
  id: string;
  recipient_id: string;
  recipient_name: string;
  withholding_type: string;
  applies: boolean;
  rate: number;
  amount: number;
  determination_reason: string;
  w9_received: boolean;
  treaty_country?: string;
  usrphc_determination?: boolean;
}

interface TaxWithholdingEngineProps {
  dealId: string;
}

const withholdingTypes = [
  { type: 'firpta', label: 'FIRPTA (15%)', description: 'Foreign Investment in Real Property Tax Act' },
  { type: 'federal', label: 'Federal (24%)', description: 'Backup withholding for missing W-9' },
  { type: 'state', label: 'State (varies)', description: 'State-level withholding requirements' },
  { type: 'fica', label: 'FICA (7.65%)', description: 'Social Security and Medicare' },
];

export function TaxWithholdingEngine({ dealId }: TaxWithholdingEngineProps) {
  const [determinations, setDeterminations] = useState<TaxDetermination[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [usrphcStatus, setUsrphcStatus] = useState<'unknown' | 'yes' | 'no'>('unknown');

  useEffect(() => {
    fetchDeterminations();
  }, [dealId]);

  const fetchDeterminations = async () => {
    const { data } = await supabase
      .from('tax_withholding_determinations')
      .select(`
        *,
        recipients:recipient_id(full_name)
      `)
      .eq('deal_id', dealId);

    if (data) {
      setDeterminations(data.map(d => ({
        ...d,
        recipient_name: (d.recipients as any)?.full_name || 'Unknown'
      })));
    }
  };

  const runAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      // Fetch recipients
      const { data: recipients } = await supabase
        .from('recipients')
        .select('id, full_name, net_amount')
        .eq('deal_id', dealId);

      // Fetch KYC data
      const { data: kycData } = await supabase
        .from('kyc_data')
        .select('*')
        .in('recipient_id', (recipients || []).map(r => r.id));

      // Create determinations
      const newDeterminations: any[] = [];
      
      for (const recipient of recipients || []) {
        const kyc = kycData?.find(k => k.recipient_id === recipient.id);
        
        // Check for missing W-9 (backup withholding)
        if (!kyc?.tax_id) {
          newDeterminations.push({
            deal_id: dealId,
            recipient_id: recipient.id,
            withholding_type: 'federal',
            applies: true,
            rate: 0.24,
            amount: Number(recipient.net_amount) * 0.24,
            determination_reason: 'Missing W-9 / Tax ID - backup withholding required',
            w9_received: false
          });
        }

        // Check for FIRPTA (simplified - in production would check citizenship/residency)
        if (kyc?.country && kyc.country !== 'US' && kyc.country !== 'United States') {
          newDeterminations.push({
            deal_id: dealId,
            recipient_id: recipient.id,
            withholding_type: 'firpta',
            applies: usrphcStatus === 'yes',
            rate: 0.15,
            amount: usrphcStatus === 'yes' ? Number(recipient.net_amount) * 0.15 : 0,
            determination_reason: usrphcStatus === 'yes' 
              ? 'Foreign person receiving USRPHC disposition - 15% FIRPTA withholding'
              : 'Foreign person but target is not a USRPHC - no FIRPTA withholding',
            w9_received: false,
            treaty_country: kyc.country,
            usrphc_determination: usrphcStatus === 'yes'
          });
        }
      }

      // Insert determinations
      if (newDeterminations.length > 0) {
        await supabase.from('tax_withholding_determinations').insert(newDeterminations);
      }

      await fetchDeterminations();
      toast.success(`Analyzed ${recipients?.length || 0} recipients`);
    } catch (error: any) {
      toast.error(error.message || 'Analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const totalWithholding = determinations
    .filter(d => d.applies)
    .reduce((sum, d) => sum + d.amount, 0);

  const recipientsWithWithholding = new Set(
    determinations.filter(d => d.applies).map(d => d.recipient_id)
  ).size;

  return (
    <Card className="border border-border">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Tax Withholding Engine
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            FIRPTA, backup withholding, and treaty rate determination
          </p>
        </div>
        <Button onClick={runAnalysis} disabled={isAnalyzing}>
          <RefreshCw className={`h-4 w-4 mr-1 ${isAnalyzing ? 'animate-spin' : ''}`} />
          Run Analysis
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* USRPHC Determination */}
        <div className="p-4 rounded-lg border border-yellow-200 bg-yellow-50">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-medium text-yellow-800">USRPHC Determination Required</h4>
              <p className="text-sm text-yellow-700 mt-1">
                Is the target company a U.S. Real Property Holding Corporation?
              </p>
              <div className="flex gap-3 mt-3">
                <Button 
                  size="sm" 
                  variant={usrphcStatus === 'yes' ? 'default' : 'outline'}
                  onClick={() => setUsrphcStatus('yes')}
                >
                  Yes - USRPHC
                </Button>
                <Button 
                  size="sm" 
                  variant={usrphcStatus === 'no' ? 'default' : 'outline'}
                  onClick={() => setUsrphcStatus('no')}
                >
                  No - Not USRPHC
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-4 rounded-lg bg-muted/50">
            <div className="text-2xl font-bold text-foreground">
              ${totalWithholding.toLocaleString()}
            </div>
            <div className="text-xs text-muted-foreground">Total Withholding</div>
          </div>
          <div className="text-center p-4 rounded-lg bg-muted/50">
            <div className="text-2xl font-bold text-foreground">
              {recipientsWithWithholding}
            </div>
            <div className="text-xs text-muted-foreground">Recipients Affected</div>
          </div>
          <div className="text-center p-4 rounded-lg bg-muted/50">
            <div className="text-2xl font-bold text-foreground">
              {determinations.length}
            </div>
            <div className="text-xs text-muted-foreground">Determinations</div>
          </div>
        </div>

        {/* Withholding Types */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm">Withholding Categories</h4>
          {withholdingTypes.map((wt) => {
            const applicable = determinations.filter(d => d.withholding_type === wt.type && d.applies);
            const total = applicable.reduce((s, d) => s + d.amount, 0);
            
            return (
              <div key={wt.type} className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  {wt.type === 'firpta' ? (
                    <Globe className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <FileText className="h-4 w-4 text-muted-foreground" />
                  )}
                  <div>
                    <div className="font-medium text-sm">{wt.label}</div>
                    <div className="text-xs text-muted-foreground">{wt.description}</div>
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant={applicable.length > 0 ? 'default' : 'outline'}>
                    {applicable.length} recipients
                  </Badge>
                  {total > 0 && (
                    <div className="text-sm font-medium text-muted-foreground mt-1">
                      ${total.toLocaleString()}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Determinations List */}
        {determinations.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium text-sm">Individual Determinations</h4>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {determinations.map((det) => (
                <div 
                  key={det.id} 
                  className={`p-3 rounded-lg border ${
                    det.applies ? 'bg-yellow-50 border-yellow-200' : 'bg-green-50 border-green-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {det.applies ? (
                        <AlertTriangle className="h-4 w-4 text-yellow-600" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                      )}
                      <span className="font-medium text-sm">{det.recipient_name}</span>
                      <Badge variant="outline" className="text-xs">
                        {det.withholding_type.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="text-right">
                      {det.applies && (
                        <div className="font-medium">${det.amount.toLocaleString()}</div>
                      )}
                      <div className="text-xs text-muted-foreground">
                        {(det.rate * 100).toFixed(0)}% rate
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">{det.determination_reason}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
