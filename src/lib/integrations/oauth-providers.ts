// OAuth Provider Configuration
export interface OAuthProvider {
  id: string;
  name: string;
  authUrl: string;
  tokenUrl: string;
  scopes: string[];
  supportsOAuth: boolean;
  unifiedPlatforms?: ('merge' | 'codat' | 'finch')[];
}

export const oauthProviders: Record<string, OAuthProvider> = {
  // Data Warehouses
  snowflake: {
    id: 'snowflake',
    name: 'Snowflake',
    authUrl: 'https://app.snowflake.com/oauth/authorize',
    tokenUrl: 'https://app.snowflake.com/oauth/token',
    scopes: ['session:role:ANALYST'],
    supportsOAuth: true,
  },
  databricks: {
    id: 'databricks',
    name: 'Databricks',
    authUrl: 'https://accounts.cloud.databricks.com/oidc/authorize',
    tokenUrl: 'https://accounts.cloud.databricks.com/oidc/token',
    scopes: ['all-apis'],
    supportsOAuth: true,
  },
  bigquery: {
    id: 'bigquery',
    name: 'Google BigQuery',
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scopes: ['https://www.googleapis.com/auth/bigquery'],
    supportsOAuth: true,
  },

  // Cap Table Platforms
  carta: {
    id: 'carta',
    name: 'Carta',
    authUrl: 'https://app.carta.com/oauth/authorize',
    tokenUrl: 'https://app.carta.com/oauth/token',
    scopes: ['read:cap_table', 'read:stakeholders', 'read:securities'],
    supportsOAuth: true,
  },
  pulley: {
    id: 'pulley',
    name: 'Pulley',
    authUrl: 'https://pulley.com/oauth/authorize',
    tokenUrl: 'https://pulley.com/oauth/token',
    scopes: ['cap_table:read'],
    supportsOAuth: true,
  },
  shareworks: {
    id: 'shareworks',
    name: 'Shareworks',
    authUrl: 'https://www.shareworks.com/oauth2/authorize',
    tokenUrl: 'https://www.shareworks.com/oauth2/token',
    scopes: ['read'],
    supportsOAuth: true,
    unifiedPlatforms: ['merge'],
  },

  // Payment Rails
  plaid: {
    id: 'plaid',
    name: 'Plaid',
    authUrl: 'https://my.plaid.com/oauth',
    tokenUrl: 'https://api.plaid.com/link/token/create',
    scopes: ['transactions', 'auth', 'identity'],
    supportsOAuth: true,
  },
  'modern-treasury': {
    id: 'modern-treasury',
    name: 'Modern Treasury',
    authUrl: '',
    tokenUrl: '',
    scopes: [],
    supportsOAuth: false, // API key only
  },
  'stripe-treasury': {
    id: 'stripe-treasury',
    name: 'Stripe Treasury',
    authUrl: 'https://connect.stripe.com/oauth/authorize',
    tokenUrl: 'https://connect.stripe.com/oauth/token',
    scopes: ['read_write'],
    supportsOAuth: true,
  },

  // KYC/AML
  persona: {
    id: 'persona',
    name: 'Persona',
    authUrl: '',
    tokenUrl: '',
    scopes: [],
    supportsOAuth: false, // API key only
  },
  alloy: {
    id: 'alloy',
    name: 'Alloy',
    authUrl: '',
    tokenUrl: '',
    scopes: [],
    supportsOAuth: false, // API key only
  },

  // CRM
  salesforce: {
    id: 'salesforce',
    name: 'Salesforce',
    authUrl: 'https://login.salesforce.com/services/oauth2/authorize',
    tokenUrl: 'https://login.salesforce.com/services/oauth2/token',
    scopes: ['api', 'refresh_token'],
    supportsOAuth: true,
    unifiedPlatforms: ['merge'],
  },
  hubspot: {
    id: 'hubspot',
    name: 'HubSpot',
    authUrl: 'https://app.hubspot.com/oauth/authorize',
    tokenUrl: 'https://api.hubapi.com/oauth/v1/token',
    scopes: ['crm.objects.contacts.read', 'crm.objects.deals.read'],
    supportsOAuth: true,
    unifiedPlatforms: ['merge'],
  },
  affinity: {
    id: 'affinity',
    name: 'Affinity',
    authUrl: '',
    tokenUrl: '',
    scopes: [],
    supportsOAuth: false, // API key only
    unifiedPlatforms: ['merge'],
  },

  // Document Storage
  'google-drive': {
    id: 'google-drive',
    name: 'Google Drive',
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scopes: ['https://www.googleapis.com/auth/drive.readonly'],
    supportsOAuth: true,
  },
  dropbox: {
    id: 'dropbox',
    name: 'Dropbox',
    authUrl: 'https://www.dropbox.com/oauth2/authorize',
    tokenUrl: 'https://api.dropbox.com/oauth2/token',
    scopes: ['files.metadata.read', 'files.content.read'],
    supportsOAuth: true,
  },
  box: {
    id: 'box',
    name: 'Box',
    authUrl: 'https://account.box.com/api/oauth2/authorize',
    tokenUrl: 'https://api.box.com/oauth2/token',
    scopes: ['root_readonly'],
    supportsOAuth: true,
  },

  // Accounting/ERP
  quickbooks: {
    id: 'quickbooks',
    name: 'QuickBooks',
    authUrl: 'https://appcenter.intuit.com/connect/oauth2',
    tokenUrl: 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer',
    scopes: ['com.intuit.quickbooks.accounting'],
    supportsOAuth: true,
    unifiedPlatforms: ['codat'],
  },
  xero: {
    id: 'xero',
    name: 'Xero',
    authUrl: 'https://login.xero.com/identity/connect/authorize',
    tokenUrl: 'https://identity.xero.com/connect/token',
    scopes: ['openid', 'profile', 'email', 'accounting.transactions.read'],
    supportsOAuth: true,
    unifiedPlatforms: ['codat'],
  },
  netsuite: {
    id: 'netsuite',
    name: 'NetSuite',
    authUrl: '',
    tokenUrl: '',
    scopes: [],
    supportsOAuth: false, // Token-based auth
    unifiedPlatforms: ['codat'],
  },
  'sage-intacct': {
    id: 'sage-intacct',
    name: 'Sage Intacct',
    authUrl: '',
    tokenUrl: '',
    scopes: [],
    supportsOAuth: false, // API key only
    unifiedPlatforms: ['codat'],
  },
};

