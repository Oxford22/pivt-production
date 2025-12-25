import { motion } from 'framer-motion';
import { Settings, RefreshCw, FolderOpen, Zap, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface Integration {
  id: string;
  name: string;
  description: string;
  logoColor: string;
  status: 'connected' | 'disconnected' | 'syncing' | 'error';
  lastSync?: string;
  badge?: string;
  badgeType?: 'volume' | 'count' | 'date';
  category: string;
  hasSync?: boolean;
  hasBrowse?: boolean;
  connectionType?: 'oauth' | 'api_key' | 'unified_platform';
  unifiedPlatform?: 'merge' | 'codat' | 'finch';
}

interface IntegrationCardProps {
  integration: Integration;
  onConfigure: (integration: Integration) => void;
  onSync?: (integration: Integration) => void;
  onBrowse?: (integration: Integration) => void;
}

export function IntegrationCard({ integration, onConfigure, onSync, onBrowse }: IntegrationCardProps) {
  const statusColors = {
    connected: 'bg-emerald-500',
    disconnected: 'bg-slate-500',
    syncing: 'bg-amber-500 animate-pulse',
    error: 'bg-red-500',
  };

  const statusLabels = {
    connected: 'Connected',
    disconnected: 'Not Connected',
    syncing: 'Syncing...',
    error: 'Error',
  };

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      className={cn(
        "bg-slate-900 border rounded-xl p-4 transition-all",
        integration.status === 'connected' 
          ? "border-slate-700 hover:border-slate-600" 
          : "border-slate-800 hover:border-slate-700"
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          {/* Logo placeholder */}
          <div 
            className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-sm"
            style={{ backgroundColor: integration.logoColor }}
          >
            {integration.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-white font-medium text-sm">{integration.name}</h3>
              {integration.unifiedPlatform && (
                <span className="text-[10px] bg-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                  <Zap className="w-2.5 h-2.5" />
                  via {integration.unifiedPlatform.charAt(0).toUpperCase() + integration.unifiedPlatform.slice(1)}
                </span>
              )}
            </div>
            <p className="text-slate-500 text-xs">{integration.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <div className={cn("w-2 h-2 rounded-full", statusColors[integration.status])} />
          <span className="text-xs text-slate-400">{statusLabels[integration.status]}</span>
        </div>
      </div>

      {/* Stats/Badge */}
      {integration.badge && (
        <div className="mb-3">
          <span className="inline-flex items-center px-2 py-1 rounded-md bg-slate-800 text-xs text-slate-300">
            {integration.badge}
          </span>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-800">
        <div className="text-xs text-slate-500">
          {integration.lastSync ? `Last sync: ${integration.lastSync}` : 'Never synced'}
        </div>
        <div className="flex items-center gap-2">
          {integration.hasSync && (integration.status === 'connected' || integration.status === 'syncing') && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-slate-400 hover:text-white"
              onClick={() => onSync?.(integration)}
              disabled={integration.status === 'syncing'}
            >
              {integration.status === 'syncing' ? (
                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
              ) : (
                <RefreshCw className="w-3 h-3 mr-1" />
              )}
              Sync
            </Button>
          )}
          {integration.hasBrowse && integration.status === 'connected' && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-slate-400 hover:text-white"
              onClick={() => onBrowse?.(integration)}
            >
              <FolderOpen className="w-3 h-3 mr-1" />
              Browse
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-3 text-xs bg-transparent border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
            onClick={() => onConfigure(integration)}
          >
            <Settings className="w-3 h-3 mr-1" />
            Configure
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
