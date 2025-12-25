import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  TrendingUp,
  TrendingDown,
  Calendar,
  Filter,
  Download,
  RefreshCw,
  ChevronRight,
  Building2,
  BarChart3
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// Sample covenant data across portfolio
const COVENANT_DATA = [
  {
    borrower: 'Apex Manufacturing Co.',
    facility_id: 'fac_001',
    covenant: 'Fixed Charge Coverage Ratio',
    threshold: '≥ 1.10x',
    current: 1.35,
    threshold_value: 1.10,
    headroom: 22.7,
    trend: 'up',
    status: 'compliant',
    test_date: '2024-03-31',
    last_test: '2023-12-31'
  },
  {
    borrower: 'Apex Manufacturing Co.',
    facility_id: 'fac_001',
    covenant: 'Total Leverage Ratio',
    threshold: '≤ 3.50x',
    current: 2.85,
    threshold_value: 3.50,
    headroom: 18.6,
    trend: 'down',
    status: 'compliant',
    test_date: '2024-03-31',
    last_test: '2023-12-31'
  },
  {
    borrower: 'TechFlow Solutions Inc.',
    facility_id: 'fac_002',
    covenant: 'Senior Leverage Ratio',
    threshold: '≤ 4.00x',
    current: 3.75,
    threshold_value: 4.00,
    headroom: 6.3,
    trend: 'up',
    status: 'warning',
    test_date: '2024-03-31',
    last_test: '2023-12-31'
  },
  {
    borrower: 'TechFlow Solutions Inc.',
    facility_id: 'fac_002',
    covenant: 'Interest Coverage Ratio',
    threshold: '≥ 2.00x',
    current: 2.15,
    threshold_value: 2.00,
    headroom: 7.5,
    trend: 'down',
    status: 'warning',
    test_date: '2024-03-31',
    last_test: '2023-12-31'
  },
  {
    borrower: 'Healthcare Partners LLC',
    facility_id: 'fac_003',
    covenant: 'Total Leverage Ratio',
    threshold: '≤ 5.00x',
    current: 3.20,
    threshold_value: 5.00,
    headroom: 36.0,
    trend: 'stable',
    status: 'compliant',
    test_date: '2024-03-31',
    last_test: '2023-12-31'
  },
  {
    borrower: 'Retail Brands Group',
    facility_id: 'fac_004',
    covenant: 'Fixed Charge Coverage Ratio',
    threshold: '≥ 1.00x',
    current: 0.85,
    threshold_value: 1.00,
    headroom: -15.0,
    trend: 'down',
    status: 'breach',
    test_date: '2024-03-31',
    last_test: '2023-12-31'
  },
  {
    borrower: 'Retail Brands Group',
    facility_id: 'fac_004',
    covenant: 'Minimum EBITDA',
    threshold: '≥ $8M',
    current: 6.5,
    threshold_value: 8.0,
    headroom: -18.75,
    trend: 'down',
    status: 'breach',
    test_date: '2024-03-31',
    last_test: '2023-12-31'
  },
  {
    borrower: 'Industrial Services Corp.',
    facility_id: 'fac_005',
    covenant: 'Net Leverage Ratio',
    threshold: '≤ 3.00x',
    current: 2.45,
    threshold_value: 3.00,
    headroom: 18.3,
    trend: 'stable',
    status: 'compliant',
    test_date: '2024-03-31',
    last_test: '2023-12-31'
  }
];

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'compliant':
      return (
        <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
          <CheckCircle className="h-3 w-3 mr-1" />
          Compliant
        </Badge>
      );
    case 'warning':
      return (
        <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
          <AlertTriangle className="h-3 w-3 mr-1" />
          Warning
        </Badge>
      );
    case 'breach':
      return (
        <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
          <AlertTriangle className="h-3 w-3 mr-1" />
          Breach
        </Badge>
      );
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

const getTrendIcon = (trend: string) => {
  switch (trend) {
    case 'up':
      return <TrendingUp className="h-4 w-4 text-green-400" />;
    case 'down':
      return <TrendingDown className="h-4 w-4 text-red-400" />;
    default:
      return <span className="text-muted-foreground">—</span>;
  }
};