// Unified platform configurations
export interface UnifiedPlatform {
  id: 'merge' | 'codat' | 'finch';
  name: string;
  description: string;
  logo: string;
  categories: string[];
  integrationCount: number;
  docsUrl: string;
}

export const unifiedPlatforms: UnifiedPlatform[] = [
  {
    id: 'merge',
    name: 'Merge.dev',
    description: 'Unified API for HR, ATS, CRM, Accounting, and more',
    logo: '#6366F1',
    categories: ['CRM', 'HRIS', 'ATS', 'Accounting', 'Ticketing', 'File Storage'],
    integrationCount: 180,
    docsUrl: 'https://docs.merge.dev',
  },
  {
    id: 'codat',
    name: 'Codat',
    description: 'Universal API for business data',
    logo: '#2563EB',
    categories: ['Accounting', 'Banking', 'Commerce'],
    integrationCount: 40,
    docsUrl: 'https://docs.codat.io',
  },
  {
    id: 'finch',
    name: 'Finch',
    description: 'Universal API for employment systems',
    logo: '#10B981',
    categories: ['Payroll', 'HRIS', 'Benefits'],
    integrationCount: 200,
    docsUrl: 'https://developer.tryfinch.com',
  },
];

// Get integrations available via a unified platform
export function getIntegrationsForPlatform(platformId: 'merge' | 'codat' | 'finch'): string[] {
  return Object.entries(oauthProviders)
    .filter(([_, provider]) => provider.unifiedPlatforms?.includes(platformId))
    .map(([id]) => id);
}
