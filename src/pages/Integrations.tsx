/**
 * Integrations Page
 * Show available integrations and their status
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Search,
  CheckCircle2,
  Clock,
  ExternalLink,
  Settings,
  Zap,
  Shield,
  FileText,
  CreditCard,
  Building2,
  Users,
  MessageSquare,
  BarChart3,
  Lock,
  Globe,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Integration {
  id: string;
  name: string;
  description: string;
  category: string;
  status: 'connected' | 'available' | 'coming_soon';
  icon: React.ReactNode;
  features: string[];
  docsUrl?: string;
}

const INTEGRATIONS: Integration[] = [
  // Identity & KYC
  {
    id: 'persona',
    name: 'Persona',
    description: 'Identity verification and KYC/KYB compliance',
    category: 'Identity & KYC',
    status: 'connected',
    icon: <Shield className="w-6 h-6" />,
    features: ['Document verification', 'Selfie matching', 'Watchlist screening', 'KYB for businesses'],
    docsUrl: 'https://docs.withpersona.com',
  },
  {
    id: 'jumio',
    name: 'Jumio',
    description: 'AI-powered identity verification',
    category: 'Identity & KYC',
    status: 'available',
    icon: <Shield className="w-6 h-6" />,
    features: ['ID verification', 'Biometric authentication', 'AML screening'],
    docsUrl: 'https://www.jumio.com/documentation',
  },
  {
    id: 'onfido',
    name: 'Onfido',
    description: 'Real identity verification',
    category: 'Identity & KYC',
    status: 'available',
    icon: <Shield className="w-6 h-6" />,
    features: ['Document checks', 'Facial biometrics', 'Fraud detection'],
    docsUrl: 'https://documentation.onfido.com',
  },
  // Banking & Payments
  {
    id: 'plaid',
    name: 'Plaid',
    description: 'Bank account verification and linking',
    category: 'Banking & Payments',
    status: 'connected',
    icon: <Building2 className="w-6 h-6" />,
    features: ['Account verification', 'Balance checks', 'Transaction history', 'Identity verification'],
    docsUrl: 'https://plaid.com/docs',
  },
  {
    id: 'modern_treasury',
    name: 'Modern Treasury',
    description: 'Payment operations and money movement',
    category: 'Banking & Payments',
    status: 'connected',
    icon: <CreditCard className="w-6 h-6" />,
    features: ['Wire transfers', 'ACH payments', 'Payment tracking', 'Reconciliation'],
    docsUrl: 'https://docs.moderntreasury.com',
  },
  {
    id: 'stripe',
    name: 'Stripe',
    description: 'Payment processing infrastructure',
    category: 'Banking & Payments',
    status: 'available',
    icon: <CreditCard className="w-6 h-6" />,
    features: ['Card payments', 'ACH', 'Wire transfers', 'Invoicing'],
    docsUrl: 'https://stripe.com/docs',
  },
  // Cap Table & Equity
  {
    id: 'carta',
    name: 'Carta',
    description: 'Equity management and cap table',
    category: 'Cap Table & Equity',
    status: 'connected',
    icon: <BarChart3 className="w-6 h-6" />,
    features: ['Cap table sync', 'Shareholder data', 'Equity plans', '409A valuations'],
    docsUrl: 'https://carta.com/developers',
  },
  {
    id: 'shareworks',
    name: 'Shareworks',
    description: 'Equity plan management',
    category: 'Cap Table & Equity',
    status: 'available',
    icon: <BarChart3 className="w-6 h-6" />,
    features: ['Equity compensation', 'Cap table management', 'Compliance'],
  },
  {
    id: 'pulley',
    name: 'Pulley',
    description: 'Modern cap table management',
    category: 'Cap Table & Equity',
    status: 'coming_soon',
    icon: <BarChart3 className="w-6 h-6" />,
    features: ['Cap table', 'Scenario modeling', '409A'],
  },
  // Document & E-Signature
  {
    id: 'docusign',
    name: 'DocuSign',
    description: 'Electronic signature and agreement cloud',
    category: 'Document & E-Signature',
    status: 'connected',
    icon: <FileText className="w-6 h-6" />,
    features: ['E-signatures', 'Document workflows', 'Templates', 'Audit trails'],
    docsUrl: 'https://developers.docusign.com',
  },
  {
    id: 'ironclad',
    name: 'Ironclad',
    description: 'Contract lifecycle management',
    category: 'Document & E-Signature',
    status: 'available',
    icon: <FileText className="w-6 h-6" />,
    features: ['Contract management', 'Workflow automation', 'AI extraction'],
    docsUrl: 'https://developer.ironcladapp.com',
  },
  {
    id: 'dropbox_sign',
    name: 'Dropbox Sign',
    description: 'Simple e-signature solution',
    category: 'Document & E-Signature',
    status: 'available',
    icon: <FileText className="w-6 h-6" />,
    features: ['E-signatures', 'Templates', 'Team management'],
  },
  // Communication
  {
    id: 'slack',
    name: 'Slack',
    description: 'Team communication and notifications',
    category: 'Communication',
    status: 'connected',
    icon: <MessageSquare className="w-6 h-6" />,
    features: ['Deal notifications', 'Approval workflows', 'Status updates', 'Team channels'],
    docsUrl: 'https://api.slack.com',
  },
  {
    id: 'microsoft_teams',
    name: 'Microsoft Teams',
    description: 'Enterprise collaboration platform',
    category: 'Communication',
    status: 'available',
    icon: <MessageSquare className="w-6 h-6" />,
    features: ['Notifications', 'Approvals', 'File sharing'],
  },
  // Data & Analytics
  {
    id: 'snowflake',
    name: 'Snowflake',
    description: 'Cloud data warehouse',
    category: 'Data & Analytics',
    status: 'available',
    icon: <BarChart3 className="w-6 h-6" />,
    features: ['Data sync', 'Analytics', 'Reporting'],
    docsUrl: 'https://docs.snowflake.com',
  },
  {
    id: 'salesforce',
    name: 'Salesforce',
    description: 'CRM and deal tracking',
    category: 'Data & Analytics',
    status: 'coming_soon',
    icon: <Users className="w-6 h-6" />,
    features: ['Deal sync', 'Contact management', 'Pipeline tracking'],
  },
  // Compliance
  {
    id: 'chainalysis',
    name: 'Chainalysis',
    description: 'Blockchain compliance and investigation',
    category: 'Compliance',
    status: 'coming_soon',
    icon: <Lock className="w-6 h-6" />,
    features: ['Crypto compliance', 'Transaction monitoring', 'Risk scoring'],
  },
  {
    id: 'dow_jones',
    name: 'Dow Jones Risk & Compliance',
    description: 'Risk data and due diligence',
    category: 'Compliance',
    status: 'available',
    icon: <Globe className="w-6 h-6" />,
    features: ['Sanctions screening', 'PEP checks', 'Adverse media'],
  },
];

const CATEGORIES = [
  'All',
  'Identity & KYC',
  'Banking & Payments',
  'Cap Table & Equity',
  'Document & E-Signature',
  'Communication',
  'Data & Analytics',
  'Compliance',
];

export function Integrations() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedIntegration, setSelectedIntegration] = useState<Integration | null>(null);

  const filteredIntegrations = INTEGRATIONS.filter((integration) => {
    const matchesSearch = 
      integration.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      integration.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = 
      selectedCategory === 'All' || integration.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getStatusBadge = (status: Integration['status']) => {
    switch (status) {
      case 'connected':
        return (
          <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Connected
          </Badge>
        );
      case 'available':
        return (
          <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">
            <Zap className="w-3 h-3 mr-1" />
            Available
          </Badge>
        );
      case 'coming_soon':
        return (
          <Badge className="bg-slate-500/20 text-slate-300 border-slate-500/30">
            <Clock className="w-3 h-3 mr-1" />
            Coming Soon
          </Badge>
        );
    }
  };

  const connectedCount = INTEGRATIONS.filter((i) => i.status === 'connected').length;
  const availableCount = INTEGRATIONS.filter((i) => i.status === 'available').length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Integrations</h1>
            <p className="text-slate-400">
              Connect PIVT with your existing tools and services
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="text-white font-semibold">{connectedCount} Connected</p>
              <p className="text-slate-400 text-sm">{availableCount} Available</p>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search integrations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-slate-800 border-slate-700 text-white"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  selectedCategory === category
                    ? 'bg-blue-500 text-white'
                    : 'text-slate-400 hover:text-white'
                )}
              >
                {category}
              </Button>
            ))}
          </div>
        </div>

        {/* Integration Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredIntegrations.map((integration) => (
            <Card
              key={integration.id}
              className={cn(
                'bg-slate-800/50 border-slate-700 hover:bg-slate-800 transition-all cursor-pointer',
                integration.status === 'connected' && 'border-l-4 border-l-green-500',
                selectedIntegration?.id === integration.id && 'ring-2 ring-blue-500'
              )}
              onClick={() => setSelectedIntegration(integration)}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className={cn(
                      'w-12 h-12 rounded-lg flex items-center justify-center',
                      integration.status === 'connected'
                        ? 'bg-green-500/20 text-green-400'
                        : integration.status === 'available'
                        ? 'bg-blue-500/20 text-blue-400'
                        : 'bg-slate-700 text-slate-400'
                    )}>
                      {integration.icon}
                    </div>
                    <div>
                      <h3 className="text-white font-semibold">{integration.name}</h3>
                      <p className="text-slate-500 text-xs">{integration.category}</p>
                    </div>
                  </div>
                  {getStatusBadge(integration.status)}
                </div>

                <p className="text-slate-400 text-sm mb-4">{integration.description}</p>

                <div className="flex flex-wrap gap-1">
                  {integration.features.slice(0, 3).map((feature, index) => (
                    <Badge
                      key={index}
                      variant="secondary"
                      className="bg-slate-700 text-slate-300 text-xs"
                    >
                      {feature}
                    </Badge>
                  ))}
                  {integration.features.length > 3 && (
                    <Badge variant="secondary" className="bg-slate-700 text-slate-400 text-xs">
                      +{integration.features.length - 3} more
                    </Badge>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-slate-700 flex items-center justify-between">
                  {integration.status === 'connected' ? (
                    <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white">
                      <Settings className="w-4 h-4 mr-1" />
                      Configure
                    </Button>
                  ) : integration.status === 'available' ? (
                    <Button size="sm" className="bg-blue-500 hover:bg-blue-600">
                      <Zap className="w-4 h-4 mr-1" />
                      Connect
                    </Button>
                  ) : (
                    <Button variant="ghost" size="sm" disabled className="text-slate-500">
                      <Clock className="w-4 h-4 mr-1" />
                      Coming Soon
                    </Button>
                  )}
                  {integration.docsUrl && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-slate-400 hover:text-white"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(integration.docsUrl, '_blank');
                      }}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Selected Integration Detail */}
        {selectedIntegration && (
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className={cn(
                    'w-16 h-16 rounded-xl flex items-center justify-center',
                    selectedIntegration.status === 'connected'
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-blue-500/20 text-blue-400'
                  )}>
                    {selectedIntegration.icon}
                  </div>
                  <div>
                    <CardTitle className="text-white text-xl">
                      {selectedIntegration.name}
                    </CardTitle>
                    <CardDescription className="text-slate-400">
                      {selectedIntegration.description}
                    </CardDescription>
                  </div>
                </div>
                {getStatusBadge(selectedIntegration.status)}
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h4 className="text-white font-medium mb-3">Features</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {selectedIntegration.features.map((feature, index) => (
                    <div
                      key={index}
                      className="flex items-center space-x-2 p-3 bg-slate-700/50 rounded-lg"
                    >
                      <CheckCircle2 className="w-4 h-4 text-green-400" />
                      <span className="text-slate-300 text-sm">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {selectedIntegration.status === 'connected' && (
                <div>
                  <h4 className="text-white font-medium mb-3">Configuration</h4>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
                      <div>
                        <p className="text-white font-medium">Auto-sync enabled</p>
                        <p className="text-slate-400 text-sm">
                          Automatically sync data every 15 minutes
                        </p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
                      <div>
                        <p className="text-white font-medium">Webhook notifications</p>
                        <p className="text-slate-400 text-sm">
                          Receive real-time updates via webhooks
                        </p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-3">
                {selectedIntegration.status === 'connected' ? (
                  <>
                    <Button className="bg-blue-500 hover:bg-blue-600">
                      <Settings className="w-4 h-4 mr-2" />
                      Manage Integration
                    </Button>
                    <Button variant="outline" className="border-red-500 text-red-400 hover:bg-red-500/10">
                      Disconnect
                    </Button>
                  </>
                ) : selectedIntegration.status === 'available' ? (
                  <Button className="bg-green-500 hover:bg-green-600">
                    <Zap className="w-4 h-4 mr-2" />
                    Connect {selectedIntegration.name}
                  </Button>
                ) : (
                  <Button disabled className="bg-slate-600">
                    <Clock className="w-4 h-4 mr-2" />
                    Coming Soon
                  </Button>
                )}
                {selectedIntegration.docsUrl && (
                  <Button
                    variant="outline"
                    className="border-slate-600 text-slate-300"
                    onClick={() => window.open(selectedIntegration.docsUrl, '_blank')}
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    View Documentation
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export default Integrations;
