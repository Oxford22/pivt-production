import { useState, useEffect } from 'react';
import { Eye, EyeOff, Copy, Check, Loader2, ExternalLink, Zap } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Integration } from './IntegrationCard';
import { oauthProviders, unifiedPlatforms, getIntegrationsForPlatform } from '@/lib/integrations/oauth-providers';

interface ConfigureIntegrationModalProps {
  integration: Integration | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (integration: Integration, config: IntegrationConfig) => void;
  connectedPlatforms?: ('merge' | 'codat' | 'finch')[];
}

export interface IntegrationConfig {
  apiKey: string;
  secretKey: string;
  environment: 'sandbox' | 'production';
  connectionType?: 'oauth' | 'api_key' | 'unified_platform';
  unifiedPlatform?: 'merge' | 'codat' | 'finch';
}

export function ConfigureIntegrationModal({
  integration,
  open,
  onOpenChange,
  onSave,
  connectedPlatforms = [],
}: ConfigureIntegrationModalProps) {
  const [apiKey, setApiKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [environment, setEnvironment] = useState<'sandbox' | 'production'>('sandbox');
  const [isTesting, setIsTesting] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState('direct');

  const webhookUrl = `https://api.pivt.app/webhooks/${integration?.id || 'xxx'}-${Math.random().toString(36).slice(2, 8)}`;

  // Get OAuth provider config
  const oauthConfig = integration ? oauthProviders[integration.id] : null;
  const supportsOAuth = oauthConfig?.supportsOAuth ?? false;

  // Get available unified platforms for this integration
  const availablePlatforms = unifiedPlatforms.filter(platform => {
    const platformIntegrations = getIntegrationsForPlatform(platform.id);
    return integration && platformIntegrations.includes(integration.id);
  });

  // Check if any available platform is connected
  const connectedAvailablePlatforms = availablePlatforms.filter(p => 
    connectedPlatforms.includes(p.id)
  );

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setApiKey('');
      setSecretKey('');
      setEnvironment('sandbox');
      setActiveTab(connectedAvailablePlatforms.length > 0 ? 'unified' : 'direct');
    }
  }, [open, connectedAvailablePlatforms.length]);

  const handleOAuthConnect = async () => {
    if (!oauthConfig) return;
    
    setIsConnecting(true);
    toast.info(`Redirecting to ${integration?.name} OAuth...`);
    
    // Build OAuth URL with proper parameters
    const redirectUri = `${window.location.origin}/admin/integrations/callback`;
    const state = btoa(JSON.stringify({ integrationId: integration?.id, environment }));
    
    const authUrl = new URL(oauthConfig.authUrl);
    authUrl.searchParams.set('client_id', 'PIVT_CLIENT_ID'); // Would be real client ID in production
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', oauthConfig.scopes.join(' '));
    authUrl.searchParams.set('state', state);

    // Simulate OAuth flow (in production, would redirect to authUrl.toString())
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setIsConnecting(false);
    toast.success(`Connected to ${integration?.name} via OAuth`);
    
    if (integration) {
      onSave(integration, { 
        apiKey: '', 
        secretKey: '', 
        environment, 
        connectionType: 'oauth' 
      });
    }
    onOpenChange(false);
  };

  const handleUnifiedPlatformConnect = async (platformId: 'merge' | 'codat' | 'finch') => {
    if (!integration) return;
    
    setIsConnecting(true);
    const platform = unifiedPlatforms.find(p => p.id === platformId);
    toast.info(`Connecting ${integration.name} via ${platform?.name}...`);
    
    // Simulate connection via unified platform
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setIsConnecting(false);
    toast.success(`${integration.name} connected via ${platform?.name}`);
    
    onSave(integration, { 
      apiKey: '', 
      secretKey: '', 
      environment, 
      connectionType: 'unified_platform',
      unifiedPlatform: platformId
    });
    onOpenChange(false);
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsTesting(false);
    
    if (apiKey && secretKey) {
      toast.success('Connection successful!');
    } else {
      toast.error('Please enter API credentials');
    }
  };

  const handleSave = () => {
    if (!integration) return;
    
    if (!apiKey || !secretKey) {
      toast.error('Please enter both API Key and Secret Key');
      return;
    }

    onSave(integration, { apiKey, secretKey, environment, connectionType: 'api_key' });
    toast.success(`${integration.name} configured successfully`);
    onOpenChange(false);
    
    setApiKey('');
    setSecretKey('');
    setEnvironment('sandbox');
  };

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!integration) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div 
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs"
              style={{ backgroundColor: integration.logoColor }}
            >
              {integration.name.slice(0, 2).toUpperCase()}
            </div>
            Configure {integration.name}
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
          <TabsList className="grid w-full grid-cols-2 bg-slate-800">
            <TabsTrigger value="direct" className="data-[state=active]:bg-slate-700">
              Direct Connect
            </TabsTrigger>
            <TabsTrigger 
              value="unified" 
              className="data-[state=active]:bg-slate-700"
              disabled={availablePlatforms.length === 0}
            >
              Via Platform {availablePlatforms.length > 0 && `(${availablePlatforms.length})`}
            </TabsTrigger>
          </TabsList>

          {/* Direct Connection Tab */}
          <TabsContent value="direct" className="space-y-6 py-4">
            {/* OAuth Button */}
            {supportsOAuth && (
              <>
                <Button
                  onClick={handleOAuthConnect}
                  disabled={isConnecting}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  {isConnecting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Connecting...
                    </>
                  ) : (
                    <>
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Connect with OAuth
                    </>
                  )}
                </Button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-700" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="px-2 bg-slate-900 text-slate-500">OR enter API credentials</span>
                  </div>
                </div>
              </>
            )}

            {/* API Key */}
            <div className="space-y-2">
              <Label className="text-slate-300">API Key</Label>
              <div className="relative">
                <Input
                  type={showApiKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter API key"
                  className="bg-slate-800 border-slate-700 text-white pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Secret Key */}
            <div className="space-y-2">
              <Label className="text-slate-300">Secret Key</Label>
              <div className="relative">
                <Input
                  type={showSecretKey ? 'text' : 'password'}
                  value={secretKey}
                  onChange={(e) => setSecretKey(e.target.value)}
                  placeholder="Enter secret key"
                  className="bg-slate-800 border-slate-700 text-white pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowSecretKey(!showSecretKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  {showSecretKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Environment Toggle */}
            <div className="space-y-2">
              <Label className="text-slate-300">Environment</Label>
              <div className="flex gap-2">
                <button
                  onClick={() => setEnvironment('sandbox')}
                  className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
                    environment === 'sandbox'
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      : 'bg-slate-800 text-slate-400 border border-slate-700 hover:border-slate-600'
                  }`}
                >
                  Sandbox
                </button>
                <button
                  onClick={() => setEnvironment('production')}
                  className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
                    environment === 'production'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400 border border-slate-700 hover:border-slate-600'
                  }`}
                >
                  Production
                </button>
              </div>
            </div>

            {/* Webhook URL */}
            <div className="space-y-2">
              <Label className="text-slate-300">Webhook URL (auto-generated)</Label>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={webhookUrl}
                  className="bg-slate-800 border-slate-700 text-slate-400 text-xs font-mono"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleCopyWebhook}
                  className="bg-slate-800 border-slate-700 hover:bg-slate-700"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={handleTestConnection}
                disabled={isTesting}
                className="flex-1 bg-slate-800 border-slate-700 text-white hover:bg-slate-700"
              >
                {isTesting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Testing...
                  </>
                ) : (
                  'Test Connection'
                )}
              </Button>
              <Button
                onClick={handleSave}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                Save
              </Button>
            </div>
          </TabsContent>

          {/* Unified Platform Tab */}
          <TabsContent value="unified" className="space-y-4 py-4">
            {availablePlatforms.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <p>No unified platforms available for this integration.</p>
              </div>
            ) : (
              <>
                <p className="text-sm text-slate-400 mb-4">
                  Connect via a unified platform to enable {integration.name} with one click.
                </p>
                
                {availablePlatforms.map(platform => {
                  const isConnected = connectedPlatforms.includes(platform.id);
                  
                  return (
                    <div 
                      key={platform.id}
                      className="p-4 bg-slate-800 rounded-xl border border-slate-700"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-xs"
                            style={{ backgroundColor: platform.logo }}
                          >
                            {platform.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <h3 className="font-medium text-white flex items-center gap-2">
                              {platform.name}
                              {isConnected && (
                                <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">
                                  Connected
                                </span>
                              )}
                            </h3>
                            <p className="text-xs text-slate-400">{platform.description}</p>
                          </div>
                        </div>
                        
                        {isConnected ? (
                          <Button
                            onClick={() => handleUnifiedPlatformConnect(platform.id)}
                            disabled={isConnecting}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            {isConnecting ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <Zap className="w-4 h-4 mr-2" />
                                Enable
                              </>
                            )}
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            onClick={() => {
                              toast.info(`Configure ${platform.name} in Settings first`);
                            }}
                            className="bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600"
                          >
                            Setup Required
                          </Button>
                        )}
                      </div>
                      
                      <div className="mt-3 pt-3 border-t border-slate-700 flex items-center gap-4 text-xs text-slate-500">
                        <span>{platform.integrationCount}+ integrations</span>
                        <span>•</span>
                        <span>{platform.categories.slice(0, 3).join(', ')}</span>
                      </div>
                    </div>
                  );
                })}

                {connectedAvailablePlatforms.length === 0 && (
                  <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                    <div className="flex items-start gap-3">
                      <Zap className="w-5 h-5 text-indigo-400 mt-0.5" />
                      <div>
                        <h4 className="font-medium text-indigo-300">Configure a unified platform</h4>
                        <p className="text-sm text-indigo-400/70 mt-1">
                          Go to Settings → Unified Platforms to connect Merge, Codat, or Finch and enable one-click connections for {availablePlatforms.length} integration{availablePlatforms.length !== 1 ? 's' : ''}.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
