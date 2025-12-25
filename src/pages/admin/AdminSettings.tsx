import { useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, Globe, Shield, Database, Zap, Eye, EyeOff, Check, Loader2, Trash2, ExternalLink } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { unifiedPlatforms, UnifiedPlatform } from '@/lib/integrations/oauth-providers';

interface ConnectedPlatform {
  id: 'merge' | 'codat' | 'finch';
  apiKey: string;
  environment: 'sandbox' | 'production';
  connectedAt: Date;
  enabledIntegrations: number;
}

export default function AdminSettings() {
  const [connectedPlatforms, setConnectedPlatforms] = useState<ConnectedPlatform[]>([]);
  const [configuringPlatform, setConfiguringPlatform] = useState<UnifiedPlatform | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [environment, setEnvironment] = useState<'sandbox' | 'production'>('sandbox');
  const [isConnecting, setIsConnecting] = useState(false);

  const handleSave = () => {
    toast.success('Settings saved successfully');
  };

  const handleConnectPlatform = async () => {
    if (!configuringPlatform || !apiKey) {
      toast.error('Please enter an API key');
      return;
    }

    setIsConnecting(true);
    
    // Simulate API validation
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setConnectedPlatforms(prev => [
      ...prev.filter(p => p.id !== configuringPlatform.id),
      {
        id: configuringPlatform.id,
        apiKey,
        environment,
        connectedAt: new Date(),
        enabledIntegrations: 0,
      }
    ]);
    
    setIsConnecting(false);
    setConfiguringPlatform(null);
    setApiKey('');
    setShowApiKey(false);
    
    toast.success(`${configuringPlatform.name} connected successfully`);
  };

  const handleDisconnectPlatform = (platformId: string) => {
    setConnectedPlatforms(prev => prev.filter(p => p.id !== platformId));
    toast.success('Platform disconnected');
  };

  const isConnected = (platformId: string) => 
    connectedPlatforms.some(p => p.id === platformId);

  return (
    <div className="p-8 max-w-3xl">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-2xl font-semibold text-white">Settings</h1>
        <p className="text-slate-400 mt-1">
          Configure system preferences and defaults
        </p>
      </motion.div>

      <div className="space-y-8">
        {/* Unified Platforms */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-2">
            <Zap className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-medium text-white">Unified Platforms</h2>
          </div>
          <p className="text-sm text-slate-400 mb-6">
            Connect to unified API platforms to enable one-click access to 400+ integrations
          </p>
          
          <div className="space-y-4">
            {unifiedPlatforms.map(platform => {
              const connected = connectedPlatforms.find(p => p.id === platform.id);
              const isConfiguring = configuringPlatform?.id === platform.id;
              
              return (
                <div 
                  key={platform.id}
                  className={`p-4 rounded-xl border transition-all ${
                    connected 
                      ? 'bg-emerald-500/5 border-emerald-500/20' 
                      : isConfiguring
                        ? 'bg-slate-800 border-indigo-500/30'
                        : 'bg-slate-800/50 border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-sm"
                        style={{ backgroundColor: platform.logo }}
                      >
                        {platform.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-medium text-white flex items-center gap-2">
                          {platform.name}
                          {connected && (
                            <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              Connected
                            </span>
                          )}
                        </h3>
                        <p className="text-xs text-slate-400">{platform.description}</p>
                      </div>
                    </div>
                    
                    {connected ? (
                      <div className="flex items-center gap-2">
                        <a
                          href={platform.docsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 text-slate-400 hover:text-white transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDisconnectPlatform(platform.id)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : isConfiguring ? null : (
                      <Button
                        onClick={() => setConfiguringPlatform(platform)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white"
                      >
                        Connect
                      </Button>
                    )}
                  </div>
                  
                  {/* Configuration form */}
                  {isConfiguring && (
                    <div className="mt-4 pt-4 border-t border-slate-700 space-y-4">
                      <div className="space-y-2">
                        <Label className="text-slate-300">API Key</Label>
                        <div className="relative">
                          <Input
                            type={showApiKey ? 'text' : 'password'}
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            placeholder={`Enter ${platform.name} API key`}
                            className="bg-slate-900 border-slate-600 text-white pr-10"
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
                      
                      <div className="flex gap-3 pt-2">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setConfiguringPlatform(null);
                            setApiKey('');
                          }}
                          className="flex-1 bg-slate-800 border-slate-700 text-white hover:bg-slate-700"
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleConnectPlatform}
                          disabled={isConnecting || !apiKey}
                          className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white"
                        >
                          {isConnecting ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Connecting...
                            </>
                          ) : (
                            'Connect'
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                  
                  {/* Platform stats */}
                  {!isConfiguring && (
                    <div className="mt-3 pt-3 border-t border-slate-700/50 flex items-center gap-4 text-xs text-slate-500">
                      <span>{platform.integrationCount}+ integrations</span>
                      <span>•</span>
                      <span>{platform.categories.join(', ')}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          
          {connectedPlatforms.length > 0 && (
            <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
              <p className="text-sm text-emerald-400">
                ✓ {connectedPlatforms.length} platform{connectedPlatforms.length !== 1 ? 's' : ''} connected. 
                Go to Integrations to enable individual services.
              </p>
            </div>
          )}
        </section>

        {/* Notifications */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <Bell className="w-5 h-5 text-slate-400" />
            <h2 className="text-lg font-medium text-white">Notifications</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-white">Email notifications</Label>
                <p className="text-xs text-slate-500 mt-0.5">Receive email alerts for important events</p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-white">Webhook failure alerts</Label>
                <p className="text-xs text-slate-500 mt-0.5">Get notified when webhooks fail</p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-white">Integration sync alerts</Label>
                <p className="text-xs text-slate-500 mt-0.5">Alerts when integration syncs fail or succeed</p>
              </div>
              <Switch />
            </div>
          </div>
        </section>

        {/* Environment */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <Globe className="w-5 h-5 text-slate-400" />
            <h2 className="text-lg font-medium text-white">Environment</h2>
          </div>
          <div className="space-y-4">
            <div>
              <Label className="text-slate-300 mb-2 block">Default environment</Label>
              <Select defaultValue="sandbox">
                <SelectTrigger className="w-full bg-slate-800 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800">
                  <SelectItem value="sandbox">Sandbox</SelectItem>
                  <SelectItem value="production">Production</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-slate-500 mt-1">New integrations will use this environment by default</p>
            </div>
            <div>
              <Label className="text-slate-300 mb-2 block">Webhook retry attempts</Label>
              <Select defaultValue="3">
                <SelectTrigger className="w-32 bg-slate-800 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800">
                  <SelectItem value="1">1</SelectItem>
                  <SelectItem value="3">3</SelectItem>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </section>

        {/* Security */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="w-5 h-5 text-slate-400" />
            <h2 className="text-lg font-medium text-white">Security</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-white">Require MFA for API key generation</Label>
                <p className="text-xs text-slate-500 mt-0.5">Adds an extra layer of security</p>
              </div>
              <Switch />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-white">IP allowlist for API access</Label>
                <p className="text-xs text-slate-500 mt-0.5">Restrict API calls to specific IP addresses</p>
              </div>
              <Switch />
            </div>
            <div>
              <Label className="text-slate-300 mb-2 block">API key expiration</Label>
              <Select defaultValue="never">
                <SelectTrigger className="w-48 bg-slate-800 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800">
                  <SelectItem value="30">30 days</SelectItem>
                  <SelectItem value="90">90 days</SelectItem>
                  <SelectItem value="365">1 year</SelectItem>
                  <SelectItem value="never">Never</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </section>

        {/* Data Retention */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <Database className="w-5 h-5 text-slate-400" />
            <h2 className="text-lg font-medium text-white">Data Retention</h2>
          </div>
          <div className="space-y-4">
            <div>
              <Label className="text-slate-300 mb-2 block">Log retention period</Label>
              <Select defaultValue="30">
                <SelectTrigger className="w-48 bg-slate-800 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800">
                  <SelectItem value="7">7 days</SelectItem>
                  <SelectItem value="30">30 days</SelectItem>
                  <SelectItem value="90">90 days</SelectItem>
                  <SelectItem value="365">1 year</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-slate-500 mt-1">Logs older than this will be automatically deleted</p>
            </div>
          </div>
        </section>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button onClick={handleSave} className="bg-indigo-600 hover:bg-indigo-700 text-white">
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}
