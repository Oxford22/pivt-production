import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Search, 
  Filter, 
  Eye, 
  EyeOff,
  Target,
  Layers,
  AlertCircle,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { NodeType, VerificationStatus } from './types';

interface LineageToolbarProps {
  onSearch: (query: string) => void;
  onFilterChange: (filters: FilterState) => void;
  onImpactModeToggle: () => void;
  isImpactMode: boolean;
  stats: {
    totalNodes: number;
    verified: number;
    pending: number;
    discrepancies: number;
  };
}

export interface FilterState {
  nodeTypes: NodeType[];
  statuses: VerificationStatus[];
  showLabels: boolean;
}

const NODE_TYPES: { value: NodeType; label: string }[] = [
  { value: 'source', label: 'Sources' },
  { value: 'tier', label: 'Tiers' },
  { value: 'calculation', label: 'Calculations' },
  { value: 'payment', label: 'Payments' },
  { value: 'recipient', label: 'Recipients' }
];

const STATUSES: { value: VerificationStatus; label: string; icon: typeof CheckCircle2 }[] = [
  { value: 'verified', label: 'Verified', icon: CheckCircle2 },
  { value: 'pending', label: 'Pending', icon: Clock },
  { value: 'discrepancy', label: 'Discrepancy', icon: AlertCircle }
];

export const LineageToolbar = ({
  onSearch,
  onFilterChange,
  onImpactModeToggle,
  isImpactMode,
  stats
}: LineageToolbarProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<FilterState>({
    nodeTypes: ['source', 'tier', 'calculation', 'payment', 'recipient'],
    statuses: ['verified', 'pending', 'discrepancy', 'draft'],
    showLabels: true
  });

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    onSearch(value);
  };

  const toggleNodeType = (type: NodeType) => {
    const newTypes = filters.nodeTypes.includes(type)
      ? filters.nodeTypes.filter(t => t !== type)
      : [...filters.nodeTypes, type];
    const newFilters = { ...filters, nodeTypes: newTypes };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const toggleStatus = (status: VerificationStatus) => {
    const newStatuses = filters.statuses.includes(status)
      ? filters.statuses.filter(s => s !== status)
      : [...filters.statuses, status];
    const newFilters = { ...filters, statuses: newStatuses };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  return (
    <motion.div
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="absolute top-4 left-4 right-4 z-40 flex items-center gap-3"
    >
      {/* Search */}
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search nodes, recipients, amounts..."
          className="pl-10 bg-background/95 backdrop-blur-sm border-border/50 shadow-sm"
        />
      </div>

      {/* Filter Popover */}
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="bg-background/95 backdrop-blur-sm shadow-sm">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64" align="end">
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium mb-2">Node Types</h4>
              <div className="space-y-2">
                {NODE_TYPES.map(type => (
                  <div key={type.value} className="flex items-center gap-2">
                    <Checkbox
                      id={`type-${type.value}`}
                      checked={filters.nodeTypes.includes(type.value)}
                      onCheckedChange={() => toggleNodeType(type.value)}
                    />
                    <Label htmlFor={`type-${type.value}`} className="text-sm cursor-pointer">
                      {type.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <h4 className="text-sm font-medium mb-2">Status</h4>
              <div className="space-y-2">
                {STATUSES.map(status => (
                  <div key={status.value} className="flex items-center gap-2">
                    <Checkbox
                      id={`status-${status.value}`}
                      checked={filters.statuses.includes(status.value)}
                      onCheckedChange={() => toggleStatus(status.value)}
                    />
                    <Label htmlFor={`status-${status.value}`} className="text-sm cursor-pointer flex items-center gap-1">
                      <status.icon className="h-3 w-3" />
                      {status.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {/* Impact Mode Toggle */}
      <Button
        variant={isImpactMode ? "default" : "outline"}
        onClick={onImpactModeToggle}
        className={cn(
          "shadow-sm",
          !isImpactMode && "bg-background/95 backdrop-blur-sm"
        )}
      >
        <Target className="h-4 w-4 mr-2" />
        Impact Mode
      </Button>

      {/* Stats */}
      <div className="flex items-center gap-2 px-3 py-2 bg-background/95 backdrop-blur-sm rounded-lg border border-border/50 shadow-sm">
        <Layers className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">{stats.totalNodes} nodes</span>
        <span className="h-4 w-px bg-border" />
        <Badge variant="outline" className="bg-success/10 text-success border-success/30 text-xs">
          {stats.verified} verified
        </Badge>
        {stats.discrepancies > 0 && (
          <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/30 text-xs">
            {stats.discrepancies} issues
          </Badge>
        )}
      </div>
    </motion.div>
  );
};
