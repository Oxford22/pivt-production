import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Search, Plus, Filter, Zap, Sparkles, AlertCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { IntegrationCategory } from '@/components/admin/IntegrationCategory';
import { ConfigureIntegrationModal, IntegrationConfig } from '@/components/admin/ConfigureIntegrationModal';
import { Integration } from '@/components/admin/IntegrationCard';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useIntegrationCredentials } from '@/hooks/useIntegrationCredentials';
import { useCredentialVault } from '@/hooks/useCredentialVault';
import { Badge } from '@/components/ui/badge';

// Base integrations configuration (static metadata)
const baseIntegrations: Record<string, Omit<Integration, 'status' | 'lastSync'>[]> = {
  dataWarehouses: [
    { id: 'snowflake', name: 'Snowflake', description: 'Cloud data warehouse', logoColor: '#29B5E8', category: 'Data Warehouses' },
    { id: 'databricks', name: 'Databricks', description: 'Unified analytics platform', logoColor: '#FF3621', category: 'Data Warehouses' },
    { id: 'redshift', name: 'AWS Redshift', description: 'Cloud data warehouse', logoColor: '#FF9900', category: 'Data Warehouses' },
    { id: 'bigquery', name: 'Google BigQuery', description: 'Serverless data warehouse', logoColor: '#4285F4', category: 'Data Warehouses' },
    { id: 'synapse', name: 'Azure Synapse', description: 'Analytics service', logoColor: '#0078D4', category: 'Data Warehouses' },
  ],
  capTable: [
    { id: 'carta', name: 'Carta', description: 'Equity management platform', logoColor: '#6B4FBB', hasSync: true, category: 'Cap Table Platforms' },
    { id: 'pulley', name: 'Pulley', description: 'Cap table management', logoColor: '#14B8A6', hasSync: true, category: 'Cap Table Platforms' },
    { id: 'shareworks', name: 'Shareworks', description: 'Equity compensation', logoColor: '#0057B8', hasSync: true, category: 'Cap Table Platforms' },
    { id: 'capshare', name: 'Capshare', description: 'Cap table software', logoColor: '#22C55E', hasSync: true, category: 'Cap Table Platforms' },
    { id: 'equityedge', name: 'EquityEdge', description: 'Equity management', logoColor: '#4F46E5', hasSync: true, category: 'Cap Table Platforms' },
  ],
  paymentRails: [
    { id: 'plaid', name: 'Plaid', description: 'Bank account verification', logoColor: '#111111', category: 'Payment Rails' },
    { id: 'modern-treasury', name: 'Modern Treasury', description: 'Payment operations', logoColor: '#7C3AED', category: 'Payment Rails' },
    { id: 'stripe-treasury', name: 'Stripe Treasury', description: 'Banking-as-a-service', logoColor: '#635BFF', category: 'Payment Rails' },
    { id: 'dwolla', name: 'Dwolla', description: 'ACH payments', logoColor: '#F97316', category: 'Payment Rails' },
  ],
  kycAml: [
    { id: 'persona', name: 'Persona', description: 'Identity verification', logoColor: '#6366F1', category: 'KYC/AML Providers' },
    { id: 'alloy', name: 'Alloy', description: 'Identity orchestration', logoColor: '#2563EB', category: 'KYC/AML Providers' },
    { id: 'middesk', name: 'Middesk', description: 'Business verification', logoColor: '#059669', category: 'KYC/AML Providers' },
    { id: 'comply-advantage', name: 'ComplyAdvantage', description: 'AML data & detection', logoColor: '#DC2626', category: 'KYC/AML Providers' },
  ],
  crmDealFlow: [
    { id: 'salesforce', name: 'Salesforce', description: 'CRM platform', logoColor: '#00A1E0', category: 'CRM / Deal Flow' },
    { id: 'hubspot', name: 'HubSpot', description: 'Marketing & CRM', logoColor: '#FF7A59', category: 'CRM / Deal Flow' },
    { id: 'affinity', name: 'Affinity', description: 'Relationship intelligence', logoColor: '#8B5CF6', category: 'CRM / Deal Flow' },
    { id: 'dealcloud', name: 'DealCloud', description: 'Deal management', logoColor: '#0EA5E9', category: 'CRM / Deal Flow' },
  ],
  documentStorage: [
    { id: 'google-drive', name: 'Google Drive', description: 'Cloud storage', logoColor: '#4285F4', hasBrowse: true, category: 'Document Storage' },
    { id: 'dropbox', name: 'Dropbox', description: 'File hosting service', logoColor: '#0061FF', hasBrowse: true, category: 'Document Storage' },
    { id: 'box', name: 'Box', description: 'Cloud content management', logoColor: '#0061D5', hasBrowse: true, category: 'Document Storage' },
    { id: 'intralinks', name: 'Intralinks', description: 'Virtual data room', logoColor: '#004C97', hasBrowse: true, category: 'Document Storage' },
    { id: 'datasite', name: 'Datasite', description: 'M&A deal management', logoColor: '#DC2626', hasBrowse: true, category: 'Document Storage' },
  ],
  accountingErp: [
    { id: 'quickbooks', name: 'QuickBooks', description: 'Accounting software', logoColor: '#2CA01C', category: 'Accounting/ERP' },
    { id: 'xero', name: 'Xero', description: 'Online accounting', logoColor: '#13B5EA', category: 'Accounting/ERP' },
    { id: 'netsuite', name: 'NetSuite', description: 'Cloud ERP', logoColor: '#0072CE', category: 'Accounting/ERP' },
    { id: 'sage-intacct', name: 'Sage Intacct', description: 'Cloud financial management', logoColor: '#00A650', category: 'Accounting/ERP' },
  ],
};

