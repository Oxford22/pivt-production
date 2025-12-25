/**
 * Company X-Ray Components
 * 
 * Visual portfolio company analysis components.
 * See inside portfolio companies with nested blocks.
 */

// Entity visualization
export { 
  EntityBlock, 
  EntityBlockGrid, 
  EntityBlockTree,
  type EntityBlockProps,
  type EntityMetrics,
} from './EntityBlock';

// Health indicators
export { 
  HealthIndicator, 
  HealthScoreBreakdown,
  type HealthIndicatorProps,
} from './HealthIndicator';

// Metric displays
export { 
  MetricDisplay, 
  MetricRow, 
  MetricGrid, 
  KPIStrip,
  type MetricDisplayProps,
  type MetricFormat,
} from './MetricDisplay';
