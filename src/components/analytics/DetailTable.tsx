import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface DetailTableProps {
  payments: any[];
  activeFilter: string | null;
}

type FilterStatus = 'all' | 'queued' | 'in_flight' | 'settled' | 'exception';
type FilterRisk = 'all' | 'low' | 'medium' | 'high';
type FilterKYC = 'all' | 'complete' | 'missing';

export function DetailTable({ payments, activeFilter }: DetailTableProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [riskFilter, setRiskFilter] = useState<FilterRisk>('all');
  const [kycFilter, setKYCFilter] = useState<FilterKYC>('all');
  const [sortKey, setSortKey] = useState<string>('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const filteredPayments = useMemo(() => {
    let filtered = [...payments];

    // Apply search
    if (search) {
      filtered = filtered.filter(p =>
        p.recipient.toLowerCase().includes(search.toLowerCase()) ||
        p.bank_ref.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Apply filters
    if (statusFilter !== 'all') {
      filtered = filtered.filter(p => p.status === statusFilter);
    }
    if (riskFilter !== 'all') {
      filtered = filtered.filter(p => p.risk === riskFilter);
    }
    if (kycFilter !== 'all') {
      filtered = filtered.filter(p => p.kyc_status === kycFilter);
    }

    // Apply sort
    filtered.sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      const dir = sortDir === 'asc' ? 1 : -1;
      
      if (typeof aVal === 'string') {
        return aVal.localeCompare(bVal) * dir;
      }
      return (aVal - bVal) * dir;
    });

    return filtered.slice(0, 50); // Limit to 50 for performance
  }, [payments, search, statusFilter, riskFilter, kycFilter, sortKey, sortDir]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  return (
    <Card className="border-border/40">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-foreground">Detail</h3>
          
          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search recipient or ref..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 w-64 h-9 text-xs border-border/40"
              />
            </div>
          </div>
        </div>
        
        {/* Pill filters */}
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <span className="text-xs text-muted-foreground">Status:</span>
          {(['all', 'queued', 'in_flight', 'settled', 'exception'] as FilterStatus[]).map(status => (
            <Badge
              key={status}
              variant={statusFilter === status ? "default" : "outline"}
              className="cursor-pointer text-xs capitalize transition-all duration-150"
              onClick={() => setStatusFilter(status)}
            >
              {status === 'in_flight' ? 'In-Flight' : status}
            </Badge>
          ))}
          
          <span className="text-xs text-muted-foreground ml-4">Risk:</span>
          {(['all', 'low', 'medium', 'high'] as FilterRisk[]).map(risk => (
            <Badge
              key={risk}
              variant={riskFilter === risk ? "default" : "outline"}
              className="cursor-pointer text-xs capitalize transition-all duration-150"
              onClick={() => setRiskFilter(risk)}
            >
              {risk}
            </Badge>
          ))}
          
          <span className="text-xs text-muted-foreground ml-4">KYC:</span>
          {(['all', 'complete', 'missing'] as FilterKYC[]).map(kyc => (
            <Badge
              key={kyc}
              variant={kycFilter === kyc ? "default" : "outline"}
              className="cursor-pointer text-xs capitalize transition-all duration-150"
              onClick={() => setKYCFilter(kyc)}
            >
              {kyc}
            </Badge>
          ))}
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="border border-border/40 rounded-lg overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent">
                <TableHead 
                  className="cursor-pointer text-xs font-medium"
                  onClick={() => handleSort('recipient')}
                >
                  <div className="flex items-center gap-1">
                    Recipient
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer text-xs font-medium text-right"
                  onClick={() => handleSort('amount')}
                >
                  <div className="flex items-center justify-end gap-1">
                    Amount
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead className="text-xs font-medium">Status</TableHead>
                <TableHead className="text-xs font-medium">Bank Ref</TableHead>
                <TableHead className="text-xs font-medium text-center">Attempts</TableHead>
                <TableHead className="text-xs font-medium">Last Event</TableHead>
                <TableHead className="text-xs font-medium">Tags</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPayments.map((payment) => (
                <TableRow
                  key={payment.id}
                  className="cursor-pointer hover:bg-muted/30 transition-colors duration-150"
                >
                  <TableCell className="text-xs font-medium">{payment.recipient}</TableCell>
                  <TableCell className="text-xs text-right font-mono">
                    ${(payment.amount / 1000000).toFixed(2)}M
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-xs",
                        payment.status === 'settled' && "border-success/30 text-success bg-success/10",
                        payment.status === 'in_flight' && "border-accent/30 text-accent bg-accent/10",
                        payment.status === 'queued' && "border-muted-foreground/30 text-muted-foreground",
                        payment.status === 'exception' && "border-destructive/30 text-destructive bg-destructive/10"
                      )}
                    >
                      {payment.status === 'in_flight' ? 'In-Flight' : payment.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground">
                    {payment.bank_ref}
                  </TableCell>
                  <TableCell className="text-xs text-center">{payment.attempts}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{payment.last_event}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Badge variant="outline" className="text-xs">
                        T{payment.tier}
                      </Badge>
                      {payment.risk === 'high' && (
                        <Badge variant="outline" className="text-xs border-destructive/30 text-destructive">
                          High Risk
                        </Badge>
                      )}
                      {payment.kyc_status === 'missing' && (
                        <Badge variant="outline" className="text-xs border-warning/30 text-warning">
                          KYC
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          
          {filteredPayments.length === 0 && (
            <div className="text-center py-12 text-sm text-muted-foreground">
              No payments match your filters
            </div>
          )}
        </div>
        
        <div className="mt-3 text-xs text-muted-foreground text-center">
          Showing {filteredPayments.length} of {payments.length} payments
        </div>
      </CardContent>
    </Card>
  );
}
