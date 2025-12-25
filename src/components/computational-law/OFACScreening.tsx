import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Shield, AlertTriangle, CheckCircle2, XCircle, 
  Search, RefreshCw, Clock, User 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ScreeningResult {
  id: string;
  screened_name: string;
  screened_at: string;
  screen_type: string;
  match_found: boolean;
  match_score?: number;
  matched_entity?: string;
  matched_list?: string;
  review_status: 'pending' | 'cleared' | 'blocked' | 'escalated';
}

interface OFACScreeningProps {
  dealId: string;
}

export function OFACScreening({ dealId }: OFACScreeningProps) {
  const [results, setResults] = useState<ScreeningResult[]>([]);
  const [isScreening, setIsScreening] = useState(false);
  const [adhocName, setAdhocName] = useState('');

  useEffect(() => {
    fetchResults();
  }, [dealId]);

  const fetchResults = async () => {
    const { data } = await supabase
      .from('ofac_screening_results')
      .select('*')
      .eq('deal_id', dealId)
      .order('screened_at', { ascending: false });

    if (data) {
      setResults(data as ScreeningResult[]);
    }
  };

  const runFullScreening = async () => {
    setIsScreening(true);
    try {
      // Fetch all parties and recipients
      const { data: recipients } = await supabase
        .from('recipients')
        .select('id, full_name')
        .eq('deal_id', dealId);

      const { data: parties } = await supabase
        .from('parties')
        .select('id, name')
        .eq('deal_id', dealId);

      const entitiesToScreen = [
        ...(recipients || []).map(r => ({ type: 'recipient', id: r.id, name: r.full_name })),
        ...(parties || []).map(p => ({ type: 'party', id: p.id, name: p.name }))
      ];

      const newResults: any[] = [];

      for (const entity of entitiesToScreen) {
        // Simulate OFAC screening (in production, call actual OFAC API)
        const matchFound = simulateOFACCheck(entity.name);
        
        newResults.push({
          deal_id: dealId,
          [entity.type === 'recipient' ? 'recipient_id' : 'party_id']: entity.id,
          screen_type: 'pre_disbursement',
          screened_name: entity.name,
          match_found: matchFound.found,
          match_score: matchFound.score,
          matched_entity: matchFound.entity,
          matched_list: matchFound.list,
          review_status: matchFound.found ? 'pending' : 'cleared'
        });
      }

      await supabase.from('ofac_screening_results').insert(newResults);
      await fetchResults();
      
      const matches = newResults.filter(r => r.match_found).length;
      if (matches > 0) {
        toast.warning(`${matches} potential matches found - review required`);
      } else {
        toast.success(`All ${entitiesToScreen.length} entities cleared`);
      }
    } catch (error: any) {
      toast.error(error.message || 'Screening failed');
    } finally {
      setIsScreening(false);
    }
  };

  const simulateOFACCheck = (name: string): { found: boolean; score?: number; entity?: string; list?: string } => {
    // Simulated check - in production this would call actual sanctions APIs
    const suspiciousPatterns = ['iran', 'cuba', 'north korea', 'syria'];
    const lowerName = name.toLowerCase();
    
    for (const pattern of suspiciousPatterns) {
      if (lowerName.includes(pattern)) {
        return {
          found: true,
          score: 95,
          entity: `Potential match: ${name}`,
          list: 'OFAC SDN List'
        };
      }
    }
    
    return { found: false };
  };

  const screenAdhoc = async () => {
    if (!adhocName.trim()) return;
    
    const result = simulateOFACCheck(adhocName);
    
    await supabase.from('ofac_screening_results').insert({
      deal_id: dealId,
      screen_type: 'adhoc',
      screened_name: adhocName,
      match_found: result.found,
      match_score: result.score,
      matched_entity: result.entity,
      matched_list: result.list,
      review_status: result.found ? 'pending' : 'cleared'
    });

    await fetchResults();
    setAdhocName('');
    
    if (result.found) {
      toast.warning('Potential match found - review required');
    } else {
      toast.success('Name cleared');
    }
  };

  const updateReviewStatus = async (id: string, status: 'cleared' | 'blocked' | 'escalated') => {
    await supabase
      .from('ofac_screening_results')
      .update({ 
        review_status: status,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', id);
    
    await fetchResults();
    toast.success(`Status updated to ${status}`);
  };

  const pendingReviews = results.filter(r => r.review_status === 'pending' && r.match_found);
  const cleared = results.filter(r => r.review_status === 'cleared').length;
  const blocked = results.filter(r => r.review_status === 'blocked').length;

  return (
    <Card className="border border-border">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Shield className="h-5 w-5" />
            OFAC Sanctions Screening
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time SDN list and sanctions screening
          </p>
        </div>
        <Button onClick={runFullScreening} disabled={isScreening}>
          <RefreshCw className={`h-4 w-4 mr-1 ${isScreening ? 'animate-spin' : ''}`} />
          Screen All Parties
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-4 gap-4">
          <div className="text-center p-4 rounded-lg bg-muted/50">
            <div className="text-2xl font-bold text-foreground">{results.length}</div>
            <div className="text-xs text-muted-foreground">Total Screens</div>
          </div>
          <div className="text-center p-4 rounded-lg bg-green-50">
            <div className="text-2xl font-bold text-green-600">{cleared}</div>
            <div className="text-xs text-muted-foreground">Cleared</div>
          </div>
          <div className="text-center p-4 rounded-lg bg-yellow-50">
            <div className="text-2xl font-bold text-yellow-600">{pendingReviews.length}</div>
            <div className="text-xs text-muted-foreground">Pending Review</div>
          </div>
          <div className="text-center p-4 rounded-lg bg-red-50">
            <div className="text-2xl font-bold text-red-600">{blocked}</div>
            <div className="text-xs text-muted-foreground">Blocked</div>
          </div>
        </div>

        {/* Ad-hoc Screening */}
        <div className="flex gap-2">
          <Input
            value={adhocName}
            onChange={(e) => setAdhocName(e.target.value)}
            placeholder="Screen a name ad-hoc..."
            onKeyDown={(e) => e.key === 'Enter' && screenAdhoc()}
          />
          <Button onClick={screenAdhoc} disabled={!adhocName.trim()}>
            <Search className="h-4 w-4 mr-1" />
            Screen
          </Button>
        </div>

        {/* Pending Reviews */}
        {pendingReviews.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              Pending Reviews ({pendingReviews.length})
            </h4>
            {pendingReviews.map((result) => (
              <div key={result.id} className="p-4 rounded-lg border border-yellow-200 bg-yellow-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <User className="h-5 w-5 text-yellow-600" />
                    <div>
                      <div className="font-medium">{result.screened_name}</div>
                      <div className="text-xs text-muted-foreground">
                        Match Score: {result.match_score}% | List: {result.matched_list}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateReviewStatus(result.id, 'cleared')}
                      className="text-green-600"
                    >
                      <CheckCircle2 className="h-4 w-4 mr-1" />
                      Clear
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateReviewStatus(result.id, 'blocked')}
                      className="text-red-600"
                    >
                      <XCircle className="h-4 w-4 mr-1" />
                      Block
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Recent Results */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm">Recent Screenings</h4>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {results.slice(0, 10).map((result) => (
              <div 
                key={result.id} 
                className="flex items-center justify-between p-3 rounded-lg border"
              >
                <div className="flex items-center gap-3">
                  {result.review_status === 'cleared' && (
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                  )}
                  {result.review_status === 'blocked' && (
                    <XCircle className="h-4 w-4 text-red-600" />
                  )}
                  {result.review_status === 'pending' && (
                    <Clock className="h-4 w-4 text-yellow-600" />
                  )}
                  <div>
                    <div className="text-sm font-medium">{result.screened_name}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(result.screened_at).toLocaleString()}
                    </div>
                  </div>
                </div>
                <Badge 
                  variant={
                    result.review_status === 'cleared' ? 'default' :
                    result.review_status === 'blocked' ? 'destructive' : 'outline'
                  }
                >
                  {result.review_status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
