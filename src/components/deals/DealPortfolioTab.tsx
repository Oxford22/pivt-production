/**
 * DealPortfolioTab Component
 * Portfolio tab dashboard with ontology graph, statistics, and discrepancy tracking
 * Follows Jobs design principles: One question per screen
 * Now integrated with deal-ontology-store via useOntologyTabs hooks
 */

import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Network,
  Layers,
  Shield,
  Activity,
  Download,
  RefreshCw,
  Search,
  LayoutGrid,
  List,
  ZoomIn,
  ZoomOut,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Link2,
  Maximize2,
  Eye,
  Filter,
  Save,
  History,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

// Ontology components
import {
  OntologyNetworkGraph,
  defaultPIVTNodes,
  defaultPIVTConnections,
  defaultPIVTObjectCards,
  NewtonAssistant,
  NewtonFAB,
} from '@/components/ontology';

// Portfolio visualization components
import {
  PortfolioHeader,
  DiscrepancyList,
  ObjectDistributionChart,
  DataQualityGauge,
  EntityCompletenessGrid,
  ActivityTimeline,
} from '@/components/portfolio';

// Ontology integration hooks
import { usePortfolioOntology } from '@/hooks/useOntologyTabs';
import { useSavedViewsStore, VIEW_PRESETS, VIEW_CATEGORIES } from '@/lib/graph/saved-views';
import { useTemporalStore, formatTimestamp } from '@/lib/graph/temporal-versioning';

interface DealPortfolioTabProps {
  dealId: string;
  dealName?: string;
  dealValue?: number;
}

// High contrast colors for the ontology visualization
const C = {
  bg: '#FFFFFF',
  black: '#000000',
  blue: '#2563EB',
  purple: '#7C3AED',
  teal: '#0D9488',
  orange: '#EA580C',
  red: '#DC2626',
  green: '#16A34A',
};