function formatLastSync(lastSync: string | null): string {
  if (!lastSync) return '';
  const date = new Date(lastSync);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
}

export default function AdminIntegrations() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [syncingIds, setSyncingIds] = useState<Set<string>>(new Set());
  const [connectedPlatforms, setConnectedPlatforms] = useState<('merge' | 'codat' | 'finch')[]>([]);
  const [configureModal, setConfigureModal] = useState<{ open: boolean; integration: Integration | null }>({
    open: false,
    integration: null,
  });

  const { credentials, isLoading, error, fetchCredentials, updateSyncStatus } = useIntegrationCredentials();
  const { storeCredentials } = useCredentialVault();

  // Merge base integrations with real credential status
  const integrations = useMemo(() => {
    const merged: Record<string, Integration[]> = {};
    
    Object.entries(baseIntegrations).forEach(([category, items]) => {
      merged[category] = items.map(item => {
        const cred = credentials.find(c => 
          c.integration_id === item.id || c.provider === item.id
        );
        
        return {
          ...item,
          status: cred ? (cred.status as 'connected' | 'syncing' | 'error' | 'disconnected') : 'disconnected',
          lastSync: cred?.last_sync_at ? formatLastSync(cred.last_sync_at) : undefined,
          badge: cred?.status === 'connected' ? `Connected` : undefined,
        } as Integration;
      });
    });

    return merged;
  }, [credentials]);

  const handleConfigure = (integration: Integration) => {
    setConfigureModal({ open: true, integration });
  };

  const handleSaveConfig = async (integration: Integration, config: IntegrationConfig) => {
    try {
      // Store credentials via the vault
      await storeCredentials(
        integration.id,
        integration.id,
        config.connectionType === 'oauth' ? 'oauth' : 'api_key',
        config.connectionType === 'api_key' 
          ? { apiKey: config.apiKey, secretKey: config.secretKey }
          : { accessToken: 'pending_oauth' },
        { environment: config.environment }
      );

      await fetchCredentials();
      toast.success(`${integration.name} connected successfully`);
    } catch (err) {
      toast.error('Failed to save configuration');
    }
  };

  const handleSync = async (integration: Integration) => {
    setSyncingIds(prev => new Set(prev).add(integration.id));

    try {
      await updateSyncStatus(integration.id, 'syncing');

      // Simulate sync (replace with real edge function calls)
      await new Promise(resolve => setTimeout(resolve, 2000));

      await updateSyncStatus(integration.id, 'connected', new Date().toISOString());
      toast.success(`${integration.name} synced successfully`);
    } catch (err) {
      await updateSyncStatus(integration.id, 'error');
      toast.error(`Failed to sync ${integration.name}`);
    } finally {
      setSyncingIds(prev => {
        const next = new Set(prev);
        next.delete(integration.id);
        return next;
      });
    }
  };

  const handleBrowse = (integration: Integration) => {
    toast.info(`Opening ${integration.name} file browser...`);
  };

  // Filter integrations based on search
  const filterIntegrations = (list: Integration[]) => {
    if (!searchQuery) return list;
    return list.filter(i =>
      i.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  const connectedCount = Object.values(integrations).flat().filter(i => i.status === 'connected').length;
  const totalCount = Object.values(integrations).flat().length;

  return (
    <div className="p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-8"
      >
        <div>
          <h1 className="text-2xl font-semibold text-white">Connected Integrations</h1>
          <p className="text-slate-400 mt-1">
            {isLoading ? 'Loading...' : `${connectedCount} connected · ${totalCount - connectedCount} available`}
          </p>
        </div>
        <Button className="bg-indigo-600 hover:bg-indigo-700 text-white">
          <Plus className="w-4 h-4 mr-2" />
          Add Integration
        </Button>
      </motion.div>

      {/* Error Banner */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-400" />
            <div>
              <p className="text-sm text-red-400">Failed to load integration status</p>
              <p className="text-xs text-slate-500 mt-1">{error}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Real Data Indicator */}
      {!isLoading && credentials.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-4"
        >
          <Badge variant="outline" className="bg-emerald-500/10 border-emerald-500/30 text-emerald-400">
            Live Data · {credentials.length} credential{credentials.length !== 1 ? 's' : ''} stored
          </Badge>
        </motion.div>
      )}

      {/* Quick Connect Banner */}
      {connectedPlatforms.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-indigo-500/20 rounded-xl"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-500/20 rounded-lg">
                <Sparkles className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <h3 className="font-medium text-white">Enable 400+ integrations with one API key</h3>
                <p className="text-sm text-slate-400">
                  Connect Merge.dev, Codat, or Finch in Settings to unlock one-click connections
                </p>
              </div>
            </div>
            <Button 
              onClick={() => navigate('/admin/settings')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Zap className="w-4 h-4 mr-2" />
              Setup Platforms
            </Button>
          </div>
        </motion.div>
      )}

      {/* Search */}
      <div className="flex gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search integrations..."
            className="pl-10 bg-slate-900 border-slate-800 text-white placeholder:text-slate-500"
          />
        </div>
        <Button variant="outline" className="bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800">
          <Filter className="w-4 h-4 mr-2" />
          Filter
        </Button>
      </div>

      {/* Categories */}
      <div className="space-y-4">
        <IntegrationCategory
          title="Data Warehouses"
          description="Connect your data warehouse"
          integrations={filterIntegrations(integrations.dataWarehouses || [])}
          onConfigure={handleConfigure}
          onSync={handleSync}
        />

        <IntegrationCategory
          title="Cap Table Platforms"
          description="Sync shareholder data"
          integrations={filterIntegrations(integrations.capTable || [])}
          onConfigure={handleConfigure}
          onSync={handleSync}
        />

        <IntegrationCategory
          title="Payment Rails"
          description="Connect payment providers"
          integrations={filterIntegrations(integrations.paymentRails || [])}
          onConfigure={handleConfigure}
          onSync={handleSync}
        />

        <IntegrationCategory
          title="KYC/AML Providers"
          description="Identity verification services"
          integrations={filterIntegrations(integrations.kycAml || [])}
          onConfigure={handleConfigure}
          onSync={handleSync}
        />

        <IntegrationCategory
          title="CRM / Deal Flow"
          description="Manage deal pipeline"
          integrations={filterIntegrations(integrations.crmDealFlow || [])}
          onConfigure={handleConfigure}
          onSync={handleSync}
        />

        <IntegrationCategory
          title="Document Storage"
          description="Connect file storage"
          integrations={filterIntegrations(integrations.documentStorage || [])}
          onConfigure={handleConfigure}
          onSync={handleSync}
          onBrowse={handleBrowse}
        />

        <IntegrationCategory
          title="Accounting/ERP"
          description="Financial systems"
          integrations={filterIntegrations(integrations.accountingErp || [])}
          onConfigure={handleConfigure}
          onSync={handleSync}
        />
      </div>

      {/* Configure Modal */}
      <ConfigureIntegrationModal
        integration={configureModal.integration}
        open={configureModal.open}
        onOpenChange={(open) => setConfigureModal({ ...configureModal, open })}
        onSave={handleSaveConfig}
        connectedPlatforms={connectedPlatforms}
      />
    </div>
  );
}
