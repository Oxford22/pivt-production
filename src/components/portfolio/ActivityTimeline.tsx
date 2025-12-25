/**
 * ActivityTimeline Component
 * Shows recent changes to the ontology
 */

import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import {
  FileText,
  Users,
  DollarSign,
  CheckCircle,
  AlertTriangle,
  Upload,
  RefreshCw,
  Shield,
  ArrowRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ActivityItem } from '@/hooks/usePortfolioData';

// =============================================================================
// TYPES
// =============================================================================

export interface ActivityTimelineProps {
  activities: ActivityItem[];
  onActivityClick?: (activity: ActivityItem) => void;
  onViewAll?: () => void;
  className?: string;
  showCard?: boolean;
  maxItems?: number;
}

// =============================================================================
// CONSTANTS
// =============================================================================

const ACTIVITY_ICONS: Record<string, React.ReactNode> = {
  document: <FileText className="h-4 w-4" />,
  party: <Users className="h-4 w-4" />,
  recipient: <Users className="h-4 w-4" />,
  amount: <DollarSign className="h-4 w-4" />,
  payment: <DollarSign className="h-4 w-4" />,
  action: <CheckCircle className="h-4 w-4" />,
  discrepancy: <AlertTriangle className="h-4 w-4" />,
  deal: <FileText className="h-4 w-4" />,
};

const ACTIVITY_COLORS: Record<string, string> = {
  created: 'bg-emerald-500',
  updated: 'bg-blue-500',
  resolved: 'bg-emerald-500',
  extracted: 'bg-violet-500',
  verified: 'bg-cyan-500',
};

const TYPE_COLORS: Record<string, string> = {
  document: 'bg-gray-500',
  party: 'bg-violet-500',
  recipient: 'bg-emerald-500',
  amount: 'bg-blue-500',
  payment: 'bg-cyan-500',
  action: 'bg-amber-500',
  discrepancy: 'bg-red-500',
  deal: 'bg-black',
};

// =============================================================================
// COMPONENT
// =============================================================================

export function ActivityTimeline({
  activities,
  onActivityClick,
  onViewAll,
  className,
  showCard = true,
  maxItems = 5,
}: ActivityTimelineProps) {
  const displayedActivities = activities.slice(0, maxItems);

  const formatTime = (timestamp: string): string => {
    try {
      return formatDistanceToNow(new Date(timestamp), { addSuffix: true });
    } catch {
      return 'recently';
    }
  };

  const getActivityDescription = (activity: ActivityItem): string => {
    const typeLabel = activity.objectType.charAt(0).toUpperCase() + activity.objectType.slice(1);
    
    switch (activity.type) {
      case 'created':
        return `New ${typeLabel.toLowerCase()} added`;
      case 'updated':
        return `${typeLabel} updated`;
      case 'resolved':
        return `${typeLabel} resolved`;
      case 'extracted':
        return `Data extracted from ${typeLabel.toLowerCase()}`;
      case 'verified':
        return `${typeLabel} verified`;
      default:
        return activity.description;
    }
  };

  const content = (
    <div className="space-y-1">
      {displayedActivities.length === 0 ? (
        <div className="text-center py-6 text-gray-500">
          <RefreshCw className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm font-medium">No recent activity</p>
        </div>
      ) : (
        <>
          {displayedActivities.map((activity, index) => (
            <div
              key={activity.id}
              className={cn(
                "flex items-start gap-3 p-3 rounded-lg transition-colors",
                onActivityClick && "cursor-pointer hover:bg-gray-100"
              )}
              onClick={() => onActivityClick?.(activity)}
            >
              {/* Timeline dot and line */}
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center text-white",
                    TYPE_COLORS[activity.objectType] || 'bg-gray-500'
                  )}
                >
                  {ACTIVITY_ICONS[activity.objectType] || <FileText className="h-4 w-4" />}
                </div>
                {index < displayedActivities.length - 1 && (
                  <div className="w-0.5 h-full min-h-[20px] bg-gray-200 mt-1" />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-black">
                      {getActivityDescription(activity)}
                    </p>
                    <p className="text-sm text-gray-600 truncate">
                      {activity.objectName}
                    </p>
                  </div>
                  <span className="text-xs text-gray-400 whitespace-nowrap">
                    {formatTime(activity.timestamp)}
                  </span>
                </div>
                
                {activity.details && (
                  <p className="text-xs text-gray-500 mt-1">{activity.details}</p>
                )}
                
                {activity.userName && (
                  <p className="text-xs text-gray-400 mt-1">
                    by {activity.userName}
                  </p>
                )}
              </div>
            </div>
          ))}

          {/* View All Button */}
          {onViewAll && activities.length > maxItems && (
            <Button
              variant="ghost"
              className="w-full mt-2 font-bold text-gray-600 hover:text-black"
              onClick={onViewAll}
            >
              View All Activity
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}
        </>
      )}
    </div>
  );

  if (!showCard) {
    return <div className={className}>{content}</div>;
  }

  return (
    <Card className={cn("border-2 border-black", className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-black">Recent Activity</CardTitle>
          {onViewAll && (
            <Button
              variant="ghost"
              size="sm"
              className="font-bold text-gray-500 hover:text-black"
              onClick={onViewAll}
            >
              View All
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {content}
      </CardContent>
    </Card>
  );
}

export default ActivityTimeline;
