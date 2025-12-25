import React, { useState } from 'react';
import { 
  CheckCircle, 
  AlertCircle, 
  XCircle, 
  Clock, 
  ChevronDown, 
  ChevronUp,
  Server,
  Database,
  Cpu,
  FileText,
  CreditCard,
  Shield,
  Zap,
  Globe
} from 'lucide-react';
import { SystemComponent, statusUtils } from '@/hooks/useStatusPage';

interface ComponentListProps {
  components: SystemComponent[];
}

// Icon mapping for component types
const getComponentIcon = (id: string): React.ReactNode => {
  const icons: Record<string, React.ReactNode> = {
    api: <Server className="w-5 h-5" />,
    database: <Database className="w-5 h-5" />,
    ai_services: <Cpu className="w-5 h-5" />,
    document_processing: <FileText className="w-5 h-5" />,
    payments: <CreditCard className="w-5 h-5" />,
    webhooks: <Zap className="w-5 h-5" />,
    authentication: <Shield className="w-5 h-5" />,
    cdn: <Globe className="w-5 h-5" />
  };
  return icons[id] || <Server className="w-5 h-5" />;
};

const StatusIcon: React.FC<{ status: string }> = ({ status }) => {
  const colors = statusUtils.getStatusColors(status);
  const iconClass = `w-5 h-5 ${colors.text}`;
  
  switch (status) {
    case 'operational':
      return <CheckCircle className={iconClass} />;
    case 'degraded':
    case 'partial_outage':
      return <AlertCircle className={iconClass} />;
    case 'major_outage':
      return <XCircle className={iconClass} />;
    case 'maintenance':
      return <Clock className={iconClass} />;
    default:
      return <CheckCircle className={iconClass} />;
  }
};

const LatencyDisplay: React.FC<{ latency: number | null }> = ({ latency }) => {
  const colorClass = statusUtils.getLatencyColor(latency);
  const formatted = statusUtils.formatLatency(latency);
  
  return (
    <span className={`font-mono ${colorClass}`}>
      {formatted}
    </span>
  );
};

const ComponentCard: React.FC<{ component: SystemComponent }> = ({ component }) => {
  const [expanded, setExpanded] = useState(false);
  const colors = statusUtils.getStatusColors(component.status);
  
  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow bg-white">
      <div 
        className="flex items-center justify-between cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${colors.light}`}>
            {getComponentIcon(component.id)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-gray-900">{component.name}</h3>
              {component.is_critical && (
                <span className="px-1.5 py-0.5 text-xs font-medium bg-purple-100 text-purple-700 rounded">
                  Critical
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500">{component.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <StatusIcon status={component.status} />
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-gray-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-400" />
          )}
        </div>
      </div>
      
      {expanded && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">Current</p>
              <LatencyDisplay latency={component.latency_ms} />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">P50</p>
              <LatencyDisplay latency={component.latency_p50_ms} />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">P95</p>
              <LatencyDisplay latency={component.latency_p95_ms} />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">P99</p>
              <LatencyDisplay latency={component.latency_p99_ms} />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">30-Day Uptime</p>
              <p className="font-mono text-lg font-semibold text-gray-900">
                {component.uptime_30d.toFixed(2)}%
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase tracking-wide">Last Check</p>
              <p className="text-sm text-gray-600">
                {new Date(component.last_check_at).toLocaleTimeString()}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const ComponentList: React.FC<ComponentListProps> = ({ components }) => {
  // Group components by category
  const groupedComponents = components.reduce((acc, component) => {
    const category = component.category || 'Other';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(component);
    return acc;
  }, {} as Record<string, SystemComponent[]>);

  const categoryOrder = ['Core', 'AI', 'Integrations', 'Other'];
  const sortedCategories = Object.keys(groupedComponents).sort((a, b) => {
    const aIndex = categoryOrder.indexOf(a);
    const bIndex = categoryOrder.indexOf(b);
    if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    return aIndex - bIndex;
  });

  return (
    <div className="space-y-6">
      {sortedCategories.map(category => (
        <div key={category}>
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
            {category}
          </h3>
          <div className="space-y-3">
            {groupedComponents[category]
              .sort((a, b) => a.display_order - b.display_order)
              .map(component => (
                <ComponentCard key={component.id} component={component} />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default ComponentList;
