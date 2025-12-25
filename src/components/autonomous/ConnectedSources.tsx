import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  ExternalLink,
  RefreshCw,
  Link2,
  Unlink,
  Shield,
  Clock,
  Database,
  Zap,
  AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';

export type SourceType = 'captable' | 'banking' | 'identity' | 'documents' | 'payroll';
export type SourceStatus = 'connected' | 'disconnected' | 'syncing' | 'error' | 'pending';

export interface DataSource {
  id: string;
  name: string;
  type: SourceType;
  provider: string;
  description: string;
  status: SourceStatus;
  lastSync?: string;
  recordCount?: number;
  confidence?: number;
  syncProgress?: number;
  features: string[];
  apiVersion?: string;
  errorMessage?: string;
}

interface ConnectedSourcesProps {
  sources?: DataSource[];
  onConnect?: (source: DataSource) => void;
  onSync?: (sourceId: string) => void;
  onDisconnect?: (sourceId: string) => void;
  compact?: boolean;
}

const defaultSources: DataSource[] = [
  {
    id: 'carta',
    name: 'Cap Table',
    type: 'captable',
    provider: 'Carta',
    description: 'Direct shareholder data sync',
    status: 'connected',
    lastSync: '2 min ago',
    recordCount: 47,
    confidence: 100,
    features: ['Shareholder list', 'Share classes', 'Vesting schedules', 'Tax IDs'],
    apiVersion: 'v1.2'
  },
  {
    id: 'plaid',
    name: 'Bank Verification',
    type: 'banking',
    provider: 'Plaid',
    description: 'Instant account verification',
    status: 'connected',
    lastSync: '5 min ago',
    recordCount: 32,
    confidence: 100,
    features: ['Account validation', 'Name matching', 'Real-time balance', 'ACH routing'],
    apiVersion: 'v2.0'
  },
  {
    id: 'docusign',
    name: 'Legal Documents',
    type: 'documents',
    provider: 'DocuSign',
    description: 'Executed document sync',
    status: 'syncing',
    syncProgress: 67,
    features: ['Signature verification', 'Document extraction', 'Audit trail', 'CLM integration']
  },
  {
    id: 'persona',
    name: 'Identity Verification',
    type: 'identity',
    provider: 'Persona',
    description: 'KYC/AML verification',
    status: 'disconnected',
    features: ['ID verification', 'Liveness check', 'Watchlist screening', 'Address verification']
  },
  {
    id: 'pulley',
    name: 'Cap Table (Alt)',
    type: 'captable',
    provider: 'Pulley',
    description: 'Alternative cap table source',
    status: 'disconnected',
    features: ['409A valuations', 'Option grants', 'Cap table modeling', 'Shareholder data']
  },
  {
    id: 'mercury',
    name: 'Banking',
    type: 'banking',
    provider: 'Mercury',
    description: 'Direct disbursement',
    status: 'connected',
    lastSync: '1 min ago',
    recordCount: 8,
    confidence: 100,
    features: ['ACH payments', 'Wire transfers', 'Balance checking', 'Payment tracking'],
    apiVersion: 'v1.0'
  }
];

const providerLogos: Record<string, { emoji: string; color: string }> = {
  Carta: { emoji: '📊', color: 'from-blue-500/20 to-blue-600/20' },
  Plaid: { emoji: '🏦', color: 'from-green-500/20 to-green-600/20' },
  DocuSign: { emoji: '📝', color: 'from-yellow-500/20 to-yellow-600/20' },
  Persona: { emoji: '🪪', color: 'from-purple-500/20 to-purple-600/20' },
  Pulley: { emoji: '📈', color: 'from-indigo-500/20 to-indigo-600/20' },
  Mercury: { emoji: '💸', color: 'from-cyan-500/20 to-cyan-600/20' },
  Shareworks: { emoji: '📋', color: 'from-orange-500/20 to-orange-600/20' },
  Wise: { emoji: '🌍', color: 'from-emerald-500/20 to-emerald-600/20' }
};

const statusConfig: Record<SourceStatus, {
  icon: typeof CheckCircle2;
  color: string;
  bg: string;
  border: string;
  label: string;
  glow?: string;
}> = {
  connected: {
    icon: CheckCircle2,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    label: 'Connected',
    glow: 'shadow-emerald-100'
  },
  disconnected: {
    icon: XCircle,
    color: 'text-muted-foreground',
    bg: 'bg-secondary/50',
    border: 'border-border/50',
    label: 'Not Connected'
  },
  syncing: {
    icon: Loader2,
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    label: 'Syncing',
    glow: 'shadow-blue-100'
  },
  error: {
    icon: AlertTriangle,
    color: 'text-red-600',
    bg: 'bg-red-50',
    border: 'border-red-200',
    label: 'Error',
    glow: 'shadow-red-100'
  },
  pending: {
    icon: Clock,
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    label: 'Pending'
  }
};

