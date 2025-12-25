import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Building2, 
  Plus, 
  Search, 
  Filter, 
  ChevronRight,
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
  TrendingUp,
  Calendar,
  MoreHorizontal,
  FileText,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// Sample data for credit facilities
const SAMPLE_FACILITIES = [
  {
    id: 'fac_001',
    borrower_name: 'Apex Manufacturing Co.',
    facility_type: 'ABL Revolver',
    commitment: 50000000,
    outstanding: 32000000,
    available: 18000000,
    interest_rate: 'SOFR + 275bps',
    maturity_date: '2026-06-15',
    status: 'active',
    covenant_status: 'compliant',
    next_test_date: '2024-03-31',
    last_draw_date: '2024-01-15',
    industry: 'Manufacturing'
  },
  {
    id: 'fac_002',
    borrower_name: 'TechFlow Solutions Inc.',
    facility_type: 'Term Loan B',
    commitment: 75000000,
    outstanding: 68500000,
    available: 0,
    interest_rate: 'SOFR + 350bps',
    maturity_date: '2028-09-30',
    status: 'active',
    covenant_status: 'warning',
    next_test_date: '2024-03-31',
    last_draw_date: '2023-09-30',
    industry: 'Technology'
  },
  {
    id: 'fac_003',
    borrower_name: 'Healthcare Partners LLC',
    facility_type: 'Delayed Draw Term Loan',
    commitment: 100000000,
    outstanding: 45000000,
    available: 55000000,
    interest_rate: 'SOFR + 300bps',
    maturity_date: '2027-12-31',
    status: 'active',
    covenant_status: 'compliant',
    next_test_date: '2024-03-31',
    last_draw_date: '2024-02-01',
    industry: 'Healthcare'
  },
  {
    id: 'fac_004',
    borrower_name: 'Retail Brands Group',
    facility_type: 'ABL Revolver',
    commitment: 35000000,
    outstanding: 28000000,
    available: 7000000,
    interest_rate: 'SOFR + 325bps',
    maturity_date: '2025-03-15',
    status: 'watchlist',
    covenant_status: 'breach',
    next_test_date: '2024-03-31',
    last_draw_date: '2024-01-28',
    industry: 'Retail'
  },
  {
    id: 'fac_005',
    borrower_name: 'Industrial Services Corp.',
    facility_type: 'Term Loan A',
    commitment: 60000000,
    outstanding: 52000000,
    available: 0,
    interest_rate: 'SOFR + 250bps',
    maturity_date: '2026-08-31',
    status: 'active',
    covenant_status: 'compliant',
    next_test_date: '2024-03-31',
    last_draw_date: '2023-08-31',
    industry: 'Industrial'
  }
];

