import React, { useState, useEffect } from 'react';
import { RefreshCw, ExternalLink, AlertCircle } from 'lucide-react';
import { StatusBanner } from '@/components/status/StatusBanner';
import { ComponentList } from '@/components/status/ComponentList';
import { UptimeGraph } from '@/components/status/UptimeGraph';
import { LatencyTable } from '@/components/status/LatencyTable';
import { IncidentList } from '@/components/status/IncidentList';
import { MaintenanceSchedule } from '@/components/status/MaintenanceSchedule';
import { SubscribeForm } from '@/components/status/SubscribeForm';
import { 
  useStatusPage, 
  SystemComponent, 
  Incident, 
  UptimeMetric,
  MaintenanceWindow 
} from '@/hooks/useStatusPage';

// Mock data for development/demo
const mockComponents: SystemComponent[] = [
  {
    id: 'api',
    name: 'API',
    description: 'Core REST API endpoints',
    category: 'Core',
    status: 'operational',
    is_critical: true,
    display_order: 1,
    latency_ms: 45,
    latency_p50_ms: 42,
    latency_p95_ms: 89,
    latency_p99_ms: 156,
    uptime_30d: 99.98,
    last_check_at: new Date().toISOString()
  },
  {
    id: 'database',
    name: 'Database',
    description: 'PostgreSQL database cluster',
    category: 'Core',
    status: 'operational',
    is_critical: true,
    display_order: 2,
    latency_ms: 12,
    latency_p50_ms: 10,
    latency_p95_ms: 25,
    latency_p99_ms: 48,
    uptime_30d: 99.99,
    last_check_at: new Date().toISOString()
  },
  {
    id: 'ai_services',
    name: 'AI Services',
    description: 'Document classification and extraction',
    category: 'AI',
    status: 'operational',
    is_critical: true,
    display_order: 3,
    latency_ms: 2340,
    latency_p50_ms: 2100,
    latency_p95_ms: 4500,
    latency_p99_ms: 8200,
    uptime_30d: 99.95,
    last_check_at: new Date().toISOString()
  },
  {
    id: 'document_processing',
    name: 'Document Processing',
    description: 'Upload, storage, and OCR',
    category: 'AI',
    status: 'operational',
    is_critical: false,
    display_order: 4,
    latency_ms: 1850,
    latency_p50_ms: 1500,
    latency_p95_ms: 3200,
    latency_p99_ms: 5800,
    uptime_30d: 99.97,
    last_check_at: new Date().toISOString()
  },
  {
    id: 'payments',
    name: 'Payment Processing',
    description: 'Payment staging and execution',
    category: 'Core',
    status: 'operational',
    is_critical: true,
    display_order: 5,
    latency_ms: 320,
    latency_p50_ms: 280,
    latency_p95_ms: 520,
    latency_p99_ms: 890,
    uptime_30d: 99.99,
    last_check_at: new Date().toISOString()
  },
  {
    id: 'webhooks',
    name: 'Webhooks',
    description: 'Event delivery system',
    category: 'Integrations',
    status: 'operational',
    is_critical: false,
    display_order: 6,
    latency_ms: 85,
    latency_p50_ms: 72,
    latency_p95_ms: 145,
    latency_p99_ms: 280,
    uptime_30d: 99.96,
    last_check_at: new Date().toISOString()
  },
  {
    id: 'authentication',
    name: 'Authentication',
    description: 'API keys and OAuth',
    category: 'Core',
    status: 'operational',
    is_critical: true,
    display_order: 7,
    latency_ms: 28,
    latency_p50_ms: 24,
    latency_p95_ms: 45,
    latency_p99_ms: 78,
    uptime_30d: 99.99,
    last_check_at: new Date().toISOString()
  }
];

const mockIncidents: Incident[] = [
  {
    id: 'inc_001',
    title: 'Elevated AI Service Latency',
    description: 'Users may experience slower than normal document processing times.',
    status: 'resolved',
    severity: 'minor',
    affected_components: ['ai_services'],
    started_at: '2024-12-20T14:30:00Z',
    resolved_at: '2024-12-20T15:45:00Z',
    updates: [
      {
        id: 'upd_004',
        status: 'resolved',
        message: 'The issue has been resolved. AI service latency has returned to normal levels. We have scaled up our inference cluster to handle increased load.',
        created_at: '2024-12-20T15:45:00Z'
      },
      {
        id: 'upd_003',
        status: 'monitoring',
        message: 'We have identified and addressed the root cause. Monitoring for stability.',
        created_at: '2024-12-20T15:20:00Z'
      },
      {
        id: 'upd_002',
        status: 'identified',
        message: 'The issue has been identified as increased load on the AI inference cluster due to a spike in document processing requests.',
        created_at: '2024-12-20T14:50:00Z'
      },
      {
        id: 'upd_001',
        status: 'investigating',
        message: 'We are investigating reports of elevated latency in AI document processing.',
        created_at: '2024-12-20T14:30:00Z'
      }
    ]
  }
];