const typeIcons: Record<SourceType, { icon: typeof Database; label: string }> = {
  captable: { icon: Database, label: 'Cap Table' },
  banking: { icon: Shield, label: 'Banking' },
  identity: { icon: Shield, label: 'Identity' },
  documents: { icon: Database, label: 'Documents' },
  payroll: { icon: Database, label: 'Payroll' }
};

export function ConnectedSources({
  sources = defaultSources,
  onConnect,
  onSync,
  onDisconnect,
  compact = false
}: ConnectedSourcesProps) {
  const [expandedSource, setExpandedSource] = useState<string | null>(null);
  const [syncing, setSyncing] = useState<Set<string>>(new Set());

  const handleSync = async (sourceId: string) => {
    setSyncing(prev => new Set(prev).add(sourceId));
    toast.info('Syncing data...', { description: 'Pulling latest records from source' });
    
    // Simulate sync
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setSyncing(prev => {
      const next = new Set(prev);
      next.delete(sourceId);
      return next;
    });
    
    toast.success('Sync complete', { description: 'All records up to date' });
    onSync?.(sourceId);
  };

  const handleConnect = (source: DataSource) => {
    toast.info(`Connecting to ${source.provider}...`, { 
      description: 'OAuth flow would open here' 
    });
    onConnect?.(source);
  };

  const handleDisconnect = (sourceId: string) => {
    toast.warning('Disconnected', { description: 'Integration removed' });
    onDisconnect?.(sourceId);
  };

  const connectedCount = sources.filter(s => s.status === 'connected').length;
  const totalRecords = sources.reduce((sum, s) => sum + (s.recordCount || 0), 0);

  if (compact) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {sources.slice(0, 4).map((source, index) => {
          const config = statusConfig[source.status];
          const StatusIcon = config.icon;
          const isSyncing = syncing.has(source.id) || source.status === 'syncing';

          return (
            <motion.div
              key={source.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className={`${config.bg} ${config.border} transition-all hover:scale-[1.02] squircle ${config.glow ? `shadow-lg ${config.glow}` : ''}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="text-2xl">{providerLogos[source.provider]?.emoji || '📦'}</div>
                    <StatusIcon 
                      className={`h-4 w-4 ${config.color} ${isSyncing ? 'animate-spin' : ''}`} 
                    />
                  </div>
                  
                  <div className="mb-2">
                    <h4 className="font-medium text-sm text-foreground">{source.name}</h4>
                    <p className="text-xs text-muted-foreground">{source.provider}</p>
                  </div>

                  {source.status === 'connected' && (
                    <div className="space-y-1 mb-3">
                      {source.recordCount !== undefined && (
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">Records</span>
                          <span className="font-medium">{source.recordCount}</span>
                        </div>
                      )}
                      {source.confidence !== undefined && (
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">Confidence</span>
                          <span className="text-emerald-600 font-medium">{source.confidence}%</span>
                        </div>
                      )}
                    </div>
                  )}

                  {source.status === 'syncing' && source.syncProgress !== undefined && (
                    <div className="mb-3">
                      <Progress value={source.syncProgress} className="h-1.5" />
                      <p className="text-xs text-muted-foreground mt-1">{source.syncProgress}% complete</p>
                    </div>
                  )}

                  <div className="flex gap-2">
                    {source.status === 'connected' ? (
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="flex-1 h-7 text-xs"
                        onClick={() => handleSync(source.id)}
                        disabled={isSyncing}
                      >
                        <RefreshCw className={`h-3 w-3 mr-1 ${isSyncing ? 'animate-spin' : ''}`} />
                        {isSyncing ? 'Syncing...' : 'Sync'}
                      </Button>
                    ) : source.status === 'disconnected' ? (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1 h-7 text-xs"
                        onClick={() => handleConnect(source)}
                      >
                        <Link2 className="h-3 w-3 mr-1" />
                        Connect
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Direct Data Sources</h3>
          <p className="text-sm text-muted-foreground">
            Skip PDFs. Pull data directly from the source.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-2xl font-light text-emerald-600">{connectedCount}/{sources.length}</div>
            <div className="text-xs text-muted-foreground">Sources Connected</div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-light text-foreground">{totalRecords.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">Records Synced</div>
          </div>
        </div>
      </div>

      {/* Sources Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sources.map((source, index) => {
          const config = statusConfig[source.status];
          const StatusIcon = config.icon;
          const TypeIcon = typeIcons[source.type].icon;
          const isExpanded = expandedSource === source.id;
          const isSyncing = syncing.has(source.id) || source.status === 'syncing';
          const logo = providerLogos[source.provider];

          return (
            <motion.div
              key={source.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              layout
            >
              <Card 
                className={`
                  ${config.bg} ${config.border} squircle
                  transition-all duration-300 cursor-pointer
                  hover:scale-[1.02] hover:shadow-lifted
                  ${config.glow ? `shadow-lg ${config.glow}` : ''}
                  ${isExpanded ? 'ring-2 ring-primary/30' : ''}
                `}
                onClick={() => setExpandedSource(isExpanded ? null : source.id)}
              >
                <CardContent className="p-5">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className={`p-3 squircle bg-gradient-to-br ${logo?.color || 'from-muted/50 to-muted/30'}`}>
                      <span className="text-3xl">{logo?.emoji || '📦'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {source.status === 'connected' && (
                        <Badge variant="outline" className="text-xs border-emerald-200 text-emerald-700 bg-emerald-50">
                          <Zap className="h-3 w-3 mr-1" />
                          Live
                        </Badge>
                      )}
                      <StatusIcon 
                        className={`h-5 w-5 ${config.color} ${isSyncing ? 'animate-spin' : ''}`} 
                      />
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-base text-foreground">{source.provider}</h4>
                      {source.apiVersion && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                          {source.apiVersion}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{source.description}</p>
                  </div>

                  {/* Status-specific content */}
                  {source.status === 'connected' && (
                    <div className="grid grid-cols-3 gap-3 mb-4 p-3 squircle bg-secondary/50">
                      <div className="text-center">
                        <div className="text-lg font-light text-foreground">{source.recordCount || 0}</div>
                        <div className="label-caps text-muted-foreground">Records</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-light text-emerald-600">{source.confidence || 100}%</div>
                        <div className="label-caps text-muted-foreground">Accuracy</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-light text-foreground">{source.lastSync || 'N/A'}</div>
                        <div className="label-caps text-muted-foreground">Last Sync</div>
                      </div>
                    </div>
                  )}

                  {source.status === 'syncing' && source.syncProgress !== undefined && (
                    <div className="mb-4">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-muted-foreground">Syncing data...</span>
                        <span className="font-medium">{source.syncProgress}%</span>
                      </div>
                      <Progress value={source.syncProgress} className="h-2" />
                    </div>
                  )}

                  {source.status === 'error' && source.errorMessage && (
                    <div className="mb-4 p-3 squircle bg-red-50 border border-red-200">
                      <p className="text-xs text-red-600">{source.errorMessage}</p>
                    </div>
                  )}

                  {/* Features (expanded) */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mb-4"
                      >
                        <div className="label-caps text-muted-foreground mb-2">
                          Capabilities
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {source.features.map((feature, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">
                              {feature}
                            </Badge>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Actions */}
                  <div className="flex gap-2">
                    {source.status === 'connected' ? (
                      <>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="flex-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSync(source.id);
                          }}
                          disabled={isSyncing}
                        >
                          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isSyncing ? 'animate-spin' : ''}`} />
                          {isSyncing ? 'Syncing...' : 'Sync Now'}
                        </Button>
                        <Button 
                          size="sm" 
                          variant="ghost"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDisconnect(source.id);
                          }}
                        >
                          <Unlink className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    ) : source.status === 'disconnected' ? (
                      <Button 
                        size="sm" 
                        className="flex-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleConnect(source);
                        }}
                      >
                        <Link2 className="h-3.5 w-3.5 mr-1.5" />
                        Connect {source.provider}
                      </Button>
                    ) : source.status === 'error' ? (
                      <Button 
                        size="sm" 
                        variant="outline"
                        className="flex-1 border-red-500/30 text-red-400 hover:bg-red-500/10"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleConnect(source);
                        }}
                      >
                        <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                        Reconnect
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Benefits Banner */}
      <Card className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-primary/20">
        <CardContent className="p-6">
          <div className="flex items-start gap-6">
            <div className="p-3 rounded-xl bg-primary/20">
              <Zap className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold mb-2">Why Direct Integrations?</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5 shrink-0" />
                  <span><strong className="text-foreground">100% accuracy</strong> — data comes directly from source systems</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5 shrink-0" />
                  <span><strong className="text-foreground">Real-time sync</strong> — changes reflect immediately</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5 shrink-0" />
                  <span><strong className="text-foreground">No extraction</strong> — skip OCR, skip AI parsing, skip errors</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
