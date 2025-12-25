import { DisbursementProvider, PaymentRail } from '@/lib/disbursement';
import { Badge } from '@/components/ui/badge';
import { Banknote, Zap, Globe, FileText } from 'lucide-react';

interface PaymentProviderBadgeProps {
  provider: DisbursementProvider;
  rail?: PaymentRail;
  showRail?: boolean;
}

const providerConfig: Record<DisbursementProvider, { label: string; icon: React.ElementType; color: string }> = {
  mercury: { label: 'Mercury', icon: Banknote, color: 'bg-purple-500/20 text-purple-400 border-purple-500/30' },
  stripe_treasury: { label: 'Stripe', icon: Zap, color: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30' },
  wise: { label: 'Wise', icon: Globe, color: 'bg-green-500/20 text-green-400 border-green-500/30' },
  manual: { label: 'Manual', icon: FileText, color: 'bg-muted text-muted-foreground border-border' }
};

const railLabels: Record<PaymentRail, string> = {
  ach: 'ACH',
  wire: 'Wire',
  instant: 'Instant',
  international: 'Intl'
};

export function PaymentProviderBadge({ provider, rail, showRail = true }: PaymentProviderBadgeProps) {
  const config = providerConfig[provider];
  const Icon = config.icon;

  return (
    <Badge variant="outline" className={`${config.color} gap-1.5 font-medium`}>
      <Icon className="h-3 w-3" />
      {config.label}
      {showRail && rail && (
        <span className="opacity-70">• {railLabels[rail]}</span>
      )}
    </Badge>
  );
}
