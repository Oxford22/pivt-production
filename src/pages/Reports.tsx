// /src/pages/Reports.tsx
// Report generation and export center

import React, { useState } from 'react';
import {
  FileText, Download, Printer, FileSpreadsheet, File,
  TrendingUp, Building2, Users, AlertTriangle, Calendar,
  Clock, CheckCircle, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  generateCreditPortfolioReport,
  generateTreasuryFundReport,
  generateAlertReport,
  downloadReport,
  printReport,
  type ReportData,
  type ExportFormat,
} from '@/lib/reports/reportGenerator';

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  category: 'credit' | 'treasury' | 'compliance' | 'operations';
  icon: React.ElementType;
  generator: () => Promise<ReportData>;
}

const reportTemplates: ReportTemplate[] = [
  {
    id: 'credit_portfolio',
    name: 'Credit Portfolio Summary',
    description: 'Complete portfolio overview with facility details, covenant status, and concentration analysis',
    category: 'credit',
    icon: Building2,
    generator: generateCreditPortfolioReport,
  },
  {
    id: 'treasury_fund',
    name: 'Treasury Fund Report',
    description: 'Fund performance metrics, LP summary, and cash position analysis',
    category: 'treasury',
    icon: TrendingUp,
    generator: generateTreasuryFundReport,
  },
  {
    id: 'alert_summary',
    name: 'Alert Summary',
    description: 'Current alerts, action items, and compliance notifications',
    category: 'compliance',
    icon: AlertTriangle,
    generator: generateAlertReport,
  },
];

export default function Reports() {
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('pdf');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedReport, setGeneratedReport] = useState<ReportData | null>(null);
  const [recentReports, setRecentReports] = useState<{ name: string; date: string; format: string }[]>([]);

  const handleGenerateReport = async (template: ReportTemplate) => {
    setIsGenerating(true);
    setSelectedReport(template.id);
    try {
      const report = await template.generator();
      setGeneratedReport(report);
      toast.success(`${template.name} generated successfully`);
    } catch (error) {
      console.error('Failed to generate report:', error);
      toast.error('Failed to generate report');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!generatedReport) return;
    
    const filename = `${generatedReport.title.toLowerCase().replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}`;
    downloadReport(generatedReport, exportFormat, filename);
    
    setRecentReports(prev => [
      { name: generatedReport.title, date: new Date().toLocaleString(), format: exportFormat.toUpperCase() },
      ...prev.slice(0, 4),
    ]);
    
    toast.success(`Report downloaded as ${exportFormat.toUpperCase()}`);
  };

  const handlePrint = () => {
    if (!generatedReport) return;
    printReport(generatedReport);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <FileText className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Reports</h1>
                <p className="text-sm text-muted-foreground">Generate and export platform reports</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Report Templates */}
          <div className="lg:col-span-2 space-y-6">
            <Tabs defaultValue="all" className="space-y-4">
              <TabsList>
                <TabsTrigger value="all">All Reports</TabsTrigger>
                <TabsTrigger value="credit">Credit</TabsTrigger>
                <TabsTrigger value="treasury">Treasury</TabsTrigger>
                <TabsTrigger value="compliance">Compliance</TabsTrigger>
              </TabsList>

              {['all', 'credit', 'treasury', 'compliance'].map(tab => (
                <TabsContent key={tab} value={tab} className="space-y-4">
                  {reportTemplates
                    .filter(t => tab === 'all' || t.category === tab)
                    .map(template => {
                      const Icon = template.icon;
                      const isSelected = selectedReport === template.id;
                      
                      return (
                        <Card 
                          key={template.id}
                          className={`cursor-pointer transition-all hover:border-primary/50 ${isSelected ? 'border-primary ring-1 ring-primary' : ''}`}
                          onClick={() => handleGenerateReport(template)}
                        >
                          <CardContent className="py-4">
                            <div className="flex items-start gap-4">
                              <div className={`p-3 rounded-lg ${isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                                <Icon className="h-6 w-6" />
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h3 className="font-semibold">{template.name}</h3>
                                  <Badge variant="outline" className="text-xs capitalize">
                                    {template.category}
                                  </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">{template.description}</p>
                              </div>
                              <Button 
                                variant={isSelected ? 'default' : 'outline'} 
                                size="sm"
                                disabled={isGenerating && selectedReport === template.id}
                              >
                                {isGenerating && selectedReport === template.id ? (
                                  <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Generating...
                                  </>
                                ) : (
                                  'Generate'
                                )}
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                </TabsContent>
              ))}
            </Tabs>

            {/* Generated Report Preview */}
            {generatedReport && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>{generatedReport.title}</CardTitle>
                      <CardDescription>{generatedReport.subtitle}</CardDescription>
                    </div>
                    <Badge variant="outline" className="text-green-600">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Ready
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    Generated: {new Date(generatedReport.generatedAt).toLocaleString()}
                  </div>

                  {/* Report Sections Preview */}
                  <div className="border rounded-lg p-4 bg-muted/30 max-h-96 overflow-y-auto">
                    {generatedReport.sections.map((section, idx) => (
                      <div key={idx} className="mb-4 last:mb-0">
                        <h4 className="font-medium text-sm mb-2">{section.title}</h4>
                        {section.type === 'summary' && (
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            {Object.entries(section.data).slice(0, 6).map(([key, value]) => (
                              <div key={key} className="flex justify-between">
                                <span className="text-muted-foreground">{key}:</span>
                                <span className="font-medium">{String(value)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {section.type === 'table' && (
                          <div className="text-xs text-muted-foreground">
                            {section.data.rows?.length || 0} rows
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Export Panel */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Export Options</CardTitle>
                <CardDescription>Choose format and download</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Export Format</label>
                  <Select value={exportFormat} onValueChange={(v) => setExportFormat(v as ExportFormat)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pdf">
                        <div className="flex items-center gap-2">
                          <File className="h-4 w-4" />
                          PDF Document
                        </div>
                      </SelectItem>
                      <SelectItem value="excel">
                        <div className="flex items-center gap-2">
                          <FileSpreadsheet className="h-4 w-4" />
                          Excel Spreadsheet
                        </div>
                      </SelectItem>
                      <SelectItem value="csv">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4" />
                          CSV File
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex gap-2">
                  <Button 
                    className="flex-1" 
                    onClick={handleDownload}
                    disabled={!generatedReport}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={handlePrint}
                    disabled={!generatedReport}
                  >
                    <Printer className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Recent Reports */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Reports</CardTitle>
              </CardHeader>
              <CardContent>
                {recentReports.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No reports generated yet
                  </p>
                ) : (
                  <div className="space-y-3">
                    {recentReports.map((report, idx) => (
                      <div key={idx} className="flex items-center justify-between text-sm">
                        <div>
                          <p className="font-medium">{report.name}</p>
                          <p className="text-xs text-muted-foreground">{report.date}</p>
                        </div>
                        <Badge variant="outline">{report.format}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Scheduled Reports */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Scheduled Reports</CardTitle>
                <CardDescription>Automated report delivery</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Weekly Portfolio Summary</p>
                        <p className="text-xs text-muted-foreground">Every Monday 9:00 AM</p>
                      </div>
                    </div>
                    <Badge variant="secondary">Active</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Monthly Covenant Report</p>
                        <p className="text-xs text-muted-foreground">1st of each month</p>
                      </div>
                    </div>
                    <Badge variant="secondary">Active</Badge>
                  </div>
                </div>
                <Button variant="outline" className="w-full mt-4" size="sm">
                  Configure Schedules
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
