import React, { useState } from 'react';
import { 
  Plus, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  Link2,
  Upload,
  Edit3,
  Trash2,
  ExternalLink,
  Database
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatDistanceToNow } from 'date-fns';
import { useDataSources, DataSourceWithFreshness } from '@/hooks/useDataSources';

interface DataSourcesPanelProps {
  dealId?: string;
}

const providerLogos: Record<string, string> = {
  carta: '📊',
  plaid: '🏦',
  salesforce: '☁️',
  docusign: '✍️',
  alloy: '🔐',
  ironclad: '📜',
  'google-drive': '📁',
  dropbox: '💧',
  box: '📦',
};

const statusConfig = {
  connected: { label: 'Connected', color: 'text-emerald-400', icon: CheckCircle2 },
  syncing: { label: 'Syncing', color: 'text-blue-400', icon: Loader2 },
  error: { label: 'Error', color: 'text-red-400', icon: AlertCircle },
  disconnected: { label: 'Disconnected', color: 'text-slate-400', icon: Link2 },
};

const freshnessConfig = {
  fresh: { label: 'Fresh', color: 'bg-emerald-500' },
  stale: { label: 'Stale', color: 'bg-amber-500' },
  outdated: { label: 'Outdated', color: 'bg-red-500' },
};

// Available integrations for the add dialog
const availableIntegrations = [
  { id: 'carta', name: 'Carta', description: 'Cap table management', icon: '📊' },
  { id: 'pulley', name: 'Pulley', description: 'Cap table management', icon: '📈' },
  { id: 'shareworks', name: 'Shareworks', description: 'Equity management', icon: '💼' },
  { id: 'plaid', name: 'Plaid', description: 'Bank verification', icon: '🏦' },
  { id: 'salesforce', name: 'Salesforce', description: 'CRM', icon: '☁️' },
  { id: 'affinity', name: 'Affinity', description: 'Relationship intelligence', icon: '🤝' },
  { id: 'docusign', name: 'DocuSign', description: 'E-signatures', icon: '✍️' },
  { id: 'ironclad', name: 'Ironclad', description: 'Contract management', icon: '📜' },
];

