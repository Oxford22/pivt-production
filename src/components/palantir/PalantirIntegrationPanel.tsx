import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Database, 
  Play, 
  Search, 
  RefreshCw, 
  Zap, 
  GitBranch, 
  BarChart3,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  AlertCircle
} from 'lucide-react';
import { usePalantirFoundry, PalantirOntology, PalantirAction, PalantirPipeline } from '@/hooks/usePalantirFoundry';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface PalantirIntegrationPanelProps {
  onSyncComplete?: (objects: any[]) => void;
  dealId?: string;
}

interface Deal {
  id: string;
  name: string;
}

export function PalantirIntegrationPanel({ onSyncComplete, dealId }: PalantirIntegrationPanelProps) {
  const {
    isLoading,
    isSyncing,
    lastSyncResult,
    listOntologies,
    listActions,
    executeAction,
    queryObjects,
    syncToPivt,
    syncDealToPalantir,
    listPipelines,
    runPipeline,
  } = usePalantirFoundry();

  const [ontologies, setOntologies] = useState<PalantirOntology[]>([]);
  const [selectedOntology, setSelectedOntology] = useState<string | null>(null);
  const [actions, setActions] = useState<PalantirAction[]>([]);
  const [pipelines, setPipelines] = useState<PalantirPipeline[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [queryResults, setQueryResults] = useState<any[]>([]);
  const [selectedObjectType, setSelectedObjectType] = useState('');
  
  // Bi-directional sync state
  const [deals, setDeals] = useState<Deal[]>([]);
  const [selectedDealId, setSelectedDealId] = useState<string>(dealId || '');
  const [syncDirection, setSyncDirection] = useState<'pull' | 'push' | 'both'>('both');

  useEffect(() => {
    loadOntologies();
    loadDeals();
  }, []);

  useEffect(() => {
    if (selectedOntology) {
      loadActions();
      loadPipelines();
    }
  }, [selectedOntology]);

  const loadOntologies = async () => {
    const result = await listOntologies();
    if (result) setOntologies(result);
  };

  const loadDeals = async () => {
    const { data } = await supabase.from('deals').select('id, name').order('created_at', { ascending: false });
    if (data) setDeals(data);
  };

  const loadActions = async () => {
    if (!selectedOntology) return;
    const result = await listActions(selectedOntology);
    if (result) setActions(result);
  };

  const loadPipelines = async () => {
    const result = await listPipelines();
    if (result) setPipelines(result);
  };

  const handleExecuteAction = async (actionType: string) => {
    if (!selectedOntology) return;
    await executeAction(selectedOntology, actionType);
  };

  const handleQuery = async () => {
    if (!selectedOntology || !selectedObjectType || !searchQuery) return;
    const results = await queryObjects(selectedOntology, selectedObjectType, searchQuery);
    if (results) setQueryResults(results);
  };

  const handlePullFromPalantir = async () => {
    if (!selectedOntology || !selectedObjectType) return;
    const objects = await syncToPivt(selectedOntology, selectedObjectType);
    if (objects && onSyncComplete) {
      onSyncComplete(objects);
    }
  };

  const handlePushToPalantir = async () => {
    if (!selectedOntology || !selectedDealId) return;
    await syncDealToPalantir(selectedOntology, selectedDealId);
  };

  const handleBiDirectionalSync = async () => {
    if (!selectedOntology || !selectedDealId) return;
    
    if (syncDirection === 'pull' || syncDirection === 'both') {
      if (selectedObjectType) {
        await syncToPivt(selectedOntology, selectedObjectType);
      }
    }
    
    if (syncDirection === 'push' || syncDirection === 'both') {
      await syncDealToPalantir(selectedOntology, selectedDealId);
    }
  };

  const handleRunPipeline = async (pipelineRid: string) => {
    await runPipeline(pipelineRid);
    loadPipelines();
  };

  const getPipelineStatusIcon = (status: string) => {
    switch (status) {
      case 'SUCCEEDED': return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'FAILED': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'RUNNING': return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
      default: return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getSyncDirectionIcon = () => {
    switch (syncDirection) {
      case 'pull': return <ArrowDown className="h-4 w-4" />;
      case 'push': return <ArrowUp className="h-4 w-4" />;
      case 'both': return <ArrowUpDown className="h-4 w-4" />;
    }
  };

  return (
    <Card className="border border-border bg-white shadow-sm">
      <CardHeader className="pb-3 border-b border-border/50">
        <CardTitle className="flex items-center gap-2 text-base font-medium text-foreground">
          <Database className="h-4 w-4 text-muted-foreground" />
          Palantir Foundry Integration
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <Tabs defaultValue="sync" className="space-y-4">
          <TabsList className="grid w-full grid-cols-5 bg-muted/50">
            <TabsTrigger value="sync" className="text-xs">Sync</TabsTrigger>
            <TabsTrigger value="ontologies" className="text-xs">Ontologies</TabsTrigger>
            <TabsTrigger value="actions" className="text-xs">Actions</TabsTrigger>
            <TabsTrigger value="pipelines" className="text-xs">Pipelines</TabsTrigger>
            <TabsTrigger value="analysis" className="text-xs">Analysis</TabsTrigger>
          </TabsList>

          {/* Bi-directional Sync Tab */}
          <TabsContent value="sync" className="space-y-4">
            <div className="space-y-4">
              {/* Ontology Selection */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Palantir Ontology</label>
                <Select value={selectedOntology || ''} onValueChange={setSelectedOntology}>
                  <SelectTrigger className="text-sm">
                    <SelectValue placeholder="Select ontology..." />
                  </SelectTrigger>
                  <SelectContent>
                    {ontologies.map((ont) => (
                      <SelectItem key={ont.rid} value={ont.rid}>
                        {ont.displayName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Deal Selection */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">PIVT Deal</label>
                <Select value={selectedDealId} onValueChange={setSelectedDealId}>
                  <SelectTrigger className="text-sm">
                    <SelectValue placeholder="Select deal to sync..." />
                  </SelectTrigger>
                  <SelectContent>
                    {deals.map((deal) => (
                      <SelectItem key={deal.id} value={deal.id}>
                        {deal.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Sync Direction */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Sync Direction</label>
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    variant={syncDirection === 'pull' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSyncDirection('pull')}
                    className="text-xs"
                  >
                    <ArrowDown className="h-3 w-3 mr-1" />
                    Pull
                  </Button>
                  <Button
                    variant={syncDirection === 'both' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSyncDirection('both')}
                    className="text-xs"
                  >
                    <ArrowUpDown className="h-3 w-3 mr-1" />
                    Both
                  </Button>
                  <Button
                    variant={syncDirection === 'push' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSyncDirection('push')}
                    className="text-xs"
                  >
                    <ArrowUp className="h-3 w-3 mr-1" />
                    Push
                  </Button>
                </div>
              </div>

              {/* Object Type for Pull */}
              {(syncDirection === 'pull' || syncDirection === 'both') && (
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">Object Type (for pull)</label>
                  <Input
                    placeholder="e.g., Deal, Recipient, Party"
                    value={selectedObjectType}
                    onChange={(e) => setSelectedObjectType(e.target.value)}
                    className="text-sm"
                  />
                </div>
              )}

              {/* Sync Button */}
              <Button 
                onClick={handleBiDirectionalSync} 
                disabled={isSyncing || !selectedOntology || !selectedDealId}
                className="w-full"
                size="lg"
              >
                {isSyncing ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  getSyncDirectionIcon()
                )}
                <span className="ml-2">
                  {syncDirection === 'pull' && 'Pull from Palantir'}
                  {syncDirection === 'push' && 'Push to Palantir'}
                  {syncDirection === 'both' && 'Bi-directional Sync'}
                </span>
              </Button>

              {/* Last Sync Result */}
              {lastSyncResult && (
                <div className="p-3 rounded-lg border border-border/50 bg-muted/30 space-y-2">
                  <p className="text-xs font-medium">Last Sync Result</p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded bg-green-500/10 border border-green-500/20">
                      <p className="text-lg font-semibold text-green-600">{lastSyncResult.created}</p>
                      <p className="text-xs text-muted-foreground">Created</p>
                    </div>
                    <div className="p-2 rounded bg-blue-500/10 border border-blue-500/20">
                      <p className="text-lg font-semibold text-blue-600">{lastSyncResult.updated}</p>
                      <p className="text-xs text-muted-foreground">Updated</p>
                    </div>
                    <div className="p-2 rounded bg-red-500/10 border border-red-500/20">
                      <p className="text-lg font-semibold text-red-600">{lastSyncResult.failed}</p>
                      <p className="text-xs text-muted-foreground">Failed</p>
                    </div>
                  </div>
                  {lastSyncResult.errors.length > 0 && (
                    <div className="mt-2 p-2 rounded bg-destructive/10 border border-destructive/20">
                      <div className="flex items-center gap-1 text-destructive text-xs mb-1">
                        <AlertCircle className="h-3 w-3" />
                        <span>Errors</span>
                      </div>
                      <ul className="text-xs text-muted-foreground space-y-0.5">
                        {lastSyncResult.errors.slice(0, 3).map((err, i) => (
                          <li key={i} className="truncate">{err}</li>
                        ))}
                        {lastSyncResult.errors.length > 3 && (
                          <li>...and {lastSyncResult.errors.length - 3} more</li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Ontologies Tab */}
          <TabsContent value="ontologies" className="space-y-4">
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={loadOntologies}
                disabled={isLoading}
              >
                <RefreshCw className={cn("h-4 w-4 mr-2", isLoading && "animate-spin")} />
                Refresh
              </Button>
            </div>

            <ScrollArea className="h-[300px]">
              <div className="space-y-2">
                {ontologies.map((ont) => (
                  <div
                    key={ont.rid}
                    onClick={() => setSelectedOntology(ont.rid)}
                    className={cn(
                      "p-3 rounded-lg border cursor-pointer transition-colors",
                      selectedOntology === ont.rid 
                        ? "border-primary bg-primary/5" 
                        : "border-border/50 hover:border-border"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">{ont.displayName}</p>
                        <p className="text-xs text-muted-foreground truncate max-w-[250px]">
                          {ont.rid}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                ))}

                {ontologies.length === 0 && !isLoading && (
                  <p className="text-center text-muted-foreground text-sm py-8">
                    No ontologies found. Check your Palantir credentials.
                  </p>
                )}
              </div>
            </ScrollArea>

            {selectedOntology && (
              <div className="space-y-3 pt-4 border-t">
                <Input
                  placeholder="Object type (e.g., Deal, Recipient)"
                  value={selectedObjectType}
                  onChange={(e) => setSelectedObjectType(e.target.value)}
                  className="text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Button 
                    onClick={handlePullFromPalantir} 
                    disabled={isLoading || !selectedObjectType}
                    variant="outline"
                  >
                    <ArrowDown className="h-4 w-4 mr-2" />
                    Pull to PIVT
                  </Button>
                  <Button 
                    onClick={handlePushToPalantir} 
                    disabled={isSyncing || !selectedDealId}
                  >
                    <ArrowUp className="h-4 w-4 mr-2" />
                    Push to Palantir
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Actions Tab */}
          <TabsContent value="actions" className="space-y-4">
            {!selectedOntology ? (
              <p className="text-center text-muted-foreground text-sm py-8">
                Select an ontology first
              </p>
            ) : (
              <ScrollArea className="h-[350px]">
                <div className="space-y-2">
                  {actions.map((action) => (
                    <div
                      key={action.rid}
                      className="p-3 rounded-lg border border-border/50 hover:border-border transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Zap className="h-4 w-4 text-amber-500" />
                            <p className="font-medium text-sm">{action.displayName || action.apiName}</p>
                          </div>
                          {action.description && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {action.description}
                            </p>
                          )}
                        </div>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleExecuteAction(action.apiName)}
                          disabled={isLoading}
                        >
                          <Play className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}

                  {actions.length === 0 && !isLoading && (
                    <p className="text-center text-muted-foreground text-sm py-8">
                      No actions available
                    </p>
                  )}
                </div>
              </ScrollArea>
            )}
          </TabsContent>

          {/* Pipelines Tab */}
          <TabsContent value="pipelines" className="space-y-4">
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={loadPipelines}
                disabled={isLoading}
              >
                <RefreshCw className={cn("h-4 w-4 mr-2", isLoading && "animate-spin")} />
                Refresh
              </Button>
            </div>

            <ScrollArea className="h-[300px]">
              <div className="space-y-2">
                {pipelines.map((pipeline) => (
                  <div
                    key={pipeline.rid}
                    className="p-3 rounded-lg border border-border/50 hover:border-border transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <GitBranch className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="font-medium text-sm">{pipeline.displayName}</p>
                          <div className="flex items-center gap-2 mt-1">
                            {getPipelineStatusIcon(pipeline.status)}
                            <Badge variant="outline" className="text-xs">
                              {pipeline.status}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleRunPipeline(pipeline.rid)}
                        disabled={isLoading || pipeline.status === 'RUNNING'}
                      >
                        <Play className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}

                {pipelines.length === 0 && !isLoading && (
                  <p className="text-center text-muted-foreground text-sm py-8">
                    No pipelines found
                  </p>
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* Analysis Tab (Contour-style) */}
          <TabsContent value="analysis" className="space-y-4">
            {!selectedOntology ? (
              <p className="text-center text-muted-foreground text-sm py-8">
                Select an ontology first
              </p>
            ) : (
              <>
                <div className="flex gap-2">
                  <Input
                    placeholder="Object type"
                    value={selectedObjectType}
                    onChange={(e) => setSelectedObjectType(e.target.value)}
                    className="text-sm w-1/3"
                  />
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search query..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleQuery()}
                      className="pl-9 text-sm"
                    />
                  </div>
                  <Button onClick={handleQuery} disabled={isLoading}>
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Analyze
                  </Button>
                </div>

                <ScrollArea className="h-[280px]">
                  {queryResults.length > 0 ? (
                    <div className="space-y-2">
                      {queryResults.map((result, idx) => (
                        <div
                          key={result.rid || idx}
                          className="p-3 rounded-lg border border-border/50 bg-muted/30"
                        >
                          <pre className="text-xs overflow-x-auto">
                            {JSON.stringify(result.properties, null, 2)}
                          </pre>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                      <BarChart3 className="h-12 w-12 mb-3 opacity-50" />
                      <p className="text-sm">Run a query to analyze objects</p>
                    </div>
                  )}
                </ScrollArea>
              </>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
