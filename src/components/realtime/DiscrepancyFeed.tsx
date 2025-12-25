/**
 * DiscrepancyFeed Component
 * 
 * The "money shot" - shows discrepancies appearing dramatically in real-time.
 * Critical issues have red pulse glow, cards slide in with spring animation.
 */

import React, { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useDiscrepanciesRealtime, Discrepancy } from '@/hooks/usePipelineRealtime';
import { 
  AlertTriangle, 
  AlertCircle, 
  DollarSign, 
  User, 
  Building2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Zap,
  CheckCircle
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface DiscrepancyFeedProps {
  dealId: string;
  className?: string;
  onViewDiscrepancy?: (discrepancy: Discrepancy) => void;
}

const SEVERITY_CONFIG = {
  critical: {
    color: 'text-red-500',
    bg: 'bg-red-500/10 border-red-500/30',
    badge: 'bg-red-500 text-white',
    icon: AlertCircle,
    label: 'CRITICAL',
    glow: 'shadow-[0_0_15px_rgba(239,68,68,0.3)]',
  },
  high: {
    color: 'text-orange-500',
    bg: 'bg-orange-500/10 border-orange-500/30',
    badge: 'bg-orange-500 text-white',
    icon: AlertTriangle,
    label: 'HIGH',
    glow: '',
  },
  medium: {
    color: 'text-yellow-500',
    bg: 'bg-yellow-500/10 border-yellow-500/30',
    badge: 'bg-yellow-500 text-black',
    icon: AlertTriangle,
    label: 'MEDIUM',
    glow: '',
  },
  low: {
    color: 'text-blue-500',
    bg: 'bg-blue-500/10 border-blue-500/30',
    badge: 'bg-blue-500 text-white',
    icon: AlertTriangle,
    label: 'LOW',
    glow: '',
  },
};

const TYPE_ICONS: Record<string, React.ElementType> = {
  name_mismatch: User,
  amount_variance: DollarSign,
  missing_recipient: User,
  bank_mismatch: Building2,
};

function formatCurrency(amount: number): string {
  if (amount >= 1000000) {
    return `$${(amount / 1000000).toFixed(1)}M`;
  }
  if (amount >= 1000) {
    return `$${(amount / 1000).toLocaleString()}`;
  }
  return `$${amount.toFixed(0)}`;
}

interface DiscrepancyCardProps {
  discrepancy: Discrepancy;
  isNew?: boolean;
  onView?: () => void;
  onMarkViewed?: () => void;
}

function DiscrepancyCard({ discrepancy, isNew, onView, onMarkViewed }: DiscrepancyCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isVisible, setIsVisible] = useState(!isNew);
  const config = SEVERITY_CONFIG[discrepancy.severity];
  const Icon = TYPE_ICONS[discrepancy.type] || config.icon;

  useEffect(() => {
    if (isNew) {
      // Slide in animation
      const timer = setTimeout(() => {
        setIsVisible(true);
        onMarkViewed?.();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isNew, onMarkViewed]);

  return (
    <div 
      className={cn(
        "border rounded-lg overflow-hidden transition-all duration-500 ease-out",
        config.bg,
        isNew && config.glow,
        isNew && discrepancy.severity === 'critical' && "animate-pulse",
        isVisible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"
      )}
    >
      {/* Header */}
      <div 
        className="p-3 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className={cn(
            "flex items-center justify-center w-8 h-8 rounded-full",
            config.bg
          )}>
            <Icon className={cn("h-4 w-4", config.color)} />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Badge className={cn("text-xs font-bold", config.badge)}>
                {config.label}
              </Badge>
              {discrepancy.financial_impact > 0 && (
                <span className={cn("text-sm font-semibold", config.color)}>
                  {formatCurrency(discrepancy.financial_impact)}
                </span>
              )}
            </div>
            <p className="text-sm font-medium">{discrepancy.description}</p>
            {discrepancy.impact && (
              <p className="text-xs text-muted-foreground mt-1">{discrepancy.impact}</p>
            )}
          </div>

          {/* Expand button */}
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
            {isExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Expanded details */}
      {isExpanded && (
        <div className="px-3 pb-3 pt-0 border-t border-border/50">
          <div className="grid grid-cols-2 gap-4 mt-3 text-sm">
            {/* Source 1 */}
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">
                {discrepancy.source1_document_type?.replace(/_/g, ' ')}
              </p>
              <p className="font-mono bg-muted/50 px-2 py-1 rounded text-sm">
                {discrepancy.source1_value}
              </p>
            </div>

            {/* Source 2 */}
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">
                {discrepancy.source2_document_type?.replace(/_/g, ' ')}
              </p>
              <p className="font-mono bg-muted/50 px-2 py-1 rounded text-sm">
                {discrepancy.source2_value || '—'}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 mt-3">
            <Button variant="outline" size="sm" onClick={onView}>
              <ExternalLink className="h-3 w-3 mr-1" />
              View Details
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function DiscrepancyFeed({ dealId, className, onViewDiscrepancy }: DiscrepancyFeedProps) {
  const { discrepancies, isLoading, markAsViewed } = useDiscrepanciesRealtime(dealId);
  const { toast } = useToast();
  const prevCountRef = useRef(0);
  const [showNewAlert, setShowNewAlert] = useState(false);

  // Show toast and alert when new discrepancies arrive
  useEffect(() => {
    const newCount = discrepancies.filter(d => d.isNew).length;
    
    if (newCount > prevCountRef.current) {
      const newDiscrepancies = discrepancies.filter(d => d.isNew);
      const criticalCount = newDiscrepancies.filter(d => d.severity === 'critical').length;
      
      if (criticalCount > 0) {
        toast({
          title: `⚠️ ${criticalCount} Critical Issue${criticalCount > 1 ? 's' : ''} Detected`,
          description: newDiscrepancies[0].description,
          variant: 'destructive',
        });
      } else if (newCount > 0) {
        toast({
          title: `${newCount} New Issue${newCount > 1 ? 's' : ''} Detected`,
          description: newDiscrepancies[0].description,
        });
      }
      
      setShowNewAlert(true);
      setTimeout(() => setShowNewAlert(false), 3000);
    }
    
    prevCountRef.current = newCount;
  }, [discrepancies, toast]);

  // Sort by severity
  const sortedDiscrepancies = [...discrepancies].sort((a, b) => {
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    return severityOrder[a.severity] - severityOrder[b.severity];
  });

  const openCount = discrepancies.filter(d => d.status === 'open').length;
  const criticalCount = discrepancies.filter(d => d.severity === 'critical' && d.status === 'open').length;
  const highCount = discrepancies.filter(d => d.severity === 'high' && d.status === 'open').length;

  if (isLoading) {
    return (
      <div className={cn("space-y-4", className)}>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Validation Results</h3>
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
        <div className="text-center py-8 text-muted-foreground">
          <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin opacity-50" />
          <p className="text-sm">Analyzing documents...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="font-semibold flex items-center gap-2">
          Validation Results
          {openCount > 0 && (
            <Badge variant="secondary" className="font-normal">
              {openCount} open
            </Badge>
          )}
        </h3>
        
        {/* New issues alert */}
        {showNewAlert && (
          <div className="flex items-center gap-1 text-primary animate-pulse">
            <Zap className="h-4 w-4" />
            <span className="text-sm font-medium">New issues detected</span>
          </div>
        )}
      </div>

      {/* Summary badges */}
      {openCount > 0 && (
        <div className="flex items-center gap-2">
          {criticalCount > 0 && (
            <Badge className={SEVERITY_CONFIG.critical.badge}>
              {criticalCount} Critical
            </Badge>
          )}
          {highCount > 0 && (
            <Badge className={SEVERITY_CONFIG.high.badge}>
              {highCount} High
            </Badge>
          )}
        </div>
      )}

      {/* Discrepancy list */}
      {sortedDiscrepancies.length > 0 ? (
        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {sortedDiscrepancies.map((discrepancy) => (
            <DiscrepancyCard
              key={discrepancy.id}
              discrepancy={discrepancy}
              isNew={discrepancy.isNew}
              onView={() => onViewDiscrepancy?.(discrepancy)}
              onMarkViewed={() => markAsViewed(discrepancy.id)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-500 opacity-50" />
          <p className="text-sm font-medium text-green-500">No issues detected</p>
          <p className="text-xs">All documents are consistent</p>
        </div>
      )}
    </div>
  );
}

export default DiscrepancyFeed;
