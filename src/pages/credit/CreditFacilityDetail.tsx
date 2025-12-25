import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft,
  Building2, 
  DollarSign,
  Calendar,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  FileText,
  Upload,
  Download,
  MoreHorizontal,
  ChevronRight,
  RefreshCw,
  PieChart,
  BarChart3,
  Activity
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// Sample facility data
const SAMPLE_FACILITY = {
  id: 'fac_001',
  borrower_name: 'Apex Manufacturing Co.',
  borrower_address: '123 Industrial Parkway, Chicago, IL 60601',
  facility_type: 'ABL Revolver',
  commitment: 50000000,
  outstanding: 32000000,
  available: 18000000,
  interest_rate: 'SOFR + 275bps',
  current_rate: 8.08,
  maturity_date: '2026-06-15',
  closing_date: '2023-06-15',
  status: 'active',
  covenant_status: 'compliant',
  agent_bank: 'JPMorgan Chase',
  industry: 'Manufacturing',
  description: 'Senior secured asset-based revolving credit facility',
  covenants: [
    { name: 'Fixed Charge Coverage Ratio', type: 'financial', threshold: '≥ 1.10x', current: '1.35x', status: 'compliant', headroom: '22.7%' },
    { name: 'Total Leverage Ratio', type: 'financial', threshold: '≤ 3.50x', current: '2.85x', status: 'compliant', headroom: '18.6%' },
    { name: 'Minimum EBITDA', type: 'financial', threshold: '≥ $12M', current: '$14.2M', status: 'compliant', headroom: '18.3%' },
    { name: 'Borrowing Base Certificate', type: 'reporting', threshold: 'Monthly', current: 'Current', status: 'compliant', headroom: 'N/A' },
    { name: 'Financial Statements', type: 'reporting', threshold: 'Quarterly', current: 'Current', status: 'compliant', headroom: 'N/A' },
  ],
  borrowing_base: {
    eligible_ar: 28000000,
    ar_advance_rate: 0.85,
    ar_availability: 23800000,
    eligible_inventory: 15000000,
    inventory_advance_rate: 0.50,
    inventory_availability: 7500000,
    total_availability: 31300000,
    less_outstanding: 32000000,
    net_availability: 18000000,
    as_of_date: '2024-02-15'
  },
  recent_draws: [
    { date: '2024-01-15', amount: 5000000, type: 'Draw', purpose: 'Working capital' },
    { date: '2024-01-02', amount: -3000000, type: 'Paydown', purpose: 'Excess cash sweep' },
    { date: '2023-12-15', amount: 8000000, type: 'Draw', purpose: 'Inventory build' },
  ],
  documents: [
    { name: 'Credit Agreement', date: '2023-06-15', type: 'Legal' },
    { name: 'Q4 2023 Financials', date: '2024-01-30', type: 'Financial' },
    { name: 'Feb 2024 BBC', date: '2024-02-15', type: 'Borrowing Base' },
    { name: 'Compliance Certificate Q4', date: '2024-01-30', type: 'Compliance' },
  ]
};