const mockMaintenanceWindows: MaintenanceWindow[] = [
  {
    id: 'maint_001',
    title: 'Database Maintenance',
    description: 'Routine database optimization and index rebuilding. No downtime expected, but some queries may be slower.',
    affected_components: ['database'],
    scheduled_start: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
    scheduled_end: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000).toISOString(), // 2 hours duration
    status: 'scheduled'
  }
];

// Generate mock uptime metrics
const generateMockUptimeMetrics = (): UptimeMetric[] => {
  const metrics: UptimeMetric[] = [];
  const today = new Date();
  
  for (let i = 89; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    // Generate realistic uptime data
    const rand = Math.random();
    let uptime = 100;
    if (rand > 0.98) {
      uptime = 95 + Math.random() * 4;
    } else if (rand > 0.95) {
      uptime = 99 + Math.random() * 0.9;
    } else {
      uptime = 99.9 + Math.random() * 0.1;
    }
    
    metrics.push({
      date: dateStr,
      component_id: 'overall',
      uptime_pct: uptime,
      total_checks: 1440,
      failed_checks: Math.round((100 - uptime) * 14.4),
      avg_latency_ms: 50 + Math.random() * 100,
      p50_latency_ms: 40 + Math.random() * 80,
      p95_latency_ms: 100 + Math.random() * 200,
      p99_latency_ms: 200 + Math.random() * 400
    });
  }
  
  return metrics;
};

const StatusPage: React.FC = () => {
  // In production, use the real hook:
  // const { data, loading, error, refetch } = useStatusPage();
  
  // For demo, use mock data
  const [components] = useState<SystemComponent[]>(mockComponents);
  const [activeIncidents] = useState<Incident[]>(mockIncidents.filter(i => i.status !== 'resolved'));
  const [pastIncidents] = useState<Incident[]>(mockIncidents.filter(i => i.status === 'resolved'));
  const [uptimeMetrics] = useState<UptimeMetric[]>(generateMockUptimeMetrics());
  const [maintenanceWindows] = useState<MaintenanceWindow[]>(mockMaintenanceWindows);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Calculate overall status
  const getOverallStatus = (): 'operational' | 'degraded' | 'partial_outage' | 'major_outage' | 'maintenance' => {
    const statuses = components.map(c => c.status);
    if (statuses.includes('major_outage')) return 'major_outage';
    if (statuses.includes('partial_outage')) return 'partial_outage';
    if (statuses.includes('degraded')) return 'degraded';
    if (statuses.includes('maintenance')) return 'maintenance';
    return 'operational';
  };

  // Calculate overall uptime
  const getOverallUptime = (): number => {
    if (components.length === 0) return 100;
    return components.reduce((sum, c) => sum + c.uptime_30d, 0) / components.length;
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // Simulate refresh
    await new Promise(resolve => setTimeout(resolve, 1000));
    setLastUpdated(new Date());
    setIsRefreshing(false);
  };

  const handleSubscribe = async (email: string) => {
    // In production, this would call your API
    console.log('Subscribing:', email);
    await new Promise(resolve => setTimeout(resolve, 1000));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">P</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">PIVT Status</h1>
                <p className="text-sm text-gray-500">System Status & Uptime</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <a
                href="https://docs.pivt.io"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
              >
                API Docs
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Overall Status Banner */}
        <section className="mb-8">
          <StatusBanner 
            status={getOverallStatus()} 
            uptime={getOverallUptime()}
            lastUpdated={lastUpdated}
          />
        </section>

        {/* Active Incidents */}
        {activeIncidents.length > 0 && (
          <section className="mb-8">
            <IncidentList 
              incidents={activeIncidents}
              components={components}
              title="Active Incidents"
              emptyMessage="No active incidents"
            />
          </section>
        )}

        {/* Maintenance Schedule */}
        {maintenanceWindows.length > 0 && (
          <section className="mb-8">
            <MaintenanceSchedule 
              windows={maintenanceWindows}
              components={components}
            />
          </section>
        )}

        {/* Uptime Graph */}
        <section className="mb-8">
          <UptimeGraph 
            metrics={uptimeMetrics}
            days={90}
          />
        </section>

        {/* System Components */}
        <section className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">System Components</h2>
          <ComponentList components={components} />
        </section>

        {/* Latency Overview */}
        <section className="mb-8">
          <LatencyTable 
            components={components}
            showTrend={true}
          />
        </section>

        {/* Past Incidents */}
        <section className="mb-8">
          <IncidentList 
            incidents={pastIncidents}
            components={components}
            title="Past Incidents"
            emptyMessage="No incidents in the past 90 days"
            showSearch={true}
            maxItems={5}
          />
        </section>

        {/* Subscribe */}
        <section className="mb-8">
          <SubscribeForm onSubscribe={handleSubscribe} />
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between text-sm text-gray-500">
            <div className="flex items-center gap-4">
              <span>© 2024 PIVT</span>
              <a href="/privacy" className="hover:text-gray-700">Privacy</a>
              <a href="/terms" className="hover:text-gray-700">Terms</a>
            </div>
            <div className="flex items-center gap-4">
              <a href="https://twitter.com/pivt" className="hover:text-gray-700">Twitter</a>
              <a href="https://github.com/pivt" className="hover:text-gray-700">GitHub</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default StatusPage;
