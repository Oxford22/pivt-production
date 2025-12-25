import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Filter, 
  X, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  FileQuestion,
  DollarSign,
  Calendar,
  RotateCcw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

export interface OntologyFilters {
  verificationStatus: {
    verified: boolean;
    pending: boolean;
    discrepancy: boolean;
    unverified: boolean;
  };
  amountRange: {
    min: number;
    max: number;
    enabled: boolean;
  };
  dateRange: {
    start: Date | undefined;
    end: Date | undefined;
    enabled: boolean;
  };
}

interface OntologyFilterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  filters: OntologyFilters;
  onFiltersChange: (filters: OntologyFilters) => void;
  maxAmount?: number;
}

const defaultFilters: OntologyFilters = {
  verificationStatus: {
    verified: true,
    pending: true,
    discrepancy: true,
    unverified: true,
  },
  amountRange: {
    min: 0,
    max: 10000000,
    enabled: false,
  },
  dateRange: {
    start: undefined,
    end: undefined,
    enabled: false,
  },
};

export const OntologyFilterPanel = ({
  isOpen,
  onClose,
  filters,
  onFiltersChange,
  maxAmount = 10000000,
}: OntologyFilterPanelProps) => {
  const formatCurrency = (value: number) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value}`;
  };

  const activeFilterCount = (() => {
    let count = 0;
    const { verificationStatus, amountRange, dateRange } = filters;
    
    // Count verification status filters (only if not all are selected)
    const allStatusSelected = Object.values(verificationStatus).every(v => v);
    if (!allStatusSelected) count++;
    
    if (amountRange.enabled) count++;
    if (dateRange.enabled && (dateRange.start || dateRange.end)) count++;
    
    return count;
  })();

  const handleVerificationChange = (key: keyof typeof filters.verificationStatus, checked: boolean) => {
    onFiltersChange({
      ...filters,
      verificationStatus: {
        ...filters.verificationStatus,
        [key]: checked,
      },
    });
  };

  const handleAmountRangeChange = (values: number[]) => {
    onFiltersChange({
      ...filters,
      amountRange: {
        ...filters.amountRange,
        min: values[0],
        max: values[1],
        enabled: true,
      },
    });
  };

  const handleDateChange = (type: 'start' | 'end', date: Date | undefined) => {
    onFiltersChange({
      ...filters,
      dateRange: {
        ...filters.dateRange,
        [type]: date,
        enabled: true,
      },
    });
  };

  const resetFilters = () => {
    onFiltersChange({
      ...defaultFilters,
      amountRange: {
        ...defaultFilters.amountRange,
        max: maxAmount,
      },
    });
  };

  const verificationOptions = [
    { key: 'verified' as const, label: 'Verified', icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { key: 'pending' as const, label: 'Pending', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    { key: 'discrepancy' as const, label: 'Discrepancy', icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
    { key: 'unverified' as const, label: 'Unverified', icon: FileQuestion, color: 'text-slate-500', bg: 'bg-slate-50' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="absolute top-4 right-4 z-50 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <Filter className="h-4 w-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Advanced Filters</h3>
                {activeFilterCount > 0 && (
                  <p className="text-xs text-slate-500">{activeFilterCount} filter(s) active</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1">
              {activeFilterCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  className="h-8 px-2 text-xs text-slate-500 hover:text-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-1" />
                  Reset
                </Button>
              )}
              <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="p-4 space-y-5 max-h-[calc(100vh-200px)] overflow-y-auto">
            {/* Verification Status */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-slate-600" />
                <Label className="text-sm font-medium text-slate-700">Verification Status</Label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {verificationOptions.map(({ key, label, icon: Icon, color, bg }) => (
                  <label
                    key={key}
                    className={cn(
                      "flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition-all",
                      filters.verificationStatus[key]
                        ? `${bg} border-slate-200`
                        : "bg-white border-slate-100 opacity-50"
                    )}
                  >
                    <Checkbox
                      checked={filters.verificationStatus[key]}
                      onCheckedChange={(checked) => handleVerificationChange(key, checked as boolean)}
                      className="h-4 w-4"
                    />
                    <Icon className={cn("h-3.5 w-3.5", color)} />
                    <span className="text-xs font-medium text-slate-700">{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <Separator />

            {/* Amount Range */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-slate-600" />
                  <Label className="text-sm font-medium text-slate-700">Amount Range</Label>
                </div>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <Checkbox
                    checked={filters.amountRange.enabled}
                    onCheckedChange={(checked) =>
                      onFiltersChange({
                        ...filters,
                        amountRange: { ...filters.amountRange, enabled: checked as boolean },
                      })
                    }
                    className="h-3.5 w-3.5"
                  />
                  <span className="text-xs text-slate-500">Enable</span>
                </label>
              </div>
              
              <div className={cn(!filters.amountRange.enabled && "opacity-40 pointer-events-none")}>
                <div className="px-1 mb-3">
                  <Slider
                    value={[filters.amountRange.min, filters.amountRange.max]}
                    min={0}
                    max={maxAmount}
                    step={maxAmount / 100}
                    onValueChange={handleAmountRangeChange}
                    className="w-full"
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <Badge variant="outline" className="bg-slate-50 font-mono">
                    {formatCurrency(filters.amountRange.min)}
                  </Badge>
                  <span className="text-slate-400">to</span>
                  <Badge variant="outline" className="bg-slate-50 font-mono">
                    {formatCurrency(filters.amountRange.max)}
                  </Badge>
                </div>
              </div>
            </div>

            <Separator />

            {/* Date Range */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-slate-600" />
                  <Label className="text-sm font-medium text-slate-700">Date Range</Label>
                </div>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <Checkbox
                    checked={filters.dateRange.enabled}
                    onCheckedChange={(checked) =>
                      onFiltersChange({
                        ...filters,
                        dateRange: { ...filters.dateRange, enabled: checked as boolean },
                      })
                    }
                    className="h-3.5 w-3.5"
                  />
                  <span className="text-xs text-slate-500">Enable</span>
                </label>
              </div>
              
              <div className={cn("space-y-2", !filters.dateRange.enabled && "opacity-40 pointer-events-none")}>
                <div className="grid grid-cols-2 gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className={cn(
                          "h-9 w-full justify-start text-left font-normal text-xs",
                          !filters.dateRange.start && "text-muted-foreground"
                        )}
                      >
                        <Calendar className="mr-1.5 h-3.5 w-3.5" />
                        {filters.dateRange.start
                          ? format(filters.dateRange.start, "MMM d, yyyy")
                          : "Start date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 z-[100]" align="start">
                      <CalendarComponent
                        mode="single"
                        selected={filters.dateRange.start}
                        onSelect={(date) => handleDateChange('start', date)}
                        initialFocus
                        className="p-3 pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>

                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className={cn(
                          "h-9 w-full justify-start text-left font-normal text-xs",
                          !filters.dateRange.end && "text-muted-foreground"
                        )}
                      >
                        <Calendar className="mr-1.5 h-3.5 w-3.5" />
                        {filters.dateRange.end
                          ? format(filters.dateRange.end, "MMM d, yyyy")
                          : "End date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 z-[100]" align="end">
                      <CalendarComponent
                        mode="single"
                        selected={filters.dateRange.end}
                        onSelect={(date) => handleDateChange('end', date)}
                        initialFocus
                        className="p-3 pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                
                {(filters.dateRange.start || filters.dateRange.end) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      onFiltersChange({
                        ...filters,
                        dateRange: { ...filters.dateRange, start: undefined, end: undefined },
                      })
                    }
                    className="h-7 w-full text-xs text-slate-500"
                  >
                    Clear dates
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-3 border-t border-slate-100 bg-slate-50/50">
            <p className="text-[10px] text-slate-400 text-center">
              Filters apply to all visible nodes in the graph
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const getDefaultFilters = (maxAmount: number = 10000000): OntologyFilters => ({
  verificationStatus: {
    verified: true,
    pending: true,
    discrepancy: true,
    unverified: true,
  },
  amountRange: {
    min: 0,
    max: maxAmount,
    enabled: false,
  },
  dateRange: {
    start: undefined,
    end: undefined,
    enabled: false,
  },
});
