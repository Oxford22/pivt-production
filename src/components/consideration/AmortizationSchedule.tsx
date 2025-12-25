import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Clock, AlertCircle, XCircle } from 'lucide-react';
import type { SellerNotePayment } from '@/lib/palantir/consideration-types';

interface AmortizationScheduleProps {
  payments: SellerNotePayment[];
  onRecordPayment?: (paymentId: string) => void;
}

export function AmortizationSchedule({ payments, onRecordPayment }: AmortizationScheduleProps) {
  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(val);

  const getStatusConfig = (status: string, scheduledDate: string) => {
    const isOverdue = new Date(scheduledDate) < new Date() && status === 'scheduled';
    
    if (isOverdue) return { color: 'bg-red-500/10 text-red-400 border-red-500/20', icon: AlertCircle, label: 'Overdue' };
    
    switch (status) {
      case 'paid': return { color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', icon: CheckCircle2, label: 'Paid' };
      case 'scheduled': return { color: 'bg-blue-500/10 text-blue-400 border-blue-500/20', icon: Clock, label: 'Scheduled' };
      case 'partial': return { color: 'bg-amber-500/10 text-amber-400 border-amber-500/20', icon: AlertCircle, label: 'Partial' };
      case 'missed': return { color: 'bg-red-500/10 text-red-400 border-red-500/20', icon: XCircle, label: 'Missed' };
      case 'waived': return { color: 'bg-muted text-muted-foreground', icon: XCircle, label: 'Waived' };
      default: return { color: 'bg-muted text-muted-foreground', icon: Clock, label: status };
    }
  };

  // Calculate running balance
  let runningBalance = payments.length > 0 ? 
    payments.reduce((sum, p) => sum + p.principalAmount, 0) : 0;

  return (
    <div className="rounded-lg border border-border/50 overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30">
            <TableHead className="w-12">#</TableHead>
            <TableHead>Date</TableHead>
            <TableHead className="text-right">Principal</TableHead>
            <TableHead className="text-right">Interest</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">Balance</TableHead>
            <TableHead>Status</TableHead>
            {onRecordPayment && <TableHead className="w-24" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {payments.map((payment, idx) => {
            const statusConfig = getStatusConfig(payment.status, payment.scheduledDate);
            const StatusIcon = statusConfig.icon;
            
            // Calculate balance after this payment
            const balanceAfter = runningBalance - payment.principalAmount;
            runningBalance = balanceAfter;

            return (
              <TableRow key={payment.id} className="hover:bg-muted/20">
                <TableCell className="font-mono text-muted-foreground">{payment.paymentNumber}</TableCell>
                <TableCell>
                  <div>
                    <p className="font-medium">{new Date(payment.scheduledDate).toLocaleDateString()}</p>
                    {payment.actualPaymentDate && (
                      <p className="text-xs text-muted-foreground">
                        Paid: {new Date(payment.actualPaymentDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right font-mono">{formatCurrency(payment.principalAmount)}</TableCell>
                <TableCell className="text-right font-mono text-muted-foreground">{formatCurrency(payment.interestAmount)}</TableCell>
                <TableCell className="text-right font-mono font-semibold">{formatCurrency(payment.totalPayment)}</TableCell>
                <TableCell className="text-right font-mono">{formatCurrency(Math.max(0, balanceAfter + payment.principalAmount))}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={statusConfig.color}>
                    <StatusIcon className="h-3 w-3 mr-1" />
                    {statusConfig.label}
                  </Badge>
                </TableCell>
                {onRecordPayment && (
                  <TableCell>
                    {payment.status === 'scheduled' && (
                      <Button size="sm" variant="ghost" onClick={() => onRecordPayment(payment.id)}>
                        Record
                      </Button>
                    )}
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
