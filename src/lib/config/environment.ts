/**
 * PIVT Environment Configuration
 * Centralized configuration management for all environments
 */

// ============ Environment Types ============

export type Environment = 'development' | 'staging' | 'production';

export interface EnvironmentConfig {
  environment: Environment;
  
  // API Configuration
  api: {
    baseUrl: string;
    timeout: number;
    retryAttempts: number;
    retryDelay: number;
  };
  
  // Supabase Configuration
  supabase: {
    url: string;
    anonKey: string;
    serviceRoleKey?: string;
  };
  
  // Feature Flags
  features: {
    enableDemoMode: boolean;
    enableMockPayments: boolean;
    enableAIExtraction: boolean;
    enableRealTimeSync: boolean;
    enableAuditLogging: boolean;
    enableFraudDetection: boolean;
    enableSanctionsScreening: boolean;
    enableKYCVerification: boolean;
    enablePaymentProcessing: boolean;
    enableDocumentOCR: boolean;
    enableEmailNotifications: boolean;
    enableSlackNotifications: boolean;
    enableWebhooks: boolean;
  };
  
  // Payment Configuration
  payments: {
    enabledRails: string[];
    defaultCurrency: string;
    maxTransactionAmount: number;
    requireDualApproval: boolean;
    approvalThreshold: number;
    mockProcessorEnabled: boolean;
  };
  
  // KYC Configuration
  kyc: {
    provider: 'persona' | 'jumio' | 'onfido' | 'mock';
    apiKey?: string;
    templateId?: string;
    webhookSecret?: string;
    expirationDays: number;
  };
  
  // Document Processing
  documents: {
    maxFileSizeMB: number;
    allowedMimeTypes: string[];
    ocrProvider: 'google' | 'aws' | 'azure' | 'mock';
    aiProvider: 'openai' | 'gemini' | 'anthropic' | 'mock';
    aiModel: string;
    storageProvider: 'supabase' | 's3' | 'gcs';
  };
  
  // Notifications
  notifications: {
    emailProvider: 'sendgrid' | 'ses' | 'resend' | 'mock';
    fromEmail: string;
    fromName: string;
    slackWebhookUrl?: string;
  };
  
  // Security
  security: {
    sessionTimeoutMinutes: number;
    maxLoginAttempts: number;
    lockoutDurationMinutes: number;
    requireMFA: boolean;
    allowedOrigins: string[];
  };
  
  // Monitoring
  monitoring: {
    enableErrorTracking: boolean;
    enablePerformanceMonitoring: boolean;
    sentryDsn?: string;
    logLevel: 'debug' | 'info' | 'warn' | 'error';
  };
}

// ============ Environment Detection ============

export function detectEnvironment(): Environment {
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const envVar = import.meta.env.VITE_ENVIRONMENT || import.meta.env.MODE;
  
  if (envVar === 'production' || hostname.includes('pivtflow.com')) {
    return 'production';
  }
  if (envVar === 'staging' || hostname.includes('staging')) {
    return 'staging';
  }
  return 'development';
}

// ============ Environment Configurations ============

const developmentConfig: EnvironmentConfig = {
  environment: 'development',
  
  api: {
    baseUrl: 'http://localhost:3000',
    timeout: 30000,
    retryAttempts: 3,
    retryDelay: 1000,
  },
  
  supabase: {
    url: import.meta.env.VITE_SUPABASE_URL || '',
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  },
  
  features: {
    enableDemoMode: true,
    enableMockPayments: true,
    enableAIExtraction: true,
    enableRealTimeSync: true,
    enableAuditLogging: true,
    enableFraudDetection: true,
    enableSanctionsScreening: false, // Use mock in dev
    enableKYCVerification: true,
    enablePaymentProcessing: true,
    enableDocumentOCR: true,
    enableEmailNotifications: false, // Disabled in dev
    enableSlackNotifications: false,
    enableWebhooks: true,
  },
  
  payments: {
    enabledRails: ['wire', 'ach', 'rtp'],
    defaultCurrency: 'USD',
    maxTransactionAmount: 100000000,
    requireDualApproval: false,
    approvalThreshold: 100000,
    mockProcessorEnabled: true,
  },
  
  kyc: {
    provider: 'mock',
    expirationDays: 365,
  },
  
  documents: {
    maxFileSizeMB: 50,
    allowedMimeTypes: [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
      'image/png',
      'image/jpeg',
    ],
    ocrProvider: 'mock',
    aiProvider: 'mock',
    aiModel: 'gpt-4-turbo',
    storageProvider: 'supabase',
  },
  
  notifications: {
    emailProvider: 'mock',
    fromEmail: 'dev@pivtflow.com',
    fromName: 'PIVT Development',
  },
  
  security: {
    sessionTimeoutMinutes: 480, // 8 hours
    maxLoginAttempts: 10,
    lockoutDurationMinutes: 5,
    requireMFA: false,
    allowedOrigins: ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:8080'],
  },
  
  monitoring: {
    enableErrorTracking: false,
    enablePerformanceMonitoring: false,
    logLevel: 'debug',
  },
};