export function DealPortfolioTab({ dealId, dealName, dealValue }: DealPortfolioTabProps) {
  // Ontology data from store
  const {
    portfolioSummary,
    entityBreakdown,
    discrepanciesBySeverity,
    unresolvedDiscrepancies,
    entityCompleteness,
    recentActivity,
    nodes,
    edges,
    peScore,
  } = usePortfolioOntology();
  
  // Saved views
  const {
    savedViews,
    activeViewId,
    currentDisplayOptions,
    currentVisibleNodeTypes,
    saveView,
    loadView,
    applyPreset,
    setDisplayOptions,
    toggleNodeType,
  } = useSavedViewsStore();
  
  // Temporal history
  const { getRecentChanges, viewingAsOf, setViewingAsOf } = useTemporalStore();
  
  // Local state
  const [viewMode, setViewMode] = useState<'graph' | 'stats' | 'quality' | 'activity' | 'history'>('graph');
  const [searchQuery, setSearchQuery] = useState('');
  const [zoom, setZoom] = useState(100);
  const [isNewtonOpen, setIsNewtonOpen] = useState(false);
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  
  // Format currency
  const formatCurrency = (value: number) => {
    if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
    if (value >= 1e3) return `$${(value / 1e3).toFixed(1)}K`;
    return `$${value.toFixed(0)}`;
  };
  
  // Filtered nodes based on search
  const filteredNodes = useMemo(() => {
    if (!searchQuery) return nodes;
    const query = searchQuery.toLowerCase();
    return nodes.filter(node => 
      node.name?.toLowerCase().includes(query) ||
      node.displayName?.toLowerCase().includes(query) ||
      node.type?.toLowerCase().includes(query)
    );
  }, [nodes, searchQuery]);
  
  // Object distribution for chart
  const objectDistribution = useMemo(() => [
    { type: 'party', count: entityBreakdown.parties.length, color: C.blue },
    { type: 'document', count: entityBreakdown.documents.length, color: C.purple },
    { type: 'metric', count: entityBreakdown.metrics.length, color: C.teal },
    { type: 'money', count: entityBreakdown.money.length, color: C.green },
    { type: 'discrepancy', count: entityBreakdown.discrepancies.length, color: C.red },
  ], [entityBreakdown]);
  
  // Handle preset selection
  const handlePresetSelect = useCallback((presetId: string) => {
    applyPreset(presetId);
  }, [applyPreset]);
  
  // Handle save view
  const handleSaveView = useCallback((name: string) => {
    saveView(name, undefined, 'custom');
    setShowSaveDialog(false);
  }, [saveView]);
  
  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header - The One Question: "What's the state of this deal?" */}
      <div className="border-b border-black/10 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div>
              <h2 className="text-2xl font-black text-black tracking-tight">
                {portfolioSummary.dealName || dealName || 'Deal Portfolio'}
              </h2>
              <p className="text-sm text-black/60 mt-1">
                Knowledge Graph • {portfolioSummary.totalObjects} objects • {portfolioSummary.totalRelationships} relationships
              </p>
            </div>
            {peScore > 0 && (
              <Badge 
                variant="outline" 
                className={cn(
                  "text-lg font-bold px-3 py-1",
                  peScore >= 80 ? "border-green-500 text-green-700" :
                  peScore >= 60 ? "border-yellow-500 text-yellow-700" :
                  "border-red-500 text-red-700"
                )}
              >
                PE Score: {peScore}
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            {/* View Presets */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="border-black/20">
                  <Eye className="w-4 h-4 mr-2" />
                  Views
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Presets</DropdownMenuLabel>
                {VIEW_PRESETS.map(preset => (
                  <DropdownMenuItem 
                    key={preset.id}
                    onClick={() => handlePresetSelect(preset.id)}
                  >
                    <span className="mr-2">{preset.icon}</span>
                    {preset.name}
                  </DropdownMenuItem>
                ))}
                {savedViews.length > 0 && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel>Saved Views</DropdownMenuLabel>
                    {savedViews.map(view => (
                      <DropdownMenuItem 
                        key={view.id}
                        onClick={() => loadView(view.id)}
                      >
                        {view.name}
                      </DropdownMenuItem>
                    ))}
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setShowSaveDialog(true)}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Current View
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            {/* History */}
            <Button 
              variant="outline" 
              size="sm" 
              className="border-black/20"
              onClick={() => setViewMode('history')}
            >
              <History className="w-4 h-4 mr-2" />
              History
            </Button>
            
            <Button variant="outline" size="sm" className="border-black/20">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
            <Button variant="outline" size="sm" className="border-black/20">
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        {/* Summary Stats - Jobs Style: Big Numbers */}
        <div className="grid grid-cols-5 gap-4">
          <div className="text-center p-4 bg-black/5 rounded-lg">
            <div className="text-3xl font-black text-black">
              {formatCurrency(portfolioSummary.dealValue || dealValue || 0)}
            </div>
            <div className="text-xs font-bold text-black/60 uppercase tracking-wider mt-1">
              Deal Value
            </div>
          </div>
          <div className="text-center p-4 bg-black/5 rounded-lg">
            <div className="text-3xl font-black text-black">
              {portfolioSummary.completeness}%
            </div>
            <div className="text-xs font-bold text-black/60 uppercase tracking-wider mt-1">
              Complete
            </div>
          </div>
          <div className="text-center p-4 bg-black/5 rounded-lg">
            <div className={cn(
              "text-3xl font-black",
              unresolvedDiscrepancies > 0 ? "text-red-600" : "text-green-600"
            )}>
              {unresolvedDiscrepancies}
            </div>
            <div className="text-xs font-bold text-black/60 uppercase tracking-wider mt-1">
              Discrepancies
            </div>
          </div>
          <div className="text-center p-4 bg-black/5 rounded-lg">
            <div className="text-3xl font-black text-black">
              {portfolioSummary.totalObjects}
            </div>
            <div className="text-xs font-bold text-black/60 uppercase tracking-wider mt-1">
              Objects
            </div>
          </div>
          <div className="text-center p-4 bg-black/5 rounded-lg">
            <div className="text-3xl font-black text-black">
              {portfolioSummary.totalRelationships}
            </div>
            <div className="text-xs font-bold text-black/60 uppercase tracking-wider mt-1">
              Links
            </div>
          </div>
        </div>
        
        {/* Discrepancy Alert */}
        {unresolvedDiscrepancies > 0 && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <div className="flex-1">
              <span className="font-bold text-red-800">
                {discrepanciesBySeverity.critical.length} critical
              </span>
              {discrepanciesBySeverity.high.length > 0 && (
                <span className="text-red-700">
                  , {discrepanciesBySeverity.high.length} high
                </span>
              )}
              {discrepanciesBySeverity.medium.length > 0 && (
                <span className="text-red-600">
                  , {discrepanciesBySeverity.medium.length} medium
                </span>
              )}
              <span className="text-red-600"> priority discrepancies require attention</span>
            </div>
            <Button 
              size="sm" 
              variant="destructive"
              onClick={() => setViewMode('quality')}
            >
              Review Now
            </Button>
          </div>
        )}
      </div>
      
      {/* View Mode Tabs */}
      <div className="border-b border-black/10 px-6 py-2">
        <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as any)}>
          <TabsList className="bg-black/5">
            <TabsTrigger value="graph" className="data-[state=active]:bg-black data-[state=active]:text-white">
              <Network className="w-4 h-4 mr-2" />
              Knowledge Graph
            </TabsTrigger>
            <TabsTrigger value="stats" className="data-[state=active]:bg-black data-[state=active]:text-white">
              <Layers className="w-4 h-4 mr-2" />
              Statistics
            </TabsTrigger>
            <TabsTrigger value="quality" className="data-[state=active]:bg-black data-[state=active]:text-white">
              <Shield className="w-4 h-4 mr-2" />
              Data Quality
              {unresolvedDiscrepancies > 0 && (
                <Badge variant="destructive" className="ml-2 h-5 px-1.5">
                  {unresolvedDiscrepancies}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="activity" className="data-[state=active]:bg-black data-[state=active]:text-white">
              <Activity className="w-4 h-4 mr-2" />
              Activity
            </TabsTrigger>
            <TabsTrigger value="history" className="data-[state=active]:bg-black data-[state=active]:text-white">
              <History className="w-4 h-4 mr-2" />
              History
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      
      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          {/* Graph View */}
          {viewMode === 'graph' && (
            <motion.div
              key="graph"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full relative"
            >
              {/* Search & Controls */}
              <div className="absolute top-4 left-4 right-4 z-10 flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/40" />
                  <Input
                    placeholder="Search objects..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-white/90 backdrop-blur border-black/20"
                  />
                </div>
                
                {/* Node Type Filters */}
                <div className="flex items-center gap-1 bg-white/90 backdrop-blur rounded-lg p-1 border border-black/20">
                  {['party', 'document', 'metric', 'money', 'discrepancy'].map(type => (
                    <Button
                      key={type}
                      variant={currentVisibleNodeTypes.includes(type) ? 'default' : 'ghost'}
                      size="sm"
                      className={cn(
                        "h-7 px-2 text-xs capitalize",
                        currentVisibleNodeTypes.includes(type) && "bg-black text-white"
                      )}
                      onClick={() => toggleNodeType(type)}
                    >
                      {type}
                    </Button>
                  ))}
                </div>
                
                {/* Zoom Controls */}
                <div className="flex items-center gap-1 bg-white/90 backdrop-blur rounded-lg p-1 border border-black/20">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0"
                    onClick={() => setZoom(Math.max(50, zoom - 10))}
                  >
                    <ZoomOut className="w-4 h-4" />
                  </Button>
                  <span className="text-xs font-bold w-12 text-center">{zoom}%</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0"
                    onClick={() => setZoom(Math.min(200, zoom + 10))}
                  >
                    <ZoomIn className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              {/* Ontology Network Graph */}
              <div className="h-full" style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center' }}>
                <OntologyNetworkGraph
                  nodes={defaultPIVTNodes}
                  connections={defaultPIVTConnections}
                  objectCards={defaultPIVTObjectCards}
                  stats={{
                    readyAmount: portfolioSummary.dealValue || 0,
                    blockedAmount: unresolvedDiscrepancies * 100000, // Estimate
                    objectCount: portfolioSummary.totalObjects,
                    linkCount: portfolioSummary.totalRelationships,
                  }}
                  onNodeClick={(node) => console.log('Node clicked:', node)}
                />
              </div>
              
              {/* Newton AI FAB */}
              <NewtonFAB
                isOpen={isNewtonOpen}
                onClick={() => setIsNewtonOpen(!isNewtonOpen)}
              />
              
              {/* Newton Assistant Panel */}
              <AnimatePresence>
                {isNewtonOpen && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="absolute bottom-20 right-6 w-96"
                  >
                    <NewtonAssistant onClose={() => setIsNewtonOpen(false)} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
          
          {/* Statistics View */}
          {viewMode === 'stats' && (
            <motion.div
              key="stats"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full p-6 overflow-auto"
            >
              <div className="grid grid-cols-2 gap-6">
                {/* Object Distribution */}
                <Card className="border-black/10">
                  <CardHeader>
                    <CardTitle className="text-lg font-black">Object Distribution</CardTitle>
                    <CardDescription>Breakdown by entity type</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ObjectDistributionChart data={objectDistribution} />
                  </CardContent>
                </Card>
                
                {/* Entity Completeness */}
                <Card className="border-black/10">
                  <CardHeader>
                    <CardTitle className="text-lg font-black">Entity Completeness</CardTitle>
                    <CardDescription>Data completeness by type</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <EntityCompletenessGrid data={entityCompleteness} />
                  </CardContent>
                </Card>
                
                {/* Parties */}
                <Card className="border-black/10">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-lg font-black">Parties</CardTitle>
                      <CardDescription>{entityBreakdown.parties.length} entities</CardDescription>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant={layoutMode === 'grid' ? 'default' : 'ghost'}
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => setLayoutMode('grid')}
                      >
                        <LayoutGrid className="w-4 h-4" />
                      </Button>
                      <Button
                        variant={layoutMode === 'list' ? 'default' : 'ghost'}
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => setLayoutMode('list')}
                      >
                        <List className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-64">
                      {layoutMode === 'grid' ? (
                        <div className="grid grid-cols-2 gap-2">
                          {entityBreakdown.parties.slice(0, 10).map(party => (
                            <div
                              key={party.id}
                              className="p-3 bg-black/5 rounded-lg hover:bg-black/10 cursor-pointer transition-colors"
                            >
                              <div className="font-bold text-sm truncate">
                                {party.name || party.displayName}
                              </div>
                              <div className="text-xs text-black/60 capitalize">
                                {party.partyType || party.role || 'Party'}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {entityBreakdown.parties.slice(0, 10).map(party => (
                            <div
                              key={party.id}
                              className="flex items-center justify-between p-2 hover:bg-black/5 rounded cursor-pointer"
                            >
                              <span className="font-medium text-sm">
                                {party.name || party.displayName}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {party.partyType || party.role || 'Party'}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      )}
                    </ScrollArea>
                  </CardContent>
                </Card>
                
                {/* Documents */}
                <Card className="border-black/10">
                  <CardHeader>
                    <CardTitle className="text-lg font-black">Documents</CardTitle>
                    <CardDescription>{entityBreakdown.documents.length} documents</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-64">
                      <div className="space-y-2">
                        {entityBreakdown.documents.slice(0, 10).map(doc => (
                          <div
                            key={doc.id}
                            className="flex items-center gap-3 p-2 hover:bg-black/5 rounded cursor-pointer"
                          >
                            <div className="w-8 h-8 bg-purple-100 rounded flex items-center justify-center">
                              <span className="text-xs font-bold text-purple-700">
                                {doc.docType?.substring(0, 2).toUpperCase() || 'DC'}
                              </span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm truncate">
                                {doc.name || doc.displayName}
                              </div>
                              <div className="text-xs text-black/60">
                                {doc.pageCount ? `${doc.pageCount} pages` : 'Document'}
                              </div>
                            </div>
                            {doc.confidence && (
                              <Badge 
                                variant="outline" 
                                className={cn(
                                  "text-xs",
                                  doc.confidence >= 0.9 ? "border-green-500 text-green-700" :
                                  doc.confidence >= 0.7 ? "border-yellow-500 text-yellow-700" :
                                  "border-red-500 text-red-700"
                                )}
                              >
                                {Math.round(doc.confidence * 100)}%
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          )}
          
          {/* Quality View */}
          {viewMode === 'quality' && (
            <motion.div
              key="quality"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full p-6 overflow-auto"
            >
              <div className="grid grid-cols-3 gap-6">
                {/* Data Quality Gauge */}
                <Card className="border-black/10">
                  <CardHeader>
                    <CardTitle className="text-lg font-black">Data Quality Score</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <DataQualityGauge 
                      score={portfolioSummary.completeness}
                      completeness={portfolioSummary.completeness}
                      verification={85}
                      crossReference={unresolvedDiscrepancies === 0 ? 100 : Math.max(0, 100 - unresolvedDiscrepancies * 5)}
                    />
                  </CardContent>
                </Card>
                
                {/* Entity Completeness */}
                <Card className="border-black/10 col-span-2">
                  <CardHeader>
                    <CardTitle className="text-lg font-black">Completeness by Entity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <EntityCompletenessGrid data={entityCompleteness} />
                  </CardContent>
                </Card>
                
                {/* Discrepancy List */}
                <Card className="border-black/10 col-span-3">
                  <CardHeader>
                    <CardTitle className="text-lg font-black flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-red-600" />
                      Discrepancies
                      <Badge variant="destructive">{unresolvedDiscrepancies}</Badge>
                    </CardTitle>
                    <CardDescription>
                      Data conflicts requiring resolution
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <DiscrepancyList 
                      discrepancies={[
                        ...discrepanciesBySeverity.critical,
                        ...discrepanciesBySeverity.high,
                        ...discrepanciesBySeverity.medium,
                        ...discrepanciesBySeverity.low,
                      ]}
                    />
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          )}
          
          {/* Activity View */}
          {viewMode === 'activity' && (
            <motion.div
              key="activity"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full p-6 overflow-auto"
            >
              <Card className="border-black/10">
                <CardHeader>
                  <CardTitle className="text-lg font-black">Recent Activity</CardTitle>
                  <CardDescription>Changes to the knowledge graph</CardDescription>
                </CardHeader>
                <CardContent>
                  <ActivityTimeline activities={recentActivity} />
                </CardContent>
              </Card>
            </motion.div>
          )}
          
          {/* History View */}
          {viewMode === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full p-6 overflow-auto"
            >
              <Card className="border-black/10">
                <CardHeader>
                  <CardTitle className="text-lg font-black flex items-center gap-2">
                    <History className="w-5 h-5" />
                    Version History
                  </CardTitle>
                  <CardDescription>
                    Track changes over time • {viewingAsOf ? `Viewing as of ${formatTimestamp(viewingAsOf)}` : 'Current state'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Time travel controls */}
                    <div className="flex items-center gap-4 p-4 bg-black/5 rounded-lg">
                      <span className="text-sm font-bold">Time Travel:</span>
                      <Button
                        variant={!viewingAsOf ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setViewingAsOf(null)}
                      >
                        Current
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const yesterday = new Date();
                          yesterday.setDate(yesterday.getDate() - 1);
                          setViewingAsOf(yesterday.toISOString());
                        }}
                      >
                        Yesterday
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const lastWeek = new Date();
                          lastWeek.setDate(lastWeek.getDate() - 7);
                          setViewingAsOf(lastWeek.toISOString());
                        }}
                      >
                        Last Week
                      </Button>
                    </div>
                    
                    {/* Recent changes */}
                    <ScrollArea className="h-96">
                      <div className="space-y-2">
                        {recentActivity.map((change, index) => (
                          <div
                            key={change.id || index}
                            className="flex items-start gap-3 p-3 hover:bg-black/5 rounded-lg cursor-pointer"
                          >
                            <div className={cn(
                              "w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold",
                              change.changeType === 'create' ? 'bg-green-500' :
                              change.changeType === 'update' ? 'bg-blue-500' :
                              change.changeType === 'delete' ? 'bg-red-500' :
                              change.changeType === 'resolve' ? 'bg-purple-500' :
                              'bg-gray-500'
                            )}>
                              {change.changeType?.charAt(0).toUpperCase() || '?'}
                            </div>
                            <div className="flex-1">
                              <div className="font-medium text-sm">
                                {change.changeType?.charAt(0).toUpperCase() + change.changeType?.slice(1) || 'Change'}: {change.entityType}
                              </div>
                              <div className="text-xs text-black/60">
                                {change.fieldPath && `Field: ${change.fieldPath}`}
                                {change.reason && ` • ${change.reason}`}
                              </div>
                              <div className="text-xs text-black/40 mt-1">
                                {formatTimestamp(change.timestamp)}
                                {change.userName && ` by ${change.userName}`}
                              </div>
                            </div>
                            {change.source && (
                              <Badge variant="outline" className="text-xs">
                                {change.source}
                              </Badge>
                            )}
                          </div>
                        ))}
                        {recentActivity.length === 0 && (
                          <div className="text-center py-8 text-black/40">
                            No changes recorded yet
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default DealPortfolioTab;
