import React, { useState, useEffect, useCallback, useRef } from 'react';
import { RefreshCw, CheckCircle2, AlertCircle, Settings2, ChevronDown, Zap, Cloud, CloudOff, FlaskConical, History, Clock, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { usePalantirFoundry } from '@/hooks/usePalantirFoundry';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

type ConnectionMode = 'live' | 'demo' | 'disconnected';

interface SyncHistoryEntry {
  id: string;
  sync_type: string;
  status: string;
  records_created: number;
  records_updated: number;
  records_failed: number;
  started_at: string;
  completed_at: string | null;
  error_message: string | null;
}

interface SimplifiedPalantirSyncProps {
  dealId?: string;
  onSyncComplete?: () => void;
}

export function SimplifiedPalantirSync({ dealId, onSyncComplete }: SimplifiedPalantirSyncProps) {
  const { 
    isLoading, 
    isSyncing, 
    listOntologies, 
    syncToPivt, 
    pushToPalantir 
  } = usePalantirFoundry();
  
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>('disconnected');
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [syncResult, setSyncResult] = useState<{ created: number; updated: number; failed: number } | null>(null);
  const [autoSync, setAutoSync] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [ontologyRid, setOntologyRid] = useState<string>('');
  const [pendingChanges, setPendingChanges] = useState(0);
  const [syncHistory, setSyncHistory] = useState<SyncHistoryEntry[]>([]);
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch sync history
  const fetchSyncHistory = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const query = supabase
      .from('sync_history')
      .select('*')
      .eq('user_id', user.id)
      .order('started_at', { ascending: false })
      .limit(10);

    if (dealId) {
      query.eq('deal_id', dealId);
    }

    const { data, error } = await query;
    if (!error && data) {
      setSyncHistory(data as SyncHistoryEntry[]);
    }
  }, [dealId]);

  // Auto-detect ontology and connection mode on mount
  useEffect(() => {
    const detectOntology = async () => {
      try {
        const ontologies = await listOntologies();
        if (ontologies && ontologies.length > 0) {
          setOntologyRid(ontologies[0].rid);
          // Check if it's a mock ontology (demo mode)
          if (ontologies[0].rid?.startsWith('mock-')) {
            setConnectionMode('demo');
          } else {
            setConnectionMode('live');
          }
        } else {
          setConnectionMode('disconnected');
        }
      } catch (error) {
        console.log('Foundry connection check:', error);
        setConnectionMode('disconnected');
      }
    };
    detectOntology();
    fetchSyncHistory();
  }, [listOntologies, fetchSyncHistory]);

  const isConnected = connectionMode !== 'disconnected';

  // Save sync to history
  const saveSyncToHistory = async (
    syncType: 'manual' | 'auto',
    status: 'success' | 'failed',
    created: number,
    updated: number,
    failed: number,
    errorMessage?: string
  ) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from('sync_history').insert({
      user_id: user.id,
      deal_id: dealId || null,
      sync_type: syncType,
      status,
      records_created: created,
      records_updated: updated,
      records_failed: failed,
      error_message: errorMessage || null,
      completed_at: new Date().toISOString()
    });

    fetchSyncHistory();
  };

  const handleSyncAll = useCallback(async (isAutoSync = false) => {
    if (!ontologyRid) {
      toast.error('No Foundry connection available');
      return;
    }

    // Show starting notification for auto-sync
    if (isAutoSync) {
      toast.loading('Auto-syncing changes...', { id: 'auto-sync' });
    }

    try {
      const objectTypes = ['Deal', 'Recipient', 'Document', 'Party'];
      let totalCreated = 0;
      
      for (const objectType of objectTypes) {
        const pullResult = await syncToPivt(ontologyRid, objectType);
        totalCreated += pullResult?.length || 0;
      }
      
      if (dealId) {
        await pushToPalantir(ontologyRid, [{ id: dealId, type: 'deal', properties: {} }]);
      }

      setSyncResult({ created: totalCreated, updated: 0, failed: 0 });
      setLastSyncTime(new Date());
      setPendingChanges(0);
      
      await saveSyncToHistory(isAutoSync ? 'auto' : 'manual', 'success', totalCreated, 0, 0);
      
      // Show appropriate notification based on sync type
      if (isAutoSync) {
        toast.success(
          totalCreated > 0 
            ? `Auto-sync complete: ${totalCreated} record${totalCreated > 1 ? 's' : ''} synced`
            : 'Auto-sync complete: All data up to date',
          { 
            id: 'auto-sync',
            icon: '⚡',
            duration: 3000
          }
        );
      } else {
        toast.success('Data synchronized successfully');
      }
      
      onSyncComplete?.();
    } catch (error) {
      console.error('Sync failed:', error);
      setSyncResult({ created: 0, updated: 0, failed: 1 });
      
      await saveSyncToHistory(
        isAutoSync ? 'auto' : 'manual', 
        'failed', 
        0, 
        0,
        1, 
        error instanceof Error ? error.message : 'Unknown error'
      );

      // Show appropriate error notification
      if (isAutoSync) {
        toast.error('Auto-sync failed. Click to retry.', { 
          id: 'auto-sync',
          duration: 5000,
          action: {
            label: 'Retry',
            onClick: () => handleSyncAll(false)
          }
        });
      } else {
        toast.error('Sync failed. Please try again.');
      }
    }
  }, [ontologyRid, dealId, syncToPivt, pushToPalantir, onSyncComplete, fetchSyncHistory]);

  // Debounced auto-sync
  const triggerAutoSync = useCallback(() => {
    if (!autoSync || !ontologyRid) return;
    
    // Clear any pending sync
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }
    
    // Debounce sync by 2 seconds to batch rapid changes
    syncTimeoutRef.current = setTimeout(() => {
      console.log('Auto-syncing due to deal changes...');
      handleSyncAll(true);
    }, 2000);
  }, [autoSync, ontologyRid, handleSyncAll]);

  // Subscribe to realtime deal changes
  useEffect(() => {
    const channel = supabase
      .channel('deal-changes-for-sync')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'deals'
        },
        (payload) => {
          console.log('Deal changed:', payload.eventType);
          setPendingChanges(prev => prev + 1);
          triggerAutoSync();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'recipients'
        },
        (payload) => {
          console.log('Recipient changed:', payload.eventType);
          setPendingChanges(prev => prev + 1);
          triggerAutoSync();
        }
      )
      .subscribe();

    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
      supabase.removeChannel(channel);
    };
  }, [triggerAutoSync]);

  const handleAutoSyncToggle = (enabled: boolean) => {
    setAutoSync(enabled);
    if (enabled) {
      toast.success('Auto-sync enabled');
    } else {
      toast.info('Auto-sync disabled');
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'text-success bg-success/10 border-success/30';
      case 'failed': return 'text-destructive bg-destructive/10 border-destructive/30';
      default: return 'text-warning bg-warning/10 border-warning/30';
    }
  };

  return (
    <div className="space-y-4">
      {/* Connection Status & Quick Sync */}
      <Card className="border border-border/50 bg-background/60 backdrop-blur-sm shadow-sm">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {connectionMode === 'live' && (
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-success/10">
                  <Cloud className="h-4 w-4 text-success" />
                </div>
              )}
              {connectionMode === 'demo' && (
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-warning/10">
                  <FlaskConical className="h-4 w-4 text-warning" />
                </div>
              )}
              {connectionMode === 'disconnected' && (
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted">
                  <CloudOff className="h-4 w-4 text-muted-foreground" />
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {connectionMode === 'live' && 'Connected to Foundry'}
                    {connectionMode === 'demo' && 'Demo Mode'}
                    {connectionMode === 'disconnected' && 'Disconnected'}
                  </p>
                  {connectionMode === 'demo' && (
                    <Badge variant="outline" className="text-xs text-warning border-warning/30 bg-warning/10">
                      Simulated
                    </Badge>
                  )}
                  {connectionMode === 'live' && (
                    <Badge variant="outline" className="text-xs text-success border-success/30 bg-success/10">
                      Live
                    </Badge>
                  )}
                  {autoSync && (
                    <Badge variant="secondary" className="text-xs gap-1">
                      <Zap className="h-3 w-3" />
                      Auto
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {connectionMode === 'demo' 
                    ? 'Using mock data - configure Foundry URL for live sync'
                    : lastSyncTime 
                      ? `Last synced at ${formatTime(lastSyncTime)}`
                      : pendingChanges > 0 
                        ? `${pendingChanges} pending change${pendingChanges > 1 ? 's' : ''}`
                        : 'No recent syncs'
                  }
                </p>
              </div>
            </div>
            
            <Button 
              onClick={() => handleSyncAll(false)}
              disabled={isSyncing || !isConnected}
              size="sm"
              className="gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Syncing...' : 'Sync All Data'}
            </Button>
          </div>
          {syncResult && (
            <div className="mt-4 pt-4 border-t border-border/50">
              <div className="flex items-center gap-4 text-sm">
                {syncResult.failed === 0 ? (
                  <div className="flex items-center gap-1.5 text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>All data in sync</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-warning">
                    <AlertCircle className="h-4 w-4" />
                    <span>{syncResult.failed} items failed</span>
                  </div>
                )}
                
                {syncResult.created > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    +{syncResult.created} new
                  </Badge>
                )}
                {syncResult.updated > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {syncResult.updated} updated
                  </Badge>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sync History (Collapsible) */}
      <Collapsible open={historyOpen} onOpenChange={setHistoryOpen}>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
            <History className="h-4 w-4" />
            Sync History
            {syncHistory.length > 0 && (
              <Badge variant="secondary" className="text-xs ml-1">
                {syncHistory.length}
              </Badge>
            )}
            <ChevronDown className={`h-4 w-4 transition-transform ${historyOpen ? 'rotate-180' : ''}`} />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <Card className="mt-2 border border-border/50 bg-background/60 backdrop-blur-sm shadow-sm">
            <CardContent className="p-0">
              {syncHistory.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No sync history yet
                </div>
              ) : (
                <ScrollArea className="h-[200px]">
                  <div className="divide-y divide-border/50">
                    {syncHistory.map((entry) => (
                      <div key={entry.id} className="p-3 hover:bg-muted/30 transition-colors">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {entry.status === 'success' ? (
                              <CheckCircle2 className="h-4 w-4 text-success" />
                            ) : (
                              <AlertCircle className="h-4 w-4 text-destructive" />
                            )}
                            <span className="text-sm font-medium capitalize">
                              {entry.sync_type} sync
                            </span>
                            <Badge 
                              variant="outline" 
                              className={`text-xs ${getStatusColor(entry.status)}`}
                            >
                              {entry.status}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2">
                            {entry.status === 'failed' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                                onClick={() => handleSyncAll(false)}
                                disabled={isSyncing}
                              >
                                <RotateCcw className="h-3 w-3" />
                                Retry
                              </Button>
                            )}
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {formatDistanceToNow(new Date(entry.started_at), { addSuffix: true })}
                            </div>
                          </div>
                        </div>
                        <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                          {entry.records_created > 0 && (
                            <span className="text-success">+{entry.records_created} created</span>
                          )}
                          {entry.records_updated > 0 && (
                            <span className="text-primary">{entry.records_updated} updated</span>
                          )}
                          {entry.records_failed > 0 && (
                            <span className="text-destructive">{entry.records_failed} failed</span>
                          )}
                          {entry.records_created === 0 && entry.records_updated === 0 && entry.records_failed === 0 && (
                            <span>No changes</span>
                          )}
                        </div>
                        {entry.error_message && (
                          <p className="mt-1 text-xs text-destructive truncate">
                            {entry.error_message}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>

      {/* Settings (Collapsible) */}
      <Collapsible open={settingsOpen} onOpenChange={setSettingsOpen}>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
            <Settings2 className="h-4 w-4" />
            Sync Settings
            <ChevronDown className={`h-4 w-4 transition-transform ${settingsOpen ? 'rotate-180' : ''}`} />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <Card className="mt-2 border border-border/50 bg-background/60 backdrop-blur-sm shadow-sm">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="auto-sync" className="text-sm font-medium">
                    Auto-sync changes
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Automatically sync when deal data changes
                  </p>
                </div>
                <Switch
                  id="auto-sync"
                  checked={autoSync}
                  onCheckedChange={handleAutoSyncToggle}
                  disabled={!isConnected}
                />
              </div>
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
