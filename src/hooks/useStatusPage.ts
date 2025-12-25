import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Types
export interface SystemComponent {
  id: string;
  name: string;
  description: string;
  category: string;
  status: 'operational' | 'degraded' | 'partial_outage' | 'major_outage' | 'maintenance';
  is_critical: boolean;
  display_order: number;
  latency_ms: number | null;
  latency_p50_ms: number | null;
  latency_p95_ms: number | null;
  latency_p99_ms: number | null;
  uptime_30d: number;
  last_check_at: string;
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  status: 'investigating' | 'identified' | 'monitoring' | 'resolved';
  severity: 'minor' | 'major' | 'critical';
  affected_components: string[];
  started_at: string;
  resolved_at: string | null;
  updates: IncidentUpdate[];
}

export interface IncidentUpdate {
  id: string;
  status: string;
  message: string;
  created_at: string;
}

export interface UptimeMetric {
  date: string;
  component_id: string;
  uptime_pct: number;
  total_checks: number;
  failed_checks: number;
  avg_latency_ms: number;
  p50_latency_ms: number;
  p95_latency_ms: number;
  p99_latency_ms: number;
}

export interface MaintenanceWindow {
  id: string;
  title: string;
  description: string;
  affected_components: string[];
  scheduled_start: string;
  scheduled_end: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
}

export interface StatusPageData {
  components: SystemComponent[];
  activeIncidents: Incident[];
  pastIncidents: Incident[];
  uptimeMetrics: UptimeMetric[];
  maintenanceWindows: MaintenanceWindow[];
  overallStatus: 'operational' | 'degraded' | 'partial_outage' | 'major_outage' | 'maintenance';
  overallUptime: number;
  lastUpdated: Date;
}

// Hook for fetching system components
export function useSystemComponents() {
  const [components, setComponents] = useState<SystemComponent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchComponents = useCallback(async () => {
    try {
      setLoading(true);
      
      // Fetch from system_components table
      const { data, error: fetchError } = await supabase
        .from('system_components')
        .select('*')
        .order('display_order', { ascending: true });

      if (fetchError) throw fetchError;

      // Transform data to match our interface
      const transformedComponents: SystemComponent[] = (data || []).map(comp => ({
        id: comp.id,
        name: comp.name,
        description: comp.description || '',
        category: comp.category,
        status: comp.status,
        is_critical: comp.is_critical,
        display_order: comp.display_order,
        latency_ms: null, // Will be populated from metrics
        latency_p50_ms: null,
        latency_p95_ms: null,
        latency_p99_ms: null,
        uptime_30d: 99.99, // Default, will be calculated
        last_check_at: comp.last_check_at
      }));

      setComponents(transformedComponents);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch components'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchComponents();
  }, [fetchComponents]);

  return { components, loading, error, refetch: fetchComponents };
}

// Hook for fetching incidents
export function useIncidents(options?: { limit?: number; includeResolved?: boolean }) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchIncidents = useCallback(async () => {
    try {
      setLoading(true);

      let query = supabase
        .from('incidents')
        .select(`
          *,
          incident_updates (*)
        `)
        .order('started_at', { ascending: false });

      if (!options?.includeResolved) {
        query = query.neq('status', 'resolved');
      }

      if (options?.limit) {
        query = query.limit(options.limit);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) throw fetchError;

      const transformedIncidents: Incident[] = (data || []).map(inc => ({
        id: inc.id,
        title: inc.title,
        description: inc.description || '',
        status: inc.status,
        severity: inc.severity,
        affected_components: inc.affected_components || [],
        started_at: inc.started_at,
        resolved_at: inc.resolved_at,
        updates: (inc.incident_updates || []).map((update: any) => ({
          id: update.id,
          status: update.status,
          message: update.message,
          created_at: update.created_at
        })).sort((a: IncidentUpdate, b: IncidentUpdate) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )
      }));

      setIncidents(transformedIncidents);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch incidents'));
    } finally {
      setLoading(false);
    }
  }, [options?.limit, options?.includeResolved]);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  return { incidents, loading, error, refetch: fetchIncidents };
}

