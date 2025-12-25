import { PortfolioIntelligence } from '@/components/palantir/PortfolioIntelligence';
import { FraudDetectionPanel } from '@/components/palantir/FraudDetectionPanel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Shield, PieChart, Brain } from 'lucide-react';

export default function Portfolio() {
  return (
    <div className="p-6 space-y-6 bg-background min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Portfolio Intelligence</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Cross-deal analytics powered by Palantir AIP
          </p>
        </div>
        <Badge variant="outline" className="gap-1.5">
          <Brain className="h-3.5 w-3.5 text-primary" />
          Palantir AIP Active
        </Badge>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="overview" className="gap-2">
            <PieChart className="h-4 w-4" />
            Portfolio Overview
          </TabsTrigger>
          <TabsTrigger value="fraud" className="gap-2">
            <Shield className="h-4 w-4" />
            Fraud Detection
          </TabsTrigger>
          <TabsTrigger value="performance" className="gap-2">
            <TrendingUp className="h-4 w-4" />
            Performance
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <PortfolioIntelligence />
        </TabsContent>

        <TabsContent value="fraud" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <FraudDetectionPanel dealId="" />
            <Card className="border border-border">
              <CardHeader>
                <CardTitle className="text-sm font-medium">Fraud Prevention Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 rounded-lg bg-green-50 dark:bg-green-950/20">
                    <div className="text-2xl font-bold text-green-600">$12.5M</div>
                    <div className="text-xs text-muted-foreground">Fraud Prevented</div>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20">
                    <div className="text-2xl font-bold text-blue-600">847</div>
                    <div className="text-xs text-muted-foreground">Wires Verified</div>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-yellow-50 dark:bg-yellow-950/20">
                    <div className="text-2xl font-bold text-yellow-600">23</div>
                    <div className="text-xs text-muted-foreground">Alerts Resolved</div>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-purple-50 dark:bg-purple-950/20">
                    <div className="text-2xl font-bold text-purple-600">100%</div>
                    <div className="text-xs text-muted-foreground">OFAC Compliant</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total IRR</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-foreground">24.3%</div>
                <div className="text-xs text-green-600">+2.1% vs benchmark</div>
              </CardContent>
            </Card>
            <Card className="border border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">MOIC</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-foreground">2.4x</div>
                <div className="text-xs text-green-600">+0.3x vs target</div>
              </CardContent>
            </Card>
            <Card className="border border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">DPI</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-foreground">1.1x</div>
                <div className="text-xs text-muted-foreground">Distributions to Paid-In</div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
