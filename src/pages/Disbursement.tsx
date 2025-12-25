import { useState, useMemo } from 'react';
import { DisbursementPanel } from '@/components/disbursement';
import { RecipientPaymentInfo } from '@/lib/disbursement';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Banknote, Zap, Globe, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDeal } from '@/contexts/DealContext';
import { getDemoRecipientsByDealId } from '@/data/realMnADemoData';

export default function Disbursement() {
  const navigate = useNavigate();
  const [completed, setCompleted] = useState(false);
  const { selectedDeal } = useDeal();

  // Convert demo recipients to payment info format
  const demoRecipients: RecipientPaymentInfo[] = useMemo(() => {
    if (!selectedDeal) return [];
    const recipients = getDemoRecipientsByDealId(selectedDeal.id);
    return recipients
      .filter(r => r.kycStatus === 'verified' && r.blockers.length === 0)
      .slice(0, 20)
      .map(r => ({
        id: r.id,
        name: r.name,
        email: r.email,
        amount: r.netAmount,
        currency: 'USD',
        bankName: 'Chase Bank',
        routingNumber: '021000021',
        accountNumber: '****' + Math.floor(1000 + Math.random() * 9000),
        country: r.countryCode || 'US'
      }));
  }, [selectedDeal]);

  const totalAmount = demoRecipients.reduce((sum, r) => sum + r.amount, 0);

  if (!selectedDeal) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">No deal selected</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-4xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Direct Disbursement</h1>
            <p className="text-muted-foreground">
              {selectedDeal.name} • {demoRecipients.length} Recipients Ready
            </p>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <Card className="border-purple-500/20 bg-purple-500/5">
            <CardContent className="py-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
                <Banknote className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <div className="font-semibold text-purple-400">Mercury</div>
                <div className="text-xs text-muted-foreground">ACH & Wire</div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-indigo-500/20 bg-indigo-500/5">
            <CardContent className="py-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center">
                <Zap className="h-5 w-5 text-indigo-400" />
              </div>
              <div>
                <div className="font-semibold text-indigo-400">Stripe Treasury</div>
                <div className="text-xs text-muted-foreground">Instant Payments</div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-green-500/20 bg-green-500/5">
            <CardContent className="py-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                <Globe className="h-5 w-5 text-green-400" />
              </div>
              <div>
                <div className="font-semibold text-green-400">Wise</div>
                <div className="text-xs text-muted-foreground">International</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Disbursement Panel */}
        <DisbursementPanel
          dealId={selectedDeal.id}
          dealName={selectedDeal.name}
          recipients={demoRecipients}
          onComplete={() => setCompleted(true)}
        />

        {/* Footer Info */}
        <div className="mt-8 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted/50 text-sm text-muted-foreground">
            <Shield className="h-4 w-4" />
            256-bit encryption • SOC 2 compliant • Full audit trail
          </div>
        </div>
      </div>
    </div>
  );
}