// Hook for fetching uptime metrics
export function useUptimeMetrics(componentId?: string, days: number = 90) {
  const [metrics, setMetrics] = useState<UptimeMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchMetrics = useCallback(async () => {
    try {
      setLoading(true);

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      let query = supabase
        .from('uptime_metrics')
        .select('*')
        .gte('date', startDate.toISOString().split('T')[0])
        .order('date', { ascending: true });

      if (componentId) {
        query = query.eq('component_id', componentId);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) throw fetchError;

      setMetrics(data || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch uptime metrics'));
    } finally {
      setLoading(false);
    }
  }, [componentId, days]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  return { metrics, loading, error, refetch: fetchMetrics };
}

// Hook for fetching maintenance windows
export function useMaintenanceWindows() {
  const [windows, setWindows] = useState<MaintenanceWindow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchWindows = useCallback(async () => {
    try {
      setLoading(true);

      const { data, error: fetchError } = await supabase
        .from('maintenance_windows')
        .select('*')
        .in('status', ['scheduled', 'in_progress'])
        .order('scheduled_start', { ascending: true });

      if (fetchError) throw fetchError;

      const transformedWindows: MaintenanceWindow[] = (data || []).map(w => ({
        id: w.id,
        title: w.title,
        description: w.description || '',
        affected_components: w.affected_components || [],
        scheduled_start: w.scheduled_start,
        scheduled_end: w.scheduled_end,
        status: w.status
      }));

      setWindows(transformedWindows);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch maintenance windows'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWindows();
  }, [fetchWindows]);

  return { windows, loading, error, refetch: fetchWindows };
}

// Main hook that combines all status page data
export function useStatusPage() {
  const { components, loading: componentsLoading, error: componentsError, refetch: refetchComponents } = useSystemComponents();
  const { incidents: activeIncidents, loading: activeIncidentsLoading, error: activeIncidentsError, refetch: refetchActiveIncidents } = useIncidents({ includeResolved: false });
  const { incidents: allIncidents, loading: allIncidentsLoading, error: allIncidentsError, refetch: refetchAllIncidents } = useIncidents({ includeResolved: true, limit: 10 });
  const { metrics, loading: metricsLoading, error: metricsError, refetch: refetchMetrics } = useUptimeMetrics();
  const { windows, loading: windowsLoading, error: windowsError, refetch: refetchWindows } = useMaintenanceWindows();

  const [lastUpdated, setLastUpdated] = useState(new Date());

  const loading = componentsLoading || activeIncidentsLoading || allIncidentsLoading || metricsLoading || windowsLoading;
  const error = componentsError || activeIncidentsError || allIncidentsError || metricsError || windowsError;

  // Calculate overall status
  const calculateOverallStatus = useCallback((): StatusPageData['overallStatus'] => {
    if (components.length === 0) return 'operational';

    const statuses = components.map(c => c.status);
    
    if (statuses.includes('major_outage')) return 'major_outage';
    if (statuses.includes('partial_outage')) return 'partial_outage';
    if (statuses.includes('degraded')) return 'degraded';
    if (statuses.includes('maintenance')) return 'maintenance';
    
    return 'operational';
  }, [components]);

  // Calculate overall uptime
  const calculateOverallUptime = useCallback((): number => {
    if (components.length === 0) return 100;
    
    const totalUptime = components.reduce((sum, c) => sum + c.uptime_30d, 0);
    return Number((totalUptime / components.length).toFixed(2));
  }, [components]);

  // Refetch all data
  const refetch = useCallback(async () => {
    await Promise.all([
      refetchComponents(),
      refetchActiveIncidents(),
      refetchAllIncidents(),
      refetchMetrics(),
      refetchWindows()
    ]);
    setLastUpdated(new Date());
  }, [refetchComponents, refetchActiveIncidents, refetchAllIncidents, refetchMetrics, refetchWindows]);

  // Set up real-time subscriptions
  useEffect(() => {
    // Subscribe to component status changes
    const componentSubscription = supabase
      .channel('system_components_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'system_components' }, () => {
        refetchComponents();
      })
      .subscribe();

    // Subscribe to incident changes
    const incidentSubscription = supabase
      .channel('incidents_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'incidents' }, () => {
        refetchActiveIncidents();
        refetchAllIncidents();
      })
      .subscribe();

    return () => {
      componentSubscription.unsubscribe();
      incidentSubscription.unsubscribe();
    };
  }, [refetchComponents, refetchActiveIncidents, refetchAllIncidents]);

  const pastIncidents = allIncidents.filter(i => i.status === 'resolved');

  const data: StatusPageData = {
    components,
    activeIncidents,
    pastIncidents,
    uptimeMetrics: metrics,
    maintenanceWindows: windows,
    overallStatus: calculateOverallStatus(),
    overallUptime: calculateOverallUptime(),
    lastUpdated
  };

  return {
    data,
    loading,
    error,
    refetch
  };
}

// Utility functions for status page
export const statusUtils = {
  // Get status color classes
  getStatusColors: (status: string) => {
    const colors: Record<string, { bg: string; text: string; light: string }> = {
      operational: { bg: 'bg-green-500', text: 'text-green-600', light: 'bg-green-100' },
      degraded: { bg: 'bg-yellow-500', text: 'text-yellow-600', light: 'bg-yellow-100' },
      partial_outage: { bg: 'bg-orange-500', text: 'text-orange-600', light: 'bg-orange-100' },
      major_outage: { bg: 'bg-red-500', text: 'text-red-600', light: 'bg-red-100' },
      maintenance: { bg: 'bg-blue-500', text: 'text-blue-600', light: 'bg-blue-100' }
    };
    return colors[status] || colors.operational;
  },

  // Get status label
  getStatusLabel: (status: string) => {
    const labels: Record<string, string> = {
      operational: 'Operational',
      degraded: 'Degraded Performance',
      partial_outage: 'Partial Outage',
      major_outage: 'Major Outage',
      maintenance: 'Under Maintenance'
    };
    return labels[status] || status;
  },

  // Format latency for display
  formatLatency: (ms: number | null) => {
    if (ms === null) return '—';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  },

  // Get latency color class
  getLatencyColor: (ms: number | null) => {
    if (ms === null) return 'text-gray-400';
    if (ms < 100) return 'text-green-600';
    if (ms < 500) return 'text-yellow-600';
    if (ms < 2000) return 'text-orange-600';
    return 'text-red-600';
  },

  // Format uptime percentage
  formatUptime: (pct: number) => {
    return `${pct.toFixed(2)}%`;
  },

  // Calculate uptime from metrics
  calculateUptimeFromMetrics: (metrics: UptimeMetric[]) => {
    if (metrics.length === 0) return 100;
    const totalUptime = metrics.reduce((sum, m) => sum + m.uptime_pct, 0);
    return Number((totalUptime / metrics.length).toFixed(2));
  }
};

export default useStatusPage;
