import { CheckCircle2, AlertTriangle, Clock, AlertCircle, DollarSign, User, Database, Calculator } from 'lucide-react';
import { cn } from '@/lib/utils';

export const LineageLegend = () => {
  return (
    <div className="absolute bottom-4 left-4 z-40 bg-background/95 backdrop-blur-sm border border-border/50 rounded-xl p-4 shadow-lg">
      <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Legend</h4>
      
      <div className="grid grid-cols-2 gap-x-6 gap-y-2">
        {/* Node Types */}
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground mb-2">Node Types</p>
          <div className="flex items-center gap-2 text-xs">
            <div className="h-5 w-5 rounded bg-muted flex items-center justify-center">
              <Database className="h-3 w-3 text-muted-foreground" />
            </div>
            <span>Source Data</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div className="h-5 w-5 rounded bg-primary/20 flex items-center justify-center">
              <span className="text-[10px] font-bold text-primary">T</span>
            </div>
            <span>Waterfall Tier</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div className="h-5 w-5 rounded bg-accent/20 flex items-center justify-center">
              <Calculator className="h-3 w-3 text-accent" />
            </div>
            <span>Calculation</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div className="h-5 w-5 rounded bg-success/20 flex items-center justify-center">
              <DollarSign className="h-3 w-3 text-success" />
            </div>
            <span>Payment</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="h-3 w-3 text-primary" />
            </div>
            <span>Recipient</span>
          </div>
        </div>

        {/* Status */}
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground mb-2">Status</p>
          <div className="flex items-center gap-2 text-xs">
            <div className="h-3 w-3 rounded-full bg-success" />
            <span>Verified</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div className="h-3 w-3 rounded-full bg-warning" />
            <span>Pending Review</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div className="h-3 w-3 rounded-full bg-destructive" />
            <span>Discrepancy</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div className="h-3 w-3 rounded-full bg-muted-foreground" />
            <span>Draft</span>
          </div>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-border/50">
        <p className="text-xs text-muted-foreground">
          Click node for details • Double-click to trace path
        </p>
      </div>
    </div>
  );
};
