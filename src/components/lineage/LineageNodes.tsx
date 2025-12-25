import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { motion } from 'framer-motion';
import { FileText, Database, Calculator, DollarSign, User, Building2, FileSpreadsheet, CreditCard } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LineageNodeData, VerificationStatus, SourceType } from './types';

const statusColors: Record<VerificationStatus, string> = {
  verified: 'border-success bg-success/10',
  pending: 'border-warning bg-warning/10',
  discrepancy: 'border-destructive bg-destructive/10',
  draft: 'border-muted-foreground bg-muted/50'
};

const statusDotColors: Record<VerificationStatus, string> = {
  verified: 'bg-success',
  pending: 'bg-warning',
  discrepancy: 'bg-destructive',
  draft: 'bg-muted-foreground'
};

const sourceIcons: Record<SourceType, typeof FileText> = {
  cap_table: FileSpreadsheet,
  debt_schedule: FileText,
  preference: CreditCard,
  manual: User,
  document: FileText,
  calculation: Calculator
};

interface CustomNodeProps {
  data: LineageNodeData;
  selected?: boolean;
}

export const SourceNode = memo(({ data, selected }: CustomNodeProps) => {
  const Icon = data.sourceType ? sourceIcons[data.sourceType] : Database;
  
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={cn(
        "relative px-4 py-3 rounded-xl border-2 min-w-[180px] transition-all",
        statusColors[data.status],
        selected && "ring-2 ring-primary ring-offset-2"
      )}
    >
      <Handle type="source" position={Position.Right} className="!bg-primary !w-3 !h-3" />
      
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-lg bg-background flex items-center justify-center flex-shrink-0">
          <Icon className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className={cn("h-2 w-2 rounded-full", statusDotColors[data.status])} />
            <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">
              Source
            </span>
          </div>
          <p className="font-medium text-foreground truncate mt-1">{data.label}</p>
          {data.description && (
            <p className="text-xs text-muted-foreground truncate">{data.description}</p>
          )}
        </div>
      </div>
      
      {data.confidence !== undefined && (
        <div className="mt-2 pt-2 border-t border-border/50">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Confidence</span>
            <span className={cn(
              "font-medium",
              data.confidence >= 90 ? "text-success" : data.confidence >= 70 ? "text-warning" : "text-destructive"
            )}>
              {data.confidence}%
            </span>
          </div>
        </div>
      )}
    </motion.div>
  );
});

SourceNode.displayName = 'SourceNode';

export const TierNode = memo(({ data, selected }: CustomNodeProps) => {
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={cn(
        "relative px-5 py-4 rounded-2xl border-2 min-w-[220px] transition-all",
        "bg-gradient-to-br from-primary/5 to-primary/10 border-primary/30",
        selected && "ring-2 ring-primary ring-offset-2"
      )}
    >
      <Handle type="target" position={Position.Left} className="!bg-primary !w-3 !h-3" />
      <Handle type="source" position={Position.Right} className="!bg-primary !w-3 !h-3" />
      
      <div className="flex items-center gap-2 mb-2">
        <div className={cn("h-2 w-2 rounded-full", statusDotColors[data.status])} />
        <span className="text-xs text-primary font-semibold uppercase tracking-wider">
          Tier {data.tierNumber}
        </span>
      </div>
      
      <p className="font-semibold text-foreground">{data.label}</p>
      {data.tierCategory && (
        <p className="text-sm text-muted-foreground">{data.tierCategory}</p>
      )}
      
      {data.amount !== undefined && (
        <div className="mt-3 pt-3 border-t border-primary/20">
          <p className="text-2xl font-bold text-primary font-mono">
            ${data.amount.toLocaleString()}
          </p>
        </div>
      )}
    </motion.div>
  );
});

TierNode.displayName = 'TierNode';