export default function CovenantMonitoring() {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [borrowerFilter, setBorrowerFilter] = useState<string>('all');

  // Calculate summary stats
  const totalCovenants = COVENANT_DATA.length;
  const compliantCount = COVENANT_DATA.filter(c => c.status === 'compliant').length;
  const warningCount = COVENANT_DATA.filter(c => c.status === 'warning').length;
  const breachCount = COVENANT_DATA.filter(c => c.status === 'breach').length;

  // Get unique borrowers
  const borrowers = [...new Set(COVENANT_DATA.map(c => c.borrower))];

  // Filter data
  const filteredData = COVENANT_DATA.filter(c => {
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchesBorrower = borrowerFilter === 'all' || c.borrower === borrowerFilter;
    return matchesStatus && matchesBorrower;
  });

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Covenant Monitoring</h1>
          <p className="text-muted-foreground">Track covenant compliance across your portfolio</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700">
            <RefreshCw className="h-4 w-4 mr-2" />
            Run All Tests
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Covenants</p>
                <p className="text-2xl font-bold">{totalCovenants}</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                <BarChart3 className="h-5 w-5 text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Compliant</p>
                <p className="text-2xl font-bold text-green-400">{compliantCount}</p>
                <Progress value={(compliantCount / totalCovenants) * 100} className="h-1 mt-2" />
              </div>
              <div className="h-10 w-10 rounded-full bg-green-500/20 flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Warning</p>
                <p className="text-2xl font-bold text-yellow-400">{warningCount}</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-yellow-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">In Breach</p>
                <p className="text-2xl font-bold text-red-400">{breachCount}</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-red-500/20 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-red-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts Section */}
      {breachCount > 0 && (
        <Card className="bg-red-500/10 border-red-500/30 mb-6">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-red-400 mt-0.5" />
              <div>
                <h3 className="font-medium text-red-400">Covenant Breaches Detected</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {breachCount} covenant(s) are currently in breach. Immediate attention required.
                </p>
                <div className="flex gap-2 mt-3">
                  {COVENANT_DATA.filter(c => c.status === 'breach').map((c, idx) => (
                    <Link key={idx} to={`/credit/facility/${c.facility_id}`}>
                      <Badge variant="outline" className="cursor-pointer hover:bg-muted">
                        {c.borrower} - {c.covenant}
                      </Badge>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card className="bg-card border-border mb-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="compliant">Compliant</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="breach">Breach</SelectItem>
              </SelectContent>
            </Select>
            <Select value={borrowerFilter} onValueChange={setBorrowerFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Borrower" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Borrowers</SelectItem>
                {borrowers.map(b => (
                  <SelectItem key={b} value={b}>{b}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Covenant Table */}
      <Card className="bg-card border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Borrower</TableHead>
              <TableHead>Covenant</TableHead>
              <TableHead>Threshold</TableHead>
              <TableHead className="text-right">Current</TableHead>
              <TableHead className="text-right">Headroom</TableHead>
              <TableHead>Trend</TableHead>
              <TableHead>Next Test</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredData.map((covenant, idx) => (
              <TableRow key={idx} className={covenant.status === 'breach' ? 'bg-red-500/5' : ''}>
                <TableCell>
                  <Link to={`/credit/facility/${covenant.facility_id}`} className="hover:underline">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{covenant.borrower}</span>
                    </div>
                  </Link>
                </TableCell>
                <TableCell>{covenant.covenant}</TableCell>
                <TableCell className="font-mono text-sm">{covenant.threshold}</TableCell>
                <TableCell className="text-right font-mono">
                  {typeof covenant.current === 'number' && covenant.current < 10 
                    ? `${covenant.current.toFixed(2)}x` 
                    : `$${covenant.current}M`}
                </TableCell>
                <TableCell className={`text-right font-mono ${covenant.headroom < 0 ? 'text-red-400' : covenant.headroom < 10 ? 'text-yellow-400' : 'text-green-400'}`}>
                  {covenant.headroom > 0 ? '+' : ''}{covenant.headroom.toFixed(1)}%
                </TableCell>
                <TableCell>{getTrendIcon(covenant.trend)}</TableCell>
                <TableCell className="text-sm">{formatDate(covenant.test_date)}</TableCell>
                <TableCell>{getStatusBadge(covenant.status)}</TableCell>
                <TableCell>
                  <Link to={`/credit/facility/${covenant.facility_id}`}>
                    <Button variant="ghost" size="icon">
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
