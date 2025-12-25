import React from 'react';
import { 
  Calendar, 
  Clock, 
  Wrench,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { MaintenanceWindow, SystemComponent } from '@/hooks/useStatusPage';

interface MaintenanceScheduleProps {
  windows: MaintenanceWindow[];
  components?: SystemComponent[];
}

const statusConfig = {
  scheduled: { 
    bg: 'bg-blue-50', 
    border: 'border-blue-200', 
    text: 'text-blue-700',
    icon: Calendar,
    label: 'Scheduled'
  },
  in_progress: { 
    bg: 'bg-yellow-50', 
    border: 'border-yellow-200', 
    text: 'text-yellow-700',
    icon: Wrench,
    label: 'In Progress'
  },
  completed: { 
    bg: 'bg-green-50', 
    border: 'border-green-200', 
    text: 'text-green-700',
    icon: CheckCircle,
    label: 'Completed'
  },
  cancelled: { 
    bg: 'bg-gray-50', 
    border: 'border-gray-200', 
    text: 'text-gray-700',
    icon: AlertTriangle,
    label: 'Cancelled'
  }
};

const MaintenanceCard: React.FC<{ 
  window: MaintenanceWindow;
  components?: SystemComponent[];
}> = ({ window, components }) => {
  const config = statusConfig[window.status];
  const StatusIcon = config.icon;

  const getComponentName = (id: string) => {
    const component = components?.find(c => c.id === id);
    return component?.name || id;
  };

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZoneName: 'short'
    });
  };

  const getDuration = () => {
    const start = new Date(window.scheduled_start);
    const end = new Date(window.scheduled_end);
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

  const getTimeUntil = () => {
    const now = new Date();
    const start = new Date(window.scheduled_start);
    const diffMs = start.getTime() - now.getTime();
    
    if (diffMs < 0) {
      if (window.status === 'in_progress') {
        return 'Now';
      }
      return 'Past';
    }
    
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) {
      return `in ${diffMins} minute${diffMins !== 1 ? 's' : ''}`;
    }
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) {
      return `in ${diffHours} hour${diffHours !== 1 ? 's' : ''}`;
    }
    
    const diffDays = Math.floor(diffHours / 24);
    return `in ${diffDays} day${diffDays !== 1 ? 's' : ''}`;
  };

  return (
    <div className={`border rounded-lg p-4 ${config.bg} ${config.border}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <StatusIcon className={`w-4 h-4 ${config.text}`} />
            <span className={`text-sm font-medium ${config.text}`}>
              {config.label}
            </span>
            {window.status === 'scheduled' && (
              <span className="text-xs text-gray-500">
                {getTimeUntil()}
              </span>
            )}
          </div>
          <h3 className="font-medium text-gray-900">{window.title}</h3>
          {window.description && (
            <p className="text-sm text-gray-600 mt-1">{window.description}</p>
          )}
        </div>
      </div>
      
      <div className="mt-4 space-y-2">
        {/* Time */}
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Clock className="w-4 h-4 text-gray-400" />
          <span>
            {formatDateTime(window.scheduled_start)} — {formatDateTime(window.scheduled_end)}
          </span>
        </div>
        
        {/* Duration */}
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Calendar className="w-4 h-4 text-gray-400" />
          <span>Duration: {getDuration()}</span>
        </div>
        
        {/* Affected Components */}
        {window.affected_components.length > 0 && (
          <div className="pt-2">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">
              Affected Components
            </p>
            <div className="flex gap-2 flex-wrap">
              {window.affected_components.map(compId => (
                <span 
                  key={compId} 
                  className="px-2 py-1 bg-white/50 rounded text-xs text-gray-700 border border-gray-200"
                >
                  {getComponentName(compId)}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const MaintenanceSchedule: React.FC<MaintenanceScheduleProps> = ({ 
  windows,
  components 
}) => {
  // Separate in-progress and scheduled
  const inProgress = windows.filter(w => w.status === 'in_progress');
  const scheduled = windows.filter(w => w.status === 'scheduled');

  if (windows.length === 0) {
    return null;
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <Wrench className="w-5 h-5 text-gray-400" />
        Scheduled Maintenance
      </h2>
      
      <div className="space-y-4">
        {/* In Progress */}
        {inProgress.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-yellow-700 mb-2 flex items-center gap-1">
              <AlertTriangle className="w-4 h-4" />
              In Progress
            </h3>
            <div className="space-y-3">
              {inProgress.map(window => (
                <MaintenanceCard 
                  key={window.id} 
                  window={window}
                  components={components}
                />
              ))}
            </div>
          </div>
        )}
        
        {/* Scheduled */}
        {scheduled.length > 0 && (
          <div>
            {inProgress.length > 0 && (
              <h3 className="text-sm font-medium text-gray-500 mb-2 mt-4">
                Upcoming
              </h3>
            )}
            <div className="space-y-3">
              {scheduled.map(window => (
                <MaintenanceCard 
                  key={window.id} 
                  window={window}
                  components={components}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MaintenanceSchedule;