export const CalculationNode = memo(({ data, selected }: CustomNodeProps) => {
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={cn(
        "relative px-4 py-3 rounded-xl border-2 min-w-[200px] transition-all",
        statusColors[data.status],
        selected && "ring-2 ring-primary ring-offset-2"
      )}
    >
      <Handle type="target" position={Position.Left} className="!bg-primary !w-3 !h-3" />
      <Handle type="source" position={Position.Right} className="!bg-primary !w-3 !h-3" />
      
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-lg bg-background flex items-center justify-center flex-shrink-0">
          <Calculator className="h-5 w-5 text-accent" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className={cn("h-2 w-2 rounded-full", statusDotColors[data.status])} />
            <span className="text-xs text-accent uppercase tracking-wider font-medium">
              Calculation
            </span>
          </div>
          <p className="font-medium text-foreground truncate mt-1">{data.label}</p>
        </div>
      </div>
      
      {data.formula && (
        <div className="mt-2 pt-2 border-t border-border/50">
          <code className="text-xs text-muted-foreground font-mono bg-muted px-2 py-1 rounded block truncate">
            {data.formula}
          </code>
        </div>
      )}
      
      {data.amount !== undefined && (
        <p className="text-lg font-semibold text-foreground font-mono mt-2">
          ${data.amount.toLocaleString()}
        </p>
      )}
    </motion.div>
  );
});

CalculationNode.displayName = 'CalculationNode';

export const PaymentNode = memo(({ data, selected }: CustomNodeProps) => {
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={cn(
        "relative px-4 py-3 rounded-xl border-2 min-w-[200px] transition-all",
        statusColors[data.status],
        selected && "ring-2 ring-primary ring-offset-2"
      )}
    >
      <Handle type="target" position={Position.Left} className="!bg-primary !w-3 !h-3" />
      <Handle type="source" position={Position.Right} className="!bg-primary !w-3 !h-3" />
      
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-lg bg-success/20 flex items-center justify-center flex-shrink-0">
          <DollarSign className="h-5 w-5 text-success" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className={cn("h-2 w-2 rounded-full", statusDotColors[data.status])} />
            <span className="text-xs text-success uppercase tracking-wider font-medium">
              Payment
            </span>
          </div>
          <p className="font-medium text-foreground truncate mt-1">{data.label}</p>
          {data.description && (
            <p className="text-xs text-muted-foreground">{data.description}</p>
          )}
        </div>
      </div>
      
      {data.amount !== undefined && (
        <p className="text-xl font-bold text-success font-mono mt-2">
          ${data.amount.toLocaleString()}
        </p>
      )}
    </motion.div>
  );
});

PaymentNode.displayName = 'PaymentNode';

export const RecipientNode = memo(({ data, selected }: CustomNodeProps) => {
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={cn(
        "relative px-4 py-3 rounded-xl border-2 min-w-[220px] transition-all",
        statusColors[data.status],
        selected && "ring-2 ring-primary ring-offset-2"
      )}
    >
      <Handle type="target" position={Position.Left} className="!bg-primary !w-3 !h-3" />
      
      <div className="flex items-start gap-3">
        <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center flex-shrink-0">
          <User className="h-6 w-6 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className={cn("h-2 w-2 rounded-full", statusDotColors[data.status])} />
            <span className="text-xs text-muted-foreground uppercase tracking-wider">
              Recipient
            </span>
          </div>
          <p className="font-semibold text-foreground truncate mt-1">
            {data.recipientName || data.label}
          </p>
          {data.bankInfo && (
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
              <Building2 className="h-3 w-3" />
              {data.bankInfo}
            </p>
          )}
        </div>
      </div>
      
      <div className="mt-3 pt-3 border-t border-border/50 grid grid-cols-2 gap-3">
        {data.shares !== undefined && (
          <div>
            <p className="text-xs text-muted-foreground">Shares</p>
            <p className="text-sm font-medium font-mono">{data.shares.toLocaleString()}</p>
          </div>
        )}
        {data.ownershipPercentage !== undefined && (
          <div>
            <p className="text-xs text-muted-foreground">Ownership</p>
            <p className="text-sm font-medium font-mono">{(data.ownershipPercentage * 100).toFixed(2)}%</p>
          </div>
        )}
      </div>
      
      {data.amount !== undefined && (
        <div className="mt-2 p-2 bg-success/10 rounded-lg">
          <p className="text-xs text-muted-foreground">Net Payment</p>
          <p className="text-xl font-bold text-success font-mono">
            ${data.amount.toLocaleString()}
          </p>
        </div>
      )}
    </motion.div>
  );
});

RecipientNode.displayName = 'RecipientNode';

export const nodeTypes = {
  source: SourceNode,
  tier: TierNode,
  calculation: CalculationNode,
  payment: PaymentNode,
  recipient: RecipientNode
};
