import { useState, useEffect } from 'react';
import { LPReportGenerator } from '@/components/palantir/LPReportGenerator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { FileText, Calendar, Download, Brain } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface Deal {
  id: string;
  name: string;
  status: string;
  closing_date: string;
}

export default function LPReports() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedDealId, setSelectedDealId] = useState<string>('');

  useEffect(() => {
    const fetchDeals = async () => {
      const { data } = await supabase
        .from('deals')
        .select('id, name, status, closing_date')
        .order('created_at', { ascending: false });

      if (data && data.length > 0) {
        setDeals(data);
        setSelectedDealId(data[0].id);
      }
    };
    fetchDeals();
  }, []);

  return (
    <div className="p-6 space-y-6 bg-background min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">LP Reports</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Generate quarterly reports and cash flow forecasts for LPs
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="gap-1.5">
            <Brain className="h-3.5 w-3.5 text-primary" />
            AI-Generated
          </Badge>
        </div>
      </div>

      {/* Deal Selector */}
      <Card className="border border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Select Deal for Report
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedDealId} onValueChange={setSelectedDealId}>
            <SelectTrigger className="w-full max-w-md">
              <SelectValue placeholder="Select a deal" />
            </SelectTrigger>
            <SelectContent>
              {deals.map((deal) => (
                <SelectItem key={deal.id} value={deal.id}>
                  <div className="flex items-center gap-2">
                    <span>{deal.name}</span>
                    <Badge variant="outline" className="text-xs">
                      {deal.status}
                    </Badge>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Report Generator */}
      {selectedDealId ? (
        <LPReportGenerator dealId={selectedDealId} />
      ) : (
        <Card className="border border-border">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Select a deal to generate LP reports</p>
          </CardContent>
        </Card>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border border-border">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-950/30">
                <FileText className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <div className="text-2xl font-bold">12</div>
                <div className="text-xs text-muted-foreground">Reports Generated</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-border">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100 dark:bg-green-950/30">
                <Calendar className="h-4 w-4 text-green-600" />
              </div>
              <div>
                <div className="text-2xl font-bold">Q4 2025</div>
                <div className="text-xs text-muted-foreground">Current Period</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-border">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-950/30">
                <Download className="h-4 w-4 text-purple-600" />
              </div>
              <div>
                <div className="text-2xl font-bold">47</div>
                <div className="text-xs text-muted-foreground">Downloads</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-border">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-yellow-100 dark:bg-yellow-950/30">
                <Brain className="h-4 w-4 text-yellow-600" />
              </div>
              <div>
                <div className="text-2xl font-bold">100%</div>
                <div className="text-xs text-muted-foreground">AI Accuracy</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