const formatCurrency = (amount: number) => {
  if (Math.abs(amount) >= 1000000) {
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

export default function CreditFacilityDetail() {
  const { facilityId } = useParams();
  const [activeTab, setActiveTab] = useState('overview');
  const facility = SAMPLE_FACILITY;

  const utilizationPercent = (facility.outstanding / facility.commitment) * 100;

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <div className="mb-6">
        <Link to="/credit/facilities" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Facilities
        </Link>
        
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold">{facility.borrower_name}</h1>
              <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Active</Badge>
            </div>
            <p className="text-muted-foreground">{facility.facility_type} • {facility.agent_bank}</p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline">
              <Upload className="h-4 w-4 mr-2" />
              Upload Document
            </Button>
            <Button variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Run Covenant Test
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <DollarSign className="h-4 w-4 mr-2" />
              Process Draw
            </Button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground mb-1">Commitment</p>
            <p className="text-2xl font-bold">{formatCurrency(facility.commitment)}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground mb-1">Outstanding</p>
            <p className="text-2xl font-bold">{formatCurrency(facility.outstanding)}</p>
            <Progress value={utilizationPercent} className="h-2 mt-2" />
            <p className="text-xs text-muted-foreground mt-1">{utilizationPercent.toFixed(1)}% utilized</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground mb-1">Available</p>
            <p className="text-2xl font-bold text-green-400">{formatCurrency(facility.available)}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground mb-1">Current Rate</p>
            <p className="text-2xl font-bold">{facility.current_rate.toFixed(2)}%</p>
            <p className="text-xs text-muted-foreground">{facility.interest_rate}</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="covenants">Covenants</TabsTrigger>
          <TabsTrigger value="borrowing-base">Borrowing Base</TabsTrigger>
          <TabsTrigger value="draws">Draws & Payments</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Facility Details */}
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg">Facility Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Facility Type</p>
                    <p className="font-medium">{facility.facility_type}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Industry</p>
                    <p className="font-medium">{facility.industry}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Closing Date</p>
                    <p className="font-medium">{formatDate(facility.closing_date)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Maturity Date</p>
                    <p className="font-medium">{formatDate(facility.maturity_date)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Agent Bank</p>
                    <p className="font-medium">{facility.agent_bank}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Interest Rate</p>
                    <p className="font-medium">{facility.interest_rate}</p>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Description</p>
                  <p className="font-medium">{facility.description}</p>
                </div>
              </CardContent>
            </Card>

            {/* Covenant Summary */}
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-lg flex items-center justify-between">
                  Covenant Summary
                  <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    All Compliant
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {facility.covenants.filter(c => c.type === 'financial').map((covenant, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div>
                        <p className="font-medium text-sm">{covenant.name}</p>
                        <p className="text-xs text-muted-foreground">Threshold: {covenant.threshold}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-medium">{covenant.current}</p>
                        <p className="text-xs text-green-400">Headroom: {covenant.headroom}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card className="bg-card border-border lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Purpose</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {facility.recent_draws.map((draw, idx) => (
                      <TableRow key={idx}>
                        <TableCell>{formatDate(draw.date)}</TableCell>
                        <TableCell>
                          <Badge variant={draw.type === 'Draw' ? 'default' : 'outline'}>
                            {draw.type}
                          </Badge>
                        </TableCell>
                        <TableCell className={`font-mono ${draw.amount > 0 ? 'text-red-400' : 'text-green-400'}`}>
                          {draw.amount > 0 ? '+' : ''}{formatCurrency(draw.amount)}
                        </TableCell>
                        <TableCell>{draw.purpose}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="covenants">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg">Covenant Compliance</CardTitle>
              <CardDescription>Financial and reporting covenants for this facility</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Covenant</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Threshold</TableHead>
                    <TableHead>Current</TableHead>
                    <TableHead>Headroom</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {facility.covenants.map((covenant, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{covenant.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">{covenant.type}</Badge>
                      </TableCell>
                      <TableCell className="font-mono">{covenant.threshold}</TableCell>
                      <TableCell className="font-mono">{covenant.current}</TableCell>
                      <TableCell className="font-mono">{covenant.headroom}</TableCell>
                      <TableCell>
                        {covenant.status === 'compliant' ? (
                          <div className="flex items-center gap-1 text-green-400">
                            <CheckCircle className="h-4 w-4" />
                            <span>Compliant</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-red-400">
                            <AlertTriangle className="h-4 w-4" />
                            <span>Breach</span>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="borrowing-base">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg">Borrowing Base Certificate</CardTitle>
              <CardDescription>As of {formatDate(facility.borrowing_base.as_of_date)}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Accounts Receivable */}
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <h4 className="font-medium mb-3">Accounts Receivable</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Eligible A/R</span>
                        <span className="font-mono">{formatCurrency(facility.borrowing_base.eligible_ar)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Advance Rate</span>
                        <span className="font-mono">{(facility.borrowing_base.ar_advance_rate * 100).toFixed(0)}%</span>
                      </div>
                      <div className="flex justify-between font-medium border-t pt-2">
                        <span>A/R Availability</span>
                        <span className="font-mono">{formatCurrency(facility.borrowing_base.ar_availability)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Inventory */}
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <h4 className="font-medium mb-3">Inventory</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Eligible Inventory</span>
                        <span className="font-mono">{formatCurrency(facility.borrowing_base.eligible_inventory)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Advance Rate</span>
                        <span className="font-mono">{(facility.borrowing_base.inventory_advance_rate * 100).toFixed(0)}%</span>
                      </div>
                      <div className="flex justify-between font-medium border-t pt-2">
                        <span>Inventory Availability</span>
                        <span className="font-mono">{formatCurrency(facility.borrowing_base.inventory_availability)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Summary */}
                <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Total Availability</span>
                      <span className="font-mono">{formatCurrency(facility.borrowing_base.total_availability)}</span>
                    </div>
                    <div className="flex justify-between text-red-400">
                      <span>Less: Outstanding</span>
                      <span className="font-mono">({formatCurrency(facility.borrowing_base.less_outstanding)})</span>
                    </div>
                    <div className="flex justify-between font-bold text-lg border-t pt-2">
                      <span>Net Availability</span>
                      <span className="font-mono text-green-400">{formatCurrency(facility.borrowing_base.net_availability)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="draws">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg">Draws & Payments History</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Purpose</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {facility.recent_draws.map((draw, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{formatDate(draw.date)}</TableCell>
                      <TableCell>
                        <Badge variant={draw.type === 'Draw' ? 'default' : 'outline'}>
                          {draw.type}
                        </Badge>
                      </TableCell>
                      <TableCell className={`font-mono ${draw.amount > 0 ? 'text-red-400' : 'text-green-400'}`}>
                        {draw.amount > 0 ? '+' : ''}{formatCurrency(draw.amount)}
                      </TableCell>
                      <TableCell>{draw.purpose}</TableCell>
                      <TableCell>
                        <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Completed</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg flex items-center justify-between">
                Documents
                <Button variant="outline" size="sm">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {facility.documents.map((doc, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          {doc.name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{doc.type}</Badge>
                      </TableCell>
                      <TableCell>{formatDate(doc.date)}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
