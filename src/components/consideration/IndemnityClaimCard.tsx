import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Clock, CheckCircle2, XCircle, FileText, Scale } from 'lucide-react';
import type { IndemnificationClaim } from '@/lib/palantir/consideration-types';

interface IndemnityClaimCardProps {
  claim: IndemnificationClaim;
  onUpdateStatus?: (status: IndemnificationClaim['status']) => void;
}

export function IndemnityClaimCard({ claim, onUpdateStatus }: IndemnityClaimCardProps) {
  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(val);

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'submitted': return { color: 'bg-blue-500/10 text-blue-400 border-blue-500/20', icon: FileText };
      case 'under_review': return { color: 'bg-amber-500/10 text-amber-400 border-amber-500/20', icon: Clock };
      case 'disputed': return { color: 'bg-red-500/10 text-red-400 border-red-500/20', icon: Scale };
      case 'approved': return { color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', icon: CheckCircle2 };
      case 'rejected': return { color: 'bg-red-500/10 text-red-400 border-red-500/20', icon: XCircle };
      case 'paid': return { color: 'bg-purple-500/10 text-purple-400 border-purple-500/20', icon: CheckCircle2 };
      case 'withdrawn': return { color: 'bg-muted text-muted-foreground', icon: XCircle };
      default: return { color: 'bg-muted text-muted-foreground', icon: FileText };
    }
  };

  const getClaimTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      breach_of_rep: 'Breach of Representation',
      breach_of_warranty: 'Breach of Warranty',
      breach_of_covenant: 'Breach of Covenant',
      tax_indemnity: 'Tax Indemnity',
      third_party_claim: 'Third Party Claim',
      environmental: 'Environmental',
      ip_infringement: 'IP Infringement',
      employment: 'Employment',
      other: 'Other',
    };
    return labels[type] || type;
  };

  const statusConfig = getStatusConfig(claim.status);
  const StatusIcon = statusConfig.icon;

  return (
    <Card className="bg-card/50 backdrop-blur border-border/50">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            <CardTitle className="text-sm font-medium">{getClaimTypeLabel(claim.claimType)}</CardTitle>
          </div>
          <Badge variant="outline" className={statusConfig.color}>
            <StatusIcon className="h-3 w-3 mr-1" />
            {claim.status.replace('_', ' ')}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground line-clamp-2">{claim.claimDescription}</p>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-muted-foreground">Claimed Amount</p>
            <p className="text-lg font-semibold text-red-400">{formatCurrency(claim.claimAmount)}</p>
          </div>
          {claim.approvedAmount !== undefined && (
            <div>
              <p className="text-xs text-muted-foreground">Approved</p>
              <p className="text-lg font-semibold text-emerald-400">{formatCurrency(claim.approvedAmount)}</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <p className="text-muted-foreground">Claimant</p>
            <p className="font-medium">{claim.claimingPartyName || 'Unknown'}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Indemnitor</p>
            <p className="font-medium">{claim.indemnifyingPartyName || 'Unknown'}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          <span>Submitted: {new Date(claim.submissionDate).toLocaleDateString()}</span>
          {claim.responseDeadline && (
            <>
              <span className="text-border">•</span>
              <span>Response by: {new Date(claim.responseDeadline).toLocaleDateString()}</span>
            </>
          )}
        </div>

        {claim.daysUntilSurvivalExpires && claim.daysUntilSurvivalExpires > 0 && (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <Clock className="h-4 w-4 text-amber-400" />
            <span className="text-xs text-amber-400">
              Survival expires in {claim.daysUntilSurvivalExpires} days
            </span>
          </div>
        )}

        {claim.arbitrationRequired && (
          <Badge variant="outline" className="bg-purple-500/10 text-purple-400 border-purple-500/20">
            <Scale className="h-3 w-3 mr-1" />
            Arbitration Required
          </Badge>
        )}

        {onUpdateStatus && claim.status === 'submitted' && (
          <div className="flex gap-2 pt-2 border-t border-border/50">
            <Button size="sm" variant="outline" onClick={() => onUpdateStatus('under_review')}>
              Review
            </Button>
            <Button size="sm" variant="outline" className="text-red-400" onClick={() => onUpdateStatus('disputed')}>
              Dispute
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