const formatCurrency = (amount: number) => {
  if (amount >= 1000000) {
    return `$${(amount / 1000000).toFixed(1)}M`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'active':
      return <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Active</Badge>;
    case 'watchlist':
      return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">Watchlist</Badge>;
    case 'default':
      return <Badge className="bg-red-500/20 text-red-400 border-red-500/30">Default</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

const getCovenantBadge = (status: string) => {
  switch (status) {
    case 'compliant':
      return (
        <div className="flex items-center gap-1 text-green-400">
          <CheckCircle className="h-4 w-4" />
          <span className="text-sm">Compliant</span>
        </div>
      );
    case 'warning':
      return (
        <div className="flex items-center gap-1 text-yellow-400">
          <AlertTriangle className="h-4 w-4" />
          <span className="text-sm">Warning</span>
        </div>
      );
    case 'breach':
      return (
        <div className="flex items-center gap-1 text-red-400">
          <AlertTriangle className="h-4 w-4" />
          <span className="text-sm">Breach</span>
        </div>
      );
    default:
      return <span className="text-sm text-muted-foreground">{status}</span>;
  }
};

export default function CreditFacilities() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  // Calculate totals
  const totals = SAMPLE_FACILITIES.reduce((acc, fac) => ({
    commitment: acc.commitment + fac.commitment,
    outstanding: acc.outstanding + fac.outstanding,
    available: acc.available + fac.available
  }), { commitment: 0, outstanding: 0, available: 0 });

  // Filter facilities
  const filteredFacilities = SAMPLE_FACILITIES.filter(fac => {
    const matchesSearch = fac.borrower_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || fac.status === statusFilter;
    const matchesType = typeFilter === 'all' || fac.facility_type.toLowerCase().includes(typeFilter.toLowerCase());
    return matchesSearch && matchesStatus && matchesType;
  });

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Credit Facilities</h1>
          <p className="text-muted-foreground">Manage and monitor your credit portfolio</p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/credit/import">
            <Button variant="outline">
              <FileText className="h-4 w-4 mr-2" />
              Import Portfolio
            </Button>
          </Link>
          <Button className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            Add Facility
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Commitment</p>
                <p className="text-2xl font-bold">{formatCurrency(totals.commitment)}</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                <DollarSign className="h-5 w-5 text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Outstanding</p>
                <p className="text-2xl font-bold">{formatCurrency(totals.outstanding)}</p>
                <p className="text-xs text-muted-foreground">
                  {((totals.outstanding / totals.commitment) * 100).toFixed(1)}% utilized
                </p>
              </div>
              <div className="h-10 w-10 rounded-full bg-orange-500/20 flex items-center justify-center">
                <ArrowUpRight className="h-5 w-5 text-orange-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Available</p>
                <p className="text-2xl font-bold">{formatCurrency(totals.available)}</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-green-500/20 flex items-center justify-center">
                <ArrowDownRight className="h-5 w-5 text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Facilities</p>
                <p className="text-2xl font-bold">{SAMPLE_FACILITIES.length}</p>
                <p className="text-xs text-red-400">
                  {SAMPLE_FACILITIES.filter(f => f.covenant_status === 'breach').length} in breach
                </p>
              </div>
              <div className="h-10 w-10 rounded-full bg-purple-500/20 flex items-center justify-center">
                <Building2 className="h-5 w-5 text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="bg-card border-border mb-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search borrowers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="watchlist">Watchlist</SelectItem>
                <SelectItem value="default">Default</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Facility Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="abl">ABL Revolver</SelectItem>
                <SelectItem value="term loan">Term Loan</SelectItem>
                <SelectItem value="delayed">Delayed Draw</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Facilities Table */}
      <Card className="bg-card border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Borrower</TableHead>
              <TableHead>Facility Type</TableHead>
              <TableHead className="text-right">Commitment</TableHead>
              <TableHead className="text-right">Outstanding</TableHead>
              <TableHead className="text-right">Available</TableHead>
              <TableHead>Rate</TableHead>
              <TableHead>Maturity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Covenants</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredFacilities.map((facility) => (
              <TableRow key={facility.id} className="hover:bg-muted/50 cursor-pointer">
                <TableCell>
                  <div>
                    <p className="font-medium">{facility.borrower_name}</p>
                    <p className="text-xs text-muted-foreground">{facility.industry}</p>
                  </div>
                </TableCell>
                <TableCell>{facility.facility_type}</TableCell>
                <TableCell className="text-right font-mono">
                  {formatCurrency(facility.commitment)}
                </TableCell>
                <TableCell className="text-right font-mono">
                  {formatCurrency(facility.outstanding)}
                </TableCell>
                <TableCell className="text-right font-mono">
                  {formatCurrency(facility.available)}
                </TableCell>
                <TableCell className="text-sm">{facility.interest_rate}</TableCell>
                <TableCell className="text-sm">{formatDate(facility.maturity_date)}</TableCell>
                <TableCell>{getStatusBadge(facility.status)}</TableCell>
                <TableCell>{getCovenantBadge(facility.covenant_status)}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>
                        <Link to={`/credit/facility/${facility.id}`} className="flex items-center w-full">
                          View Details
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem>Upload Financials</DropdownMenuItem>
                      <DropdownMenuItem>Run Covenant Test</DropdownMenuItem>
                      <DropdownMenuItem>Process Draw Request</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
