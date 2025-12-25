# PIVT Status Page

> Public system status page for monitoring PIVT platform health, uptime, and incidents.

## Overview

The PIVT Status Page provides real-time visibility into system health, following best practices from Stripe, GitHub, and Atlassian status pages.

## System Components Tracked

### Core Services

| Component | Description | Critical | Latency Target |
|-----------|-------------|----------|----------------|
| **API** | Core REST API endpoints | Yes | <100ms |
| **Database** | PostgreSQL database cluster | Yes | <50ms |
| **Authentication** | API keys and OAuth | Yes | <50ms |
| **Payment Processing** | Payment staging and execution | Yes | <500ms |

### AI Services

| Component | Description | Critical | Latency Target |
|-----------|-------------|----------|----------------|
| **AI Services** | Document classification and extraction | Yes | <3s |
| **Document Processing** | Upload, storage, and OCR | No | <5s |

### Integrations

| Component | Description | Critical | Latency Target |
|-----------|-------------|----------|----------------|
| **Webhooks** | Event delivery system | No | <200ms |

## Status Indicators

### Component Status

| Status | Color | Description |
|--------|-------|-------------|
| **Operational** | Green | Component is functioning normally |
| **Degraded** | Yellow | Component is experiencing degraded performance |
| **Partial Outage** | Orange | Component is partially unavailable |
| **Major Outage** | Red | Component is completely unavailable |
| **Maintenance** | Blue | Component is under scheduled maintenance |

### Uptime Thresholds

| Uptime | Status | Description |
|--------|--------|-------------|
| ≥99.9% | Operational | Excellent availability |
| 99-99.9% | Degraded | Minor availability issues |
| 95-99% | Partial Outage | Significant availability issues |
| <95% | Major Outage | Critical availability issues |

### Latency Thresholds

| Latency | Color | Description |
|---------|-------|-------------|
| <100ms | Green | Excellent response time |
| 100-500ms | Yellow | Acceptable response time |
| 500ms-2s | Orange | Slow response time |
| >2s | Red | Critical response time |

## Metrics Displayed

### Per-Component Metrics

- **Current Latency** - Real-time response time
- **P50 Latency** - Median response time (50th percentile)
- **P95 Latency** - 95th percentile response time
- **P99 Latency** - 99th percentile response time
- **30-Day Uptime** - Rolling 30-day availability percentage
- **Last Check** - Timestamp of most recent health check

### Overall Metrics

- **Overall Status** - Aggregate system status
- **30-Day Uptime** - Average uptime across all components
- **90-Day Uptime Graph** - Visual representation of daily uptime

## UI Components

### StatusBanner

Displays overall system status with uptime percentage.

```tsx
<StatusBanner 
  status="operational" 
  uptime={99.98}
  lastUpdated={new Date()}
/>
```

### ComponentList

Expandable list of system components with detailed metrics.

```tsx
<ComponentList components={components} />
```

### UptimeGraph

90-day uptime visualization with hover tooltips.

```tsx
<UptimeGraph 
  metrics={uptimeMetrics}
  days={90}
/>
```

### LatencyTable

Tabular view of all component latencies.

```tsx
<LatencyTable 
  components={components}
  showTrend={true}
/>
```

### IncidentList

Active and past incidents with timeline updates.

```tsx
<IncidentList 
  incidents={incidents}
  components={components}
  title="Active Incidents"
  showSearch={true}
  maxItems={5}
/>
```

### MaintenanceSchedule

Scheduled maintenance windows.

```tsx
<MaintenanceSchedule 
  windows={maintenanceWindows}
  components={components}
/>
```

### SubscribeForm

Email subscription for status updates.

```tsx
<SubscribeForm onSubscribe={handleSubscribe} />
```

## Data Hooks

### useStatusPage

Main hook that combines all status data.

```tsx
const { data, loading, error, refetch } = useStatusPage();

// data contains:
// - components: SystemComponent[]
// - activeIncidents: Incident[]
// - pastIncidents: Incident[]
// - uptimeMetrics: UptimeMetric[]
// - maintenanceWindows: MaintenanceWindow[]
// - overallStatus: string
// - overallUptime: number
// - lastUpdated: Date
```

### useSystemComponents

Fetch system components with real-time updates.

```tsx
const { components, loading, error, refetch } = useSystemComponents();
```

### useIncidents

Fetch incidents with filtering options.

```tsx
const { incidents, loading, error, refetch } = useIncidents({
  limit: 10,
  includeResolved: true
});
```

