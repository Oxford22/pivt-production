import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Building2, 
  User, 
  FileText, 
  CreditCard, 
  Calculator, 
  AlertTriangle,
  Layers,
  Database,
  Users,
  Landmark
} from 'lucide-react';
import type { OntologyObject, ObjectType } from '@/lib/ontology/types';

interface ObjectCardProps {
  object: OntologyObject;
  onClick?: () => void;
  compact?: boolean;
}

const typeConfig: Record<ObjectType, { icon: typeof Building2; color: string; label: string }> = {
  deal: { icon: Building2, color: 'bg-blue-500/20 text-blue-400 border-blue-500/30', label: 'Deal' },
  party: { icon: Users, color: 'bg-purple-500/20 text-purple-400 border-purple-500/30', label: 'Party' },
  recipient: { icon: User, color: 'bg-green-500/20 text-green-400 border-green-500/30', label: 'Recipient' },
  bank_account: { icon: Landmark, color: 'bg-amber-500/20 text-amber-400 border-amber-500/30', label: 'Bank Account' },
  document: { icon: FileText, color: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30', label: 'Document' },
  data_point: { icon: Database, color: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30', label: 'Data Point' },
  waterfall: { icon: Layers, color: 'bg-pink-500/20 text-pink-400 border-pink-500/30', label: 'Waterfall' },
  waterfall_tier: { icon: Layers, color: 'bg-rose-500/20 text-rose-400 border-rose-500/30', label: 'Tier' },
  escrow: { icon: CreditCard, color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30', label: 'Escrow' },
  discrepancy: { icon: AlertTriangle, color: 'bg-red-500/20 text-red-400 border-red-500/30', label: 'Discrepancy' },
  calculation: { icon: Calculator, color: 'bg-orange-500/20 text-orange-400 border-orange-500/30', label: 'Calculation' },
};

const getDisplayName = (obj: OntologyObject): string => {
  const o = obj as any;
  switch (obj.type) {
    case 'deal': return o.name;
    case 'party': return o.name;
    case 'recipient': return o.legalName;
    case 'bank_account': return o.bankName || 'Unknown Bank';
    case 'document': return o.filename;
    case 'data_point': return `${o.fieldName}: ${String(o.fieldValue).substring(0, 30)}`;
    case 'waterfall': return `Waterfall ($${o.totalAmount?.toLocaleString() || 0})`;
    case 'waterfall_tier': return o.tierName;
    case 'escrow': return `Escrow ($${o.escrowAmount?.toLocaleString() || 0})`;
    case 'discrepancy': return String(o.description).substring(0, 50);
    case 'calculation': return `${o.calculationType} = ${o.result}`;
    default: return o.id || 'Unknown';
  }
};

const getSubtitle = (obj: OntologyObject): string | null => {
  switch (obj.type) {
    case 'deal':
      return `$${obj.purchasePrice.toLocaleString()} • ${obj.status}`;
    case 'party':
      return obj.role.replace(/_/g, ' ');
    case 'recipient':
      return obj.email;
    case 'bank_account':
      return obj.accountNumber ? `****${obj.accountNumber.slice(-4)}` : 'No account';
    case 'document':
      return obj.documentType || 'Document';
    case 'data_point':
      return obj.fieldType;
    case 'waterfall_tier':
      return `Tier ${obj.tierNumber} • $${obj.tierAmount.toLocaleString()}`;
    case 'discrepancy':
      return `${obj.severity} • ${obj.status}`;
    case 'calculation':
      return obj.formula;
    default:
      return null;
  }
};

export function ObjectCard({ object, onClick, compact = false }: ObjectCardProps) {
  const config = typeConfig[object.type];
  const Icon = config.icon;
  const displayName = getDisplayName(object);
  const subtitle = getSubtitle(object);

  if (compact) {
    return (
      <div
        onClick={onClick}
        className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all hover:bg-muted/50 ${config.color}`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span className="text-sm font-medium truncate">{displayName}</span>
      </div>
    );
  }

  return (
    <Card
      onClick={onClick}
      className={`cursor-pointer transition-all hover:shadow-lg hover:border-primary/50 ${onClick ? 'hover:scale-[1.02]' : ''}`}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-lg ${config.color}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-medium line-clamp-1">
                {displayName}
              </CardTitle>
              {subtitle && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <Badge variant="outline" className="shrink-0 text-xs">
            {config.label}
          </Badge>
        </div>
      </CardHeader>
      {object.type === 'discrepancy' && (
        <CardContent className="pt-0">
          <div className="flex items-center gap-2">
            <Badge 
              variant={object.severity === 'critical' ? 'destructive' : object.severity === 'warning' ? 'default' : 'secondary'}
              className="text-xs"
            >
              {object.severity}
            </Badge>
            {object.riskAmount && (
              <span className="text-xs text-muted-foreground">
                ${object.riskAmount.toLocaleString()} at risk
              </span>
            )}
          </div>
        </CardContent>
      )}
      {object.type === 'recipient' && (
        <CardContent className="pt-0">
          <div className="flex items-center gap-2">
            {object.netProceeds && (
              <span className="text-sm font-medium text-green-400">
                ${object.netProceeds.toLocaleString()}
              </span>
            )}
            <Badge 
              variant={object.paymentStatus === 'disbursed' ? 'default' : 'secondary'}
              className="text-xs"
            >
              {object.paymentStatus}
            </Badge>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
