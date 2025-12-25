import React, { useRef, useState } from 'react';
import { 
  FileText, 
  Send, 
  Shield, 
  PenTool, 
  Flag,
  ChevronLeft,
  ChevronRight,
  Filter
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { MockMilestone } from '@/data/closingOSMockData';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { format, parseISO, isAfter, isBefore, isToday } from 'date-fns';

interface UnifiedTimelineProps {
  milestones: MockMilestone[];
  onMilestoneClick?: (milestoneId: string) => void;
}

const typeConfig: Record<string, { icon: React.ElementType; color: string; bgColor: string }> = {
  document: { icon: FileText, color: '#f59e0b', bgColor: 'rgba(245, 158, 11, 0.1)' },
  payment: { icon: Send, color: '#22c55e', bgColor: 'rgba(34, 197, 94, 0.1)' },
  compliance: { icon: Shield, color: '#8b5cf6', bgColor: 'rgba(139, 92, 246, 0.1)' },
  signature: { icon: PenTool, color: '#3b82f6', bgColor: 'rgba(59, 130, 246, 0.1)' },
  closing: { icon: Flag, color: '#ef4444', bgColor: 'rgba(239, 68, 68, 0.1)' },
};

const statusColors: Record<string, { bg: string; border: string; dot: string }> = {
  completed: { bg: 'bg-emerald-500/20', border: 'border-emerald-500/30', dot: 'bg-emerald-500' },
  in_progress: { bg: 'bg-blue-500/20', border: 'border-blue-500/30', dot: 'bg-blue-500' },
  pending: { bg: 'bg-slate-500/20', border: 'border-slate-500/30', dot: 'bg-slate-500' },
  blocked: { bg: 'bg-red-500/20', border: 'border-red-500/30', dot: 'bg-red-500' },
};

export const UnifiedTimeline: React.FC<UnifiedTimelineProps> = ({
  milestones,
  onMilestoneClick,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [typeFilter, setTypeFilter] = useState<Set<string>>(new Set(['document', 'payment', 'compliance', 'signature', 'closing']));

  const filteredMilestones = milestones
    .filter(m => typeFilter.has(m.type))
    .sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());

  const scrollLeft = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: -300, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: 300, behavior: 'smooth' });
    }
  };

  const toggleTypeFilter = (type: string) => {
    const newFilter = new Set(typeFilter);
    if (newFilter.has(type)) {
      newFilter.delete(type);
    } else {
      newFilter.add(type);
    }
    setTypeFilter(newFilter);
  };

  // Find today's position for the marker
  const today = new Date();

  return (
    <div className="h-full flex flex-col bg-slate-900/50 rounded-lg border border-slate-800">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-white">Deal Timeline</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {filteredMilestones.length} milestones
          </p>
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                className="h-8 border-slate-700 text-slate-400 hover:text-white"
              >
                <Filter className="h-3 w-3 mr-1" />
                Filter
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-slate-900 border-slate-700">
              {Object.entries(typeConfig).map(([type, config]) => {
                const Icon = config.icon;
                return (
                  <DropdownMenuCheckboxItem
                    key={type}
                    checked={typeFilter.has(type)}
                    onCheckedChange={() => toggleTypeFilter(type)}
                    className="text-slate-300"
                  >
                    <Icon className="h-3 w-3 mr-2" style={{ color: config.color }} />
                    <span className="capitalize">{type}</span>
                  </DropdownMenuCheckboxItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            size="sm"
            variant="ghost"
            className="h-8 w-8 p-0 text-slate-400 hover:text-white"
            onClick={scrollLeft}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-8 w-8 p-0 text-slate-400 hover:text-white"
            onClick={scrollRight}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Timeline */}
      <div className="flex-1 overflow-hidden relative">
        {/* Today marker */}
        <div className="absolute top-0 bottom-0 left-1/2 w-px bg-cyan-500/30 z-10">
          <div className="absolute -top-0 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-cyan-500/20 border border-cyan-500/30 rounded text-[10px] text-cyan-400 whitespace-nowrap">
            Today
          </div>
        </div>

        <div
          ref={scrollRef}
          className="h-full overflow-x-auto overflow-y-hidden px-8 py-6"
        >
          <div className="relative min-w-max h-full flex items-center">
            {/* Timeline line */}
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-700" />

            {/* Milestones */}
            <div className="flex items-center gap-1">
              {filteredMilestones.map((milestone, index) => {
                const type = typeConfig[milestone.type];
                const status = statusColors[milestone.status];
                const Icon = type.icon;
                const milestoneDate = parseISO(milestone.date);
                const isPast = isBefore(milestoneDate, today) && !isToday(milestoneDate);
                const isTodayMilestone = isToday(milestoneDate);

                return (
                  <div
                    key={milestone.id}
                    className={cn(
                      "relative flex flex-col items-center cursor-pointer group",
                      "w-36"
                    )}
                    onClick={() => onMilestoneClick?.(milestone.id)}
                  >
                    {/* Connector line */}
                    <div className={cn(
                      "absolute top-1/2 h-8 w-0.5",
                      index % 2 === 0 ? "-translate-y-full" : "translate-y-0",
                      milestone.status === 'completed' ? "bg-emerald-500/50" : "bg-slate-600"
                    )} />

                    {/* Node */}
                    <div
                      className={cn(
                        "relative z-10 w-10 h-10 rounded-full flex items-center justify-center",
                        "border-2 transition-all group-hover:scale-110",
                        status.bg,
                        status.border,
                        isTodayMilestone && "ring-2 ring-cyan-500/50"
                      )}
                      style={{ backgroundColor: type.bgColor }}
                    >
                      <Icon className="h-4 w-4" style={{ color: type.color }} />
                      
                      {/* Status dot */}
                      <div className={cn(
                        "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-slate-900",
                        status.dot,
                        milestone.status === 'in_progress' && "animate-pulse"
                      )} />
                    </div>

                    {/* Label */}
                    <div className={cn(
                      "absolute w-32 text-center",
                      index % 2 === 0 ? "bottom-full mb-10" : "top-full mt-10"
                    )}>
                      <p className="text-xs font-medium text-white truncate group-hover:text-cyan-400 transition-colors">
                        {milestone.label}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5 font-mono">
                        {format(milestoneDate, 'MMM d, yyyy')}
                      </p>
                      {milestone.party && (
                        <p className="text-[10px] text-slate-600 mt-0.5 truncate">
                          {milestone.party}
                        </p>
                      )}
                      <Badge
                        variant="outline"
                        className={cn(
                          "mt-1 text-[9px] capitalize",
                          status.bg,
                          status.border,
                          milestone.status === 'completed' && "text-emerald-400",
                          milestone.status === 'in_progress' && "text-blue-400",
                          milestone.status === 'pending' && "text-slate-400",
                          milestone.status === 'blocked' && "text-red-400"
                        )}
                      >
                        {milestone.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
