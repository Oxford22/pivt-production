import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { FileText, Calendar, DollarSign, TrendingDown } from 'lucide-react';
import type { SellerNote } from '@/lib/palantir/consideration-types';

interface SellerNoteCardProps {
  note: SellerNote;
  onViewSchedule?: () => void;
}

export function SellerNoteCard({ note, onViewSchedule }: SellerNoteCardProps) {
  const paidOff = note.principalAmount - note.currentOutstandingPrincipal;
  const progressPct = (paidOff / note.principalAmount) * 100;
  
  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(val);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'paid_off': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'defaulted': return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'restructured': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <Card className="bg-card/50 backdrop-blur border-border/50 hover:border-primary/30 transition-colors cursor-pointer" onClick={onViewSchedule}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm font-medium">{note.noteName}</CardTitle>
          </div>
          <Badge variant="outline" className={getStatusColor(note.status)}>
            {note.status.replace('_', ' ')}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-muted-foreground">Principal</p>
            <p className="text-lg font-semibold">{formatCurrency(note.principalAmount)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Outstanding</p>
            <p className="text-lg font-semibold text-amber-400">{formatCurrency(note.currentOutstandingPrincipal)}</p>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Paid Off</span>
            <span>{progressPct.toFixed(1)}%</span>
          </div>
          <Progress value={progressPct} className="h-2" />
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="flex items-center gap-1 text-muted-foreground">
            <TrendingDown className="h-3 w-3" />
            <span>{(note.interestRate * 100).toFixed(2)}%</span>
          </div>
          <div className="flex items-center gap-1 text-muted-foreground">
            <Calendar className="h-3 w-3" />
            <span>{note.termMonths}mo</span>
          </div>
          <div className="flex items-center gap-1 text-muted-foreground">
            <DollarSign className="h-3 w-3" />
            <span className="capitalize">{note.paymentFrequency}</span>
          </div>
        </div>

        <div className="pt-2 border-t border-border/50">
          <p className="text-xs text-muted-foreground">Maturity Date</p>
          <p className="text-sm font-medium">{new Date(note.maturityDate).toLocaleDateString()}</p>
        </div>
      </CardContent>
    </Card>
  );
}