export const DataSourcesPanel: React.FC<DataSourcesPanelProps> = ({ dealId }) => {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const {
    dataSources,
    isLoading,
    error,
    syncDataSource,
    addDataSource,
    removeDataSource,
    connectedCount,
    totalRecords,
  } = useDataSources(dealId);

  const handleSync = async (sourceId: string) => {
    setSyncingId(sourceId);
    await syncDataSource(sourceId);
    setSyncingId(null);
  };

  const handleAddIntegration = async (integration: typeof availableIntegrations[0]) => {
    await addDataSource(
      `${integration.name} Integration`,
      'api',
      integration.id,
      dealId
    );
    setIsAddDialogOpen(false);
  };

  const handleRemove = async (sourceId: string) => {
    await removeDataSource(sourceId);
  };

  // Show mock data indicator if no real data
  const showMockIndicator = !isLoading && dataSources.length === 0;

  return (
    <div className="h-full flex flex-col bg-slate-900/50 rounded-lg border border-slate-800">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-medium text-white">Data Sources</h3>
            {!isLoading && dataSources.length > 0 && (
              <Badge variant="outline" className="bg-emerald-500/10 border-emerald-500/30 text-emerald-400 text-xs">
                Live
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {isLoading ? 'Loading...' : `${connectedCount} connected • ${totalRecords} records`}
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button
              size="sm"
              className="h-8 bg-cyan-600 hover:bg-cyan-700 text-white"
            >
              <Plus className="h-3 w-3 mr-1" />
              Add Source
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-700 max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-white">Add Data Source</DialogTitle>
              <DialogDescription className="text-slate-400">
                Connect a new data source to automatically ingest deal data.
              </DialogDescription>
            </DialogHeader>
            
            <Tabs defaultValue="api" className="mt-4">
              <TabsList className="bg-slate-800 border-slate-700">
                <TabsTrigger value="api" className="data-[state=active]:bg-slate-700">
                  <Link2 className="h-3 w-3 mr-1" />
                  Connect API
                </TabsTrigger>
                <TabsTrigger value="file" className="data-[state=active]:bg-slate-700">
                  <Upload className="h-3 w-3 mr-1" />
                  Upload Files
                </TabsTrigger>
                <TabsTrigger value="manual" className="data-[state=active]:bg-slate-700">
                  <Edit3 className="h-3 w-3 mr-1" />
                  Manual Entry
                </TabsTrigger>
              </TabsList>

              <TabsContent value="api" className="mt-4">
                <div className="grid grid-cols-2 gap-3">
                  {availableIntegrations.map((integration) => (
                    <button
                      key={integration.id}
                      className="flex items-center gap-3 p-3 rounded-lg border border-slate-700 hover:border-cyan-500/50 hover:bg-slate-800/50 transition-colors text-left"
                      onClick={() => handleAddIntegration(integration)}
                    >
                      <span className="text-2xl">{integration.icon}</span>
                      <div>
                        <p className="text-sm text-white font-medium">{integration.name}</p>
                        <p className="text-xs text-slate-500">{integration.description}</p>
                      </div>
                      <ExternalLink className="h-3 w-3 text-slate-500 ml-auto" />
                    </button>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="file" className="mt-4">
                <div className="border-2 border-dashed border-slate-700 rounded-lg p-8 text-center hover:border-cyan-500/50 transition-colors cursor-pointer">
                  <Upload className="h-8 w-8 text-slate-500 mx-auto mb-3" />
                  <p className="text-sm text-white mb-1">Drop files here or click to upload</p>
                  <p className="text-xs text-slate-500">Supports CSV, XLSX, PDF with auto-detection</p>
                </div>
              </TabsContent>

              <TabsContent value="manual" className="mt-4">
                <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                  <p className="text-sm text-slate-400 text-center">
                    Manual entry form would appear here for custom data input.
                  </p>
                </div>
              </TabsContent>
            </Tabs>
          </DialogContent>
        </Dialog>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-3 m-3 rounded-lg bg-red-500/10 border border-red-500/20">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-400" />
            <p className="text-xs text-red-400">{error}</p>
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-6 w-6 text-slate-400 animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500">Loading data sources...</p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {showMockIndicator && (
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center">
            <Database className="h-8 w-8 text-slate-600 mx-auto mb-3" />
            <p className="text-sm text-slate-400 mb-1">No data sources connected</p>
            <p className="text-xs text-slate-500 mb-4">Add a source to start ingesting data</p>
            <Button
              size="sm"
              variant="outline"
              className="border-slate-700 text-slate-300"
              onClick={() => setIsAddDialogOpen(true)}
            >
              <Plus className="h-3 w-3 mr-1" />
              Add First Source
            </Button>
          </div>
        </div>
      )}

      {/* Sources List */}
      {!isLoading && dataSources.length > 0 && (
        <ScrollArea className="flex-1">
          <div className="p-3 space-y-2">
            {dataSources.map((source) => {
              const status = statusConfig[source.status as keyof typeof statusConfig] || statusConfig.disconnected;
              const freshness = freshnessConfig[source.freshnessIndicator];
              const StatusIcon = status.icon;
              const isSyncing = syncingId === source.id || source.status === 'syncing';

              return (
                <div
                  key={source.id}
                  className="p-3 rounded-lg border border-slate-800 hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {/* Provider icon or type indicator */}
                      <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center text-xl">
                        {source.provider ? providerLogos[source.provider] || '📁' : source.source_type === 'file' ? '📄' : '✏️'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm text-white font-medium">{source.name}</h4>
                          {/* Freshness indicator */}
                          <div className={cn(
                            "w-2 h-2 rounded-full",
                            freshness.color
                          )} title={freshness.label} />
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <StatusIcon className={cn(
                            "h-3 w-3",
                            status.color,
                            isSyncing && "animate-spin"
                          )} />
                          <span className={cn("text-xs", status.color)}>
                            {isSyncing ? 'Syncing...' : status.label}
                          </span>
                          {source.last_sync && (
                            <>
                              <span className="text-xs text-slate-600">•</span>
                              <span className="text-xs text-slate-500">
                                {formatDistanceToNow(new Date(source.last_sync), { addSuffix: true })}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      {source.record_count !== undefined && source.record_count !== null && (
                        <Badge variant="outline" className="text-xs border-slate-700 text-slate-400 mr-2">
                          {source.record_count} records
                        </Badge>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 text-slate-400 hover:text-white"
                        onClick={() => handleSync(source.id)}
                        disabled={isSyncing || source.status === 'disconnected'}
                      >
                        <RefreshCw className={cn("h-3 w-3", isSyncing && "animate-spin")} />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 text-slate-400 hover:text-red-400"
                        onClick={() => handleRemove(source.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  {source.status === 'error' && (
                    <div className="mt-2 p-2 rounded bg-red-500/10 border border-red-500/20">
                      <p className="text-xs text-red-400">
                        Connection failed. Please reconnect or check credentials.
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </ScrollArea>
      )}
    </div>
  );
};
