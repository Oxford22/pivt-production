import React, { useState } from 'react';
import { 
  ChevronDown, 
  ChevronUp, 
  AlertCircle,
  CheckCircle,
  Clock,
  Search,
  Eye
} from 'lucide-react';
import { Incident, SystemComponent } from '@/hooks/useStatusPage';

interface IncidentListProps {
  incidents: Incident[];
  components?: SystemComponent[];
  title?: string;
  emptyMessage?: string;
  showSearch?: boolean;
  maxItems?: number;
}

const severityColors = {
  minor: { bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-200' },
  major: { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-200' },
  critical: { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-200' }
};

const statusColors = {
  investigating: { text: 'text-red-600', icon: AlertCircle },
  identified: { text: 'text-orange-600', icon: Eye },
  monitoring: { text: 'text-blue-600', icon: Clock },
  resolved: { text: 'text-green-600', icon: CheckCircle }
};

const IncidentCard: React.FC<{ 
  incident: Incident; 
  components?: SystemComponent[];
}> = ({ incident, components }) => {
  const [expanded, setExpanded] = useState(false);
  
  const severity = severityColors[incident.severity];
  const status = statusColors[incident.status];
  const StatusIcon = status.icon;

  const getComponentName = (id: string) => {
    const component = components?.find(c => c.id === id);
    return component?.name || id;
  };

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getDuration = () => {
    const start = new Date(incident.started_at);
    const end = incident.resolved_at ? new Date(incident.resolved_at) : new Date();
    const diffMs = end.getTime() - start.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 60) {
      return `${diffMins} minute${diffMins !== 1 ? 's' : ''}`;
    }
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) {
      return `${diffHours} hour${diffHours !== 1 ? 's' : ''}`;
    }
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays !== 1 ? 's' : ''}`;
  };

  return (
    <div className={`border rounded-lg overflow-hidden ${severity.border}`}>
      <div 
        className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${severity.bg} ${severity.text}`}>
                {incident.severity.toUpperCase()}
              </span>
              <div className={`flex items-center gap-1 ${status.text}`}>
                <StatusIcon className="w-4 h-4" />
                <span className="text-sm font-medium capitalize">
                  {incident.status}
                </span>
              </div>
              {incident.status !== 'resolved' && (
                <span className="text-xs text-gray-500">
                  Duration: {getDuration()}
                </span>
              )}
            </div>
            <h3 className="font-medium text-gray-900">{incident.title}</h3>
            <p className="text-sm text-gray-500 mt-1">
              {formatDateTime(incident.started_at)}
              {incident.resolved_at && ` — ${formatDateTime(incident.resolved_at)}`}
            </p>
          </div>
          <div className="ml-4">
            {expanded ? (
              <ChevronUp className="w-5 h-5 text-gray-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-400" />
            )}
          </div>
        </div>
      </div>
      
      {expanded && (
        <div className="px-4 pb-4 border-t border-gray-100 pt-4">
          {/* Description */}
          {incident.description && (
            <p className="text-sm text-gray-600 mb-4">{incident.description}</p>
          )}
          
          {/* Affected Components */}
          <div className="mb-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">
              Affected Components
            </p>
            <div className="flex gap-2 flex-wrap">
              {incident.affected_components.map(compId => (
                <span 
                  key={compId} 
                  className="px-2 py-1 bg-gray-100 rounded text-xs text-gray-700"
                >
                  {getComponentName(compId)}
                </span>
              ))}
            </div>
          </div>
          
          {/* Timeline */}
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-3">
              Updates
            </p>
            <div className="space-y-4">
              {incident.updates.map((update, index) => {
                const updateStatus = statusColors[update.status as keyof typeof statusColors] || statusColors.investigating;
                const UpdateIcon = updateStatus.icon;
                
                return (
                  <div key={update.id || index} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`p-1 rounded-full ${updateStatus.text} bg-white border-2 border-current`}>
                        <UpdateIcon className="w-3 h-3" />
                      </div>
                      {index < incident.updates.length - 1 && (
                        <div className="w-0.5 flex-1 bg-gray-200 mt-1" />
                      )}
                    </div>
                    <div className="flex-1 pb-4">
                      <p className={`text-sm font-medium ${updateStatus.text} capitalize`}>
                        {update.status}
                      </p>
                      <p className="text-sm text-gray-600 mt-1">{update.message}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {formatDateTime(update.created_at)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const IncidentList: React.FC<IncidentListProps> = ({ 
  incidents, 
  components,
  title = 'Incidents',
  emptyMessage = 'No incidents to display',
  showSearch = false,
  maxItems
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  // Filter incidents by search query
  const filteredIncidents = incidents.filter(incident => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      incident.title.toLowerCase().includes(query) ||
      incident.description?.toLowerCase().includes(query) ||
      incident.affected_components.some(c => c.toLowerCase().includes(query))
    );
  });

  // Limit displayed incidents
  const displayedIncidents = maxItems && !showAll 
    ? filteredIncidents.slice(0, maxItems)
    : filteredIncidents;

  const hasMore = maxItems && filteredIncidents.length > maxItems;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
        {showSearch && incidents.length > 0 && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search incidents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        )}
      </div>

      {displayedIncidents.length > 0 ? (
        <div className="space-y-4">
          {displayedIncidents.map(incident => (
            <IncidentCard 
              key={incident.id} 
              incident={incident} 
              components={components}
            />
          ))}
          
          {hasMore && !showAll && (
            <button
              onClick={() => setShowAll(true)}
              className="w-full py-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Show {filteredIncidents.length - maxItems} more incidents
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
          <p className="text-gray-600">{emptyMessage}</p>
        </div>
      )}
    </div>
  );
};

export default IncidentList;
