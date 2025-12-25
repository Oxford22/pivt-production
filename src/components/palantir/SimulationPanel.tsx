import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePalantirDeepIntegration } from '@/hooks/usePalantirDeepIntegration';
import { FlaskConical, DollarSign, Shield, Clock, ArrowUpDown, TrendingUp, TrendingDown } from 'lucide-react';

interface SimulationPanelProps {
  dealId: string;
}

export function SimulationPanel({ dealId }: SimulationPanelProps) {
  const { isLoading, simulationResult, runSimulation } = usePalantirDeepIntegration(dealId);
  
  const [priceChange, setPriceChange] = useState('');
  const [escrowAmount, setEscrowAmount] = useState('');
  const [escrowType, setEscrowType] = useState('breach');
  const [delayDays, setDelayDays] = useState('');

  const handlePriceSimulation = () => {
    const newPrice = parseFloat(priceChange);
    if (!isNaN(newPrice)) {
      runSimulation('price_change', { new_price: newPrice });
    }
  };

  const handleEscrowSimulation = () => {
    const amount = parseFloat(escrowAmount);
    if (!isNaN(amount)) {
      runSimulation('escrow_claim', { claim_amount: amount, claim_type: escrowType });
    }
  };

  const handleDelaySimulation = () => {
    const days = parseInt(delayDays);
    if (!isNaN(days)) {
      runSimulation('timeline_delay', { delay_days: days, delay_reason: 'Regulatory review' });
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-primary" />
          What-If Simulation
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs defaultValue="price" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="price" className="text-xs">
              <DollarSign className="h-3 w-3 mr-1" />
              Price
            </TabsTrigger>
            <TabsTrigger value="escrow" className="text-xs">
              <Shield className="h-3 w-3 mr-1" />
              Escrow
            </TabsTrigger>
            <TabsTrigger value="timeline" className="text-xs">
              <Clock className="h-3 w-3 mr-1" />
              Timeline
            </TabsTrigger>
          </TabsList>

          <TabsContent value="price" className="space-y-3 mt-3">
            <div className="space-y-2">
              <Label className="text-xs">New Purchase Price</Label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="150000000"
                  value={priceChange}
                  onChange={(e) => setPriceChange(e.target.value)}
                  className="text-sm"
                />
                <Button onClick={handlePriceSimulation} disabled={isLoading || !priceChange}>
                  Simulate
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="escrow" className="space-y-3 mt-3">
            <div className="space-y-2">
              <Label className="text-xs">Claim Amount</Label>
              <Input
                type="number"
                placeholder="5000000"
                value={escrowAmount}
                onChange={(e) => setEscrowAmount(e.target.value)}
                className="text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Claim Type</Label>
              <div className="flex gap-2">
                {['breach', 'indemnity', 'adjustment'].map((type) => (
                  <Badge
                    key={type}
                    variant={escrowType === type ? 'default' : 'outline'}
                    className="cursor-pointer capitalize"
                    onClick={() => setEscrowType(type)}
                  >
                    {type}
                  </Badge>
                ))}
              </div>
            </div>
            <Button onClick={handleEscrowSimulation} disabled={isLoading || !escrowAmount} className="w-full">
              Simulate Claim
            </Button>
          </TabsContent>

          <TabsContent value="timeline" className="space-y-3 mt-3">
            <div className="space-y-2">
              <Label className="text-xs">Delay (Days)</Label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="14"
                  value={delayDays}
                  onChange={(e) => setDelayDays(e.target.value)}
                  className="text-sm"
                />
                <Button onClick={handleDelaySimulation} disabled={isLoading || !delayDays}>
                  Simulate
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Results */}
        {simulationResult && (
          <div className="space-y-3 pt-3 border-t border-border/50">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">{simulationResult.scenarioName}</p>
            </div>

            {/* Risk Assessment */}
            <div className="p-2 rounded-lg bg-amber-500/5 border border-amber-500/20 text-xs">
              {simulationResult.riskAssessment}
            </div>

            {/* Waterfall Impact */}
            {simulationResult.waterfallImpact.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-medium">Waterfall Impact</p>
                <div className="space-y-1">
                  {simulationResult.waterfallImpact.map((tier, index) => (
                    <div key={index} className="flex items-center justify-between text-xs p-2 rounded bg-background/50">
                      <span>{tier.tierName}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">{formatCurrency(tier.originalAmount)}</span>
                        <ArrowUpDown className="h-3 w-3" />
                        <span>{formatCurrency(tier.simulatedAmount)}</span>
                        <Badge variant={tier.delta >= 0 ? 'default' : 'destructive'} className="text-xs">
                          {tier.delta >= 0 ? '+' : ''}{tier.deltaPercent.toFixed(1)}%
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recipient Impacts */}
            {simulationResult.recipientImpacts.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-medium">Recipient Impacts</p>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {simulationResult.recipientImpacts.slice(0, 10).map((recipient, index) => (
                    <div key={index} className="flex items-center justify-between text-xs p-2 rounded bg-background/50">
                      <span className="truncate max-w-[120px]">{recipient.recipientName}</span>
                      <div className="flex items-center gap-2">
                        {recipient.delta !== 0 && (
                          <>
                            {recipient.delta > 0 ? (
                              <TrendingUp className="h-3 w-3 text-emerald-500" />
                            ) : (
                              <TrendingDown className="h-3 w-3 text-red-500" />
                            )}
                            <span className={recipient.delta >= 0 ? 'text-emerald-600' : 'text-red-600'}>
                              {recipient.delta >= 0 ? '+' : ''}{formatCurrency(recipient.delta)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