### useUptimeMetrics

Fetch uptime metrics for a specific time range.

```tsx
const { metrics, loading, error, refetch } = useUptimeMetrics(
  componentId, // optional
  days // default: 90
);
```

### useMaintenanceWindows

Fetch scheduled maintenance windows.

```tsx
const { windows, loading, error, refetch } = useMaintenanceWindows();
```

## Database Schema

### system_components

```sql
CREATE TABLE system_components (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  status TEXT NOT NULL,
  is_critical BOOLEAN DEFAULT false,
  display_order INTEGER DEFAULT 0,
  health_check_url TEXT,
  health_check_interval INTEGER DEFAULT 60,
  last_check_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### uptime_metrics

```sql
CREATE TABLE uptime_metrics (
  id UUID PRIMARY KEY,
  component_id UUID REFERENCES system_components(id),
  date DATE NOT NULL,
  uptime_pct DECIMAL NOT NULL,
  total_checks INTEGER DEFAULT 0,
  failed_checks INTEGER DEFAULT 0,
  avg_latency_ms INTEGER,
  p50_latency_ms INTEGER,
  p95_latency_ms INTEGER,
  p99_latency_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(component_id, date)
);
```

### incidents

```sql
CREATE TABLE incidents (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL,
  severity TEXT NOT NULL,
  affected_components TEXT[],
  started_at TIMESTAMPTZ NOT NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### incident_updates

```sql
CREATE TABLE incident_updates (
  id UUID PRIMARY KEY,
  incident_id UUID REFERENCES incidents(id),
  status TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### maintenance_windows

```sql
CREATE TABLE maintenance_windows (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  affected_components TEXT[],
  scheduled_start TIMESTAMPTZ NOT NULL,
  scheduled_end TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

## Real-Time Updates

The status page uses Supabase real-time subscriptions for live updates:

```tsx
// Subscribe to component status changes
const componentSubscription = supabase
  .channel('system_components_changes')
  .on('postgres_changes', { 
    event: '*', 
    schema: 'public', 
    table: 'system_components' 
  }, () => {
    refetchComponents();
  })
  .subscribe();

// Subscribe to incident changes
const incidentSubscription = supabase
  .channel('incidents_changes')
  .on('postgres_changes', { 
    event: '*', 
    schema: 'public', 
    table: 'incidents' 
  }, () => {
    refetchIncidents();
  })
  .subscribe();
```

## API Endpoints

### GET /v1/status

Returns current system status.

```json
{
  "status": "operational",
  "components": [
    {
      "id": "api",
      "name": "API",
      "status": "operational",
      "latency_ms": 45
    }
  ],
  "uptime_30d": 99.98,
  "updated_at": "2024-12-24T12:00:00Z"
}
```

### GET /v1/status/components

Returns all system components with metrics.

### GET /v1/status/incidents

Returns active and recent incidents.

### GET /v1/status/uptime

Returns uptime metrics for the specified time range.

### POST /v1/status/subscribe

Subscribe to status updates.

```json
{
  "email": "user@example.com"
}
```

## Styling

The status page uses Tailwind CSS with a design inspired by:

- **Stripe Status** - Clean, professional layout
- **GitHub Status** - Component-based organization
- **Atlassian Statuspage** - Incident timeline format

### Color Palette

| Color | Hex | Usage |
|-------|-----|-------|
| Green | #22C55E | Operational status |
| Yellow | #EAB308 | Degraded status |
| Orange | #F97316 | Partial outage |
| Red | #EF4444 | Major outage |
| Blue | #3B82F6 | Maintenance |
| Gray | #6B7280 | No data |

## Usage

### Adding to Router

```tsx
import StatusPage from '@/pages/StatusPage';

// In your router configuration
<Route path="/status" element={<StatusPage />} />
```

### Standalone Deployment

The status page can be deployed as a standalone application at `status.pivt.io`.

## Best Practices

1. **Update frequency** - Check component health every 60 seconds
2. **Incident communication** - Post updates every 15-30 minutes during incidents
3. **Maintenance windows** - Schedule at least 48 hours in advance
4. **Historical data** - Retain 90 days of uptime metrics
5. **Accessibility** - Ensure color contrast meets WCAG guidelines

## Future Enhancements

- [ ] SMS notifications for critical incidents
- [ ] Slack/Discord integration
- [ ] Custom status page branding
- [ ] API response time graphs
- [ ] Geographic status breakdown
- [ ] Third-party integration status
