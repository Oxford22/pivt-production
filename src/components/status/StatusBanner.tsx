import React from 'react';
import { CheckCircle, AlertCircle, XCircle, Clock, Activity } from 'lucide-react';
import { statusUtils } from '@/hooks/useStatusPage';

interface StatusBannerProps {
  status: 'operational' | 'degraded' | 'partial_outage' | 'major_outage' | 'maintenance';
  uptime: number;
  lastUpdated: Date;
}

const StatusIcon: React.FC<{ status: string; className?: string }> = ({ status, className = 'w-6 h-6' }) => {
  const colors = statusUtils.getStatusColors(status);
  const iconClass = `${className} ${colors.text}`;
  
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
      return <Activity className={iconClass} />;
  }
};

export const StatusBanner: React.FC<StatusBannerProps> = ({ status, uptime, lastUpdated }) => {
  const colors = statusUtils.getStatusColors(status);
  const label = statusUtils.getStatusLabel(status);
  
  const getHeadline = () => {
    switch (status) {
      case 'operational':
        return 'All Systems Operational';
      case 'degraded':
        return 'Some Systems Experiencing Degraded Performance';
      case 'partial_outage':
        return 'Partial System Outage';
      case 'major_outage':
        return 'Major System Outage';
      case 'maintenance':
        return 'Scheduled Maintenance in Progress';
      default:
        return 'System Status';
    }
  };

  return (
    <div className={`rounded-xl p-6 ${colors.light}`}>
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-full ${colors.bg} bg-opacity-20`}>
            <StatusIcon status={status} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {getHeadline()}
            </h2>
            <p className="text-gray-600">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-500">30-Day Uptime</p>
          <p className="text-3xl font-bold text-gray-900">{uptime.toFixed(2)}%</p>
        </div>
      </div>
    </div>
  );
};

export default StatusBanner;
