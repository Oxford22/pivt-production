import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Building2, Lock, Shield, Users } from 'lucide-react';
import type { RolloverEquity } from '@/lib/palantir/consideration-types';

interface RolloverEquityCardProps {
  equity: RolloverEquity;
  vestedPercentage?: number;
}

export function RolloverEquityCard({ equity, vestedPercentage = 100 }: RolloverEquityCardProps) {
  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(val);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'vested': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'liquidated': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'transferred': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <Card className="bg-card/50 backdrop-blur border-border/50">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm font-medium">{equity.partyName || 'Unknown Holder'}</CardTitle>
          </div>
          <Badge variant="outline" className={getStatusColor(equity.status)}>
            {equity.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-muted-foreground">Rollover Value</p>
            <p className="text-lg font-semibold">{formatCurrency(equity.rolloverValue)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Ownership</p>
            <p className="text-lg font-semibold text-primary">{equity.ownershipPercentage.toFixed(2)}%</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1">
            <Users className="h-3 w-3 text-muted-foreground" />
            <span>{equity.shareCount.toLocaleString()} shares</span>
          </div>
          <Badge variant="outline" className="text-xs">
            {equity.securityClass}
          </Badge>
        </div>

        {equity.vestingSchedule && equity.vestingSchedule.length > 0 && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Vesting Progress</span>
              <span>{vestedPercentage}%</span>
            </div>
            <Progress value={vestedPercentage} className="h-2" />
          </div>
        )}

        {equity.daysUntilLockupExpires && (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <Lock className="h-4 w-4 text-amber-400" />
            <span className="text-xs text-amber-400">
              Lockup expires in {equity.daysUntilLockupExpires} days
            </span>
          </div>
        )}

        <div className="flex flex-wrap gap-2 pt-2 border-t border-border/50">
          {equity.boardSeatRights && (
            <Badge variant="outline" className="text-xs bg-primary/10">Board Seat</Badge>
          )}
          {equity.tagAlongRights && (
            <Badge variant="outline" className="text-xs">Tag-Along</Badge>
          )}
          {equity.antiDilutionProtection && equity.antiDilutionProtection !== 'none' && (
            <Badge variant="outline" className="text-xs flex items-center gap-1">
              <Shield className="h-3 w-3" />
              Anti-Dilution
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