const stagingConfig: EnvironmentConfig = {
  ...developmentConfig,
  environment: 'staging',
  
  api: {
    baseUrl: 'https://staging-api.pivtflow.com',
    timeout: 30000,
    retryAttempts: 3,
    retryDelay: 1000,
  },
  
  features: {
    ...developmentConfig.features,
    enableDemoMode: true,
    enableMockPayments: true, // Still use mock in staging
    enableEmailNotifications: true,
    enableSlackNotifications: true,
  },
  
  payments: {
    ...developmentConfig.payments,
    requireDualApproval: true,
    mockProcessorEnabled: true,
  },
  
  kyc: {
    provider: 'persona',
    templateId: import.meta.env.VITE_PERSONA_TEMPLATE_ID,
    expirationDays: 365,
  },
  
  documents: {
    ...developmentConfig.documents,
    ocrProvider: 'google',
    aiProvider: 'gemini',
    aiModel: 'gemini-1.5-pro',
  },
  
  notifications: {
    emailProvider: 'resend',
    fromEmail: 'staging@pivtflow.com',
    fromName: 'PIVT Staging',
  },
  
  security: {
    ...developmentConfig.security,
    sessionTimeoutMinutes: 120,
    requireMFA: false,
    allowedOrigins: ['https://staging.pivtflow.com'],
  },
  
  monitoring: {
    enableErrorTracking: true,
    enablePerformanceMonitoring: true,
    sentryDsn: import.meta.env.VITE_SENTRY_DSN,
    logLevel: 'info',
  },
};

const productionConfig: EnvironmentConfig = {
  ...stagingConfig,
  environment: 'production',
  
  api: {
    baseUrl: 'https://api.pivtflow.com',
    timeout: 30000,
    retryAttempts: 3,
    retryDelay: 1000,
  },
  
  features: {
    enableDemoMode: false,
    enableMockPayments: false,
    enableAIExtraction: true,
    enableRealTimeSync: true,
    enableAuditLogging: true,
    enableFraudDetection: true,
    enableSanctionsScreening: true,
    enableKYCVerification: true,
    enablePaymentProcessing: true,
    enableDocumentOCR: true,
    enableEmailNotifications: true,
    enableSlackNotifications: true,
    enableWebhooks: true,
  },
  
  payments: {
    enabledRails: ['wire', 'ach', 'international_wire'],
    defaultCurrency: 'USD',
    maxTransactionAmount: 100000000,
    requireDualApproval: true,
    approvalThreshold: 50000,
    mockProcessorEnabled: false,
  },
  
  kyc: {
    provider: 'persona',
    templateId: import.meta.env.VITE_PERSONA_TEMPLATE_ID,
    webhookSecret: import.meta.env.VITE_PERSONA_WEBHOOK_SECRET,
    expirationDays: 365,
  },
  
  documents: {
    maxFileSizeMB: 100,
    allowedMimeTypes: [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
      'image/png',
      'image/jpeg',
    ],
    ocrProvider: 'google',
    aiProvider: 'gemini',
    aiModel: 'gemini-1.5-pro',
    storageProvider: 'supabase',
  },
  
  notifications: {
    emailProvider: 'resend',
    fromEmail: 'notifications@pivtflow.com',
    fromName: 'PIVT',
    slackWebhookUrl: import.meta.env.VITE_SLACK_WEBHOOK_URL,
  },
  
  security: {
    sessionTimeoutMinutes: 60,
    maxLoginAttempts: 5,
    lockoutDurationMinutes: 30,
    requireMFA: true,
    allowedOrigins: ['https://app.pivtflow.com', 'https://pivtflow.com'],
  },
  
  monitoring: {
    enableErrorTracking: true,
    enablePerformanceMonitoring: true,
    sentryDsn: import.meta.env.VITE_SENTRY_DSN,
    logLevel: 'warn',
  },
};

// ============ Configuration Export ============

const configs: Record<Environment, EnvironmentConfig> = {
  development: developmentConfig,
  staging: stagingConfig,
  production: productionConfig,
};

export function getConfig(): EnvironmentConfig {
  const env = detectEnvironment();
  return configs[env];
}

export const config = getConfig();

// ============ Feature Flag Helpers ============

export function isFeatureEnabled(feature: keyof EnvironmentConfig['features']): boolean {
  return config.features[feature];
}

export function isDevelopment(): boolean {
  return config.environment === 'development';
}

export function isStaging(): boolean {
  return config.environment === 'staging';
}

export function isProduction(): boolean {
  return config.environment === 'production';
}

// ============ Logging ============

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const logLevels: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

class Logger {
  private minLevel: number;

  constructor() {
    this.minLevel = logLevels[config.monitoring.logLevel];
  }

  private shouldLog(level: LogLevel): boolean {
    return logLevels[level] >= this.minLevel;
  }

  private formatMessage(level: LogLevel, message: string, data?: any): string {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;
    return data ? `${prefix} ${message} ${JSON.stringify(data)}` : `${prefix} ${message}`;
  }

  debug(message: string, data?: any): void {
    if (this.shouldLog('debug')) {
      console.debug(this.formatMessage('debug', message, data));
    }
  }

  info(message: string, data?: any): void {
    if (this.shouldLog('info')) {
      console.info(this.formatMessage('info', message, data));
    }
  }

  warn(message: string, data?: any): void {
    if (this.shouldLog('warn')) {
      console.warn(this.formatMessage('warn', message, data));
    }
  }

  error(message: string, error?: Error | any): void {
    if (this.shouldLog('error')) {
      console.error(this.formatMessage('error', message, error));
      
      // Send to error tracking in production
      if (config.monitoring.enableErrorTracking && error) {
        // Would integrate with Sentry here
        // Sentry.captureException(error);
      }
    }
  }
}

export const logger = new Logger();
