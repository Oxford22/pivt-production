import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { 
  Factory, Building2, User, AlertTriangle, 
  Wallet, Landmark, DollarSign, TrendingUp,
  Users, CreditCard, Package, Scale
} from 'lucide-react';

// Define data interfaces
interface BaseNodeData {
  name?: string;
  risk?: string;
  [key: string]: any;
}

interface NodeComponentProps {
  data: BaseNodeData;
  selected?: boolean;
}

// Common Node Wrapper with Palantir styling
const NodeWrapper: React.FC<{
  children: React.ReactNode;
  selected?: boolean;
  status?: 'green' | 'amber' | 'red' | 'neutral';
  className?: string;
}> = ({ children, selected, status = 'neutral', className }) => {
  const glowColors = {
    green: 'shadow-[0_0_20px_rgba(34,197,94,0.4)]',
    amber: 'shadow-[0_0_20px_rgba(245,158,11,0.4)]',
    red: 'shadow-[0_0_20px_rgba(239,68,68,0.4)]',
    neutral: '',
  };

  const borderColors = {
    green: 'border-emerald-500/50',
    amber: 'border-amber-500/50',
    red: 'border-red-500/50',
    neutral: 'border-slate-700',
  };

  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={cn(
        "w-[260px] rounded-xl bg-slate-800/90 backdrop-blur-sm",
        "border overflow-hidden",
        borderColors[status],
        selected && "ring-2 ring-cyan-500",
        status !== 'neutral' && glowColors[status],
        className
      )}
    >
      {children}
    </motion.div>
  );
};

// Status Dot Component
const StatusDot: React.FC<{ status: 'green' | 'amber' | 'red' }> = ({ status }) => {
  const colors = {
    green: 'bg-emerald-500',
    amber: 'bg-amber-500',
    red: 'bg-red-500',
  };

  return (
    <motion.div
      animate={status === 'red' ? { scale: [1, 1.2, 1] } : {}}
      transition={{ repeat: Infinity, duration: 2 }}
      className={cn(
        "w-2.5 h-2.5 rounded-full",
        colors[status]
      )}
      style={{
        boxShadow: status === 'green' ? '0 0 8px rgba(34,197,94,0.6)' :
                   status === 'amber' ? '0 0 8px rgba(245,158,11,0.6)' :
                   '0 0 8px rgba(239,68,68,0.6)'
      }}
    />
  );
};

// Tag Badge Component
const Tag: React.FC<{ children: React.ReactNode; variant?: 'default' | 'warning' | 'danger' | 'success' }> = ({ 
  children, 
  variant = 'default' 
}) => {
  const variants = {
    default: 'bg-slate-700/80 text-slate-200',
    warning: 'bg-amber-500/20 text-amber-400',
    danger: 'bg-red-500/20 text-red-400',
    success: 'bg-emerald-500/20 text-emerald-400',
  };

  return (
    <span className={cn(
      "px-2 py-0.5 rounded text-[10px] font-mono",
      variants[variant]
    )}>
      {children}
    </span>
  );
};

// ================== M&A Mode Nodes ==================

export const TargetCompanyNode = memo(({ data, selected }: NodeComponentProps) => {
  const status = data.risk === 'High' ? 'red' : data.risk === 'Medium' ? 'amber' : 'green';
  
  return (
    <NodeWrapper selected={selected} status={status}>
      <Handle type="target" position={Position.Left} className="!bg-cyan-500 !w-2 !h-2" />
      <div className="flex items-center gap-3 p-3 border-b border-slate-700/50">
        <div className="p-1.5 rounded-lg bg-blue-500/20">
          <Building2 className="h-4 w-4 text-blue-400" />
        </div>
        <span className="font-semibold text-white truncate flex-1">{data.name || 'Target'}</span>
        <StatusDot status={status} />
      </div>
      <div className="p-3 flex flex-wrap gap-1.5">
        {data.valuation && <Tag>[Val: {String(data.valuation)}]</Tag>}
        {data.sector && <Tag>[{String(data.sector)}]</Tag>}
        {data.risk && <Tag variant={status === 'red' ? 'danger' : status === 'amber' ? 'warning' : 'success'}>[Risk: {String(data.risk)}]</Tag>}
      </div>
      <Handle type="source" position={Position.Right} className="!bg-cyan-500 !w-2 !h-2" />
    </NodeWrapper>
  );
});

export const InvestorNode = memo(({ data, selected }: NodeComponentProps) => (
  <NodeWrapper selected={selected} status="neutral">
    <Handle type="target" position={Position.Left} className="!bg-cyan-500 !w-2 !h-2" />
    <div className="flex items-center gap-3 p-3 border-b border-slate-700/50">
      <div className="p-1.5 rounded-lg bg-violet-500/20">
        <TrendingUp className="h-4 w-4 text-violet-400" />
      </div>
      <span className="font-semibold text-white truncate flex-1">{data.name || 'Investor'}</span>
    </div>
    <div className="p-3 flex flex-wrap gap-1.5">
      {data.stake && <Tag>[Stake: {String(data.stake)}]</Tag>}
      {data.type && <Tag>[{String(data.type)}]</Tag>}
      {data.boardSeat && <Tag variant="success">[Board Seat]</Tag>}
    </div>
    <Handle type="source" position={Position.Right} className="!bg-cyan-500 !w-2 !h-2" />
  </NodeWrapper>
));

export const FounderNode = memo(({ data, selected }: NodeComponentProps) => (
  <NodeWrapper selected={selected} status="neutral">
    <Handle type="target" position={Position.Left} className="!bg-cyan-500 !w-2 !h-2" />
    <div className="flex items-center gap-3 p-3 border-b border-slate-700/50">
      <div className="p-1.5 rounded-lg bg-emerald-500/20">
        <User className="h-4 w-4 text-emerald-400" />
      </div>
      <span className="font-semibold text-white truncate flex-1">{data.name || 'Founder'}</span>
    </div>
    <div className="p-3 flex flex-wrap gap-1.5">
      {data.shares && <Tag>[Shares: {String(data.shares)}]</Tag>}
      {data.role && <Tag>[{String(data.role)}]</Tag>}
      {data.vesting && <Tag variant="warning">[Vesting: {String(data.vesting)}]</Tag>}
    </div>
    <Handle type="source" position={Position.Right} className="!bg-cyan-500 !w-2 !h-2" />
  </NodeWrapper>
));

export const RiskAlertNode = memo(({ data, selected }: NodeComponentProps) => (
  <NodeWrapper selected={selected} status="red">
    <Handle type="target" position={Position.Left} className="!bg-cyan-500 !w-2 !h-2" />
    <div className="flex items-center gap-3 p-3 border-b border-red-700/50 bg-red-500/10">
      <div className="p-1.5 rounded-lg bg-red-500/20">
        <AlertTriangle className="h-4 w-4 text-red-400" />
      </div>
      <span className="font-semibold text-red-300 truncate flex-1">{data.type || 'Alert'}</span>
      <StatusDot status="red" />
    </div>
    <div className="p-3 flex flex-wrap gap-1.5">
      <Tag variant="danger">[Severity: {String(data.severity || 'Unknown')}]</Tag>
      {data.amount && <Tag variant="danger">[Exposure: {String(data.amount)}]</Tag>}
    </div>
    <Handle type="source" position={Position.Right} className="!bg-cyan-500 !w-2 !h-2" />
  </NodeWrapper>
));

// ================== Credit Mode Nodes ==================

export const BorrowerNode = memo(({ data, selected }: NodeComponentProps) => {
  const status = data.risk === 'High' ? 'red' : data.risk === 'Medium' ? 'amber' : 'green';
  
  return (
    <NodeWrapper selected={selected} status={status}>
      <Handle type="target" position={Position.Left} className="!bg-cyan-500 !w-2 !h-2" />
      <div className="flex items-center gap-3 p-3 border-b border-slate-700/50">
        <div className="p-1.5 rounded-lg bg-orange-500/20">
          <Factory className="h-4 w-4 text-orange-400" />
        </div>
        <span className="font-semibold text-white truncate flex-1">{data.name || 'Borrower'}</span>
        <StatusDot status={status} />
      </div>
      <div className="p-3 flex flex-wrap gap-1.5">
        {data.leverage && <Tag variant={parseFloat(String(data.leverage)) > 4 ? 'danger' : 'default'}>[Leverage: {String(data.leverage)}]</Tag>}
        {data.risk && <Tag variant={status === 'red' ? 'danger' : status === 'amber' ? 'warning' : 'success'}>[Risk: {String(data.risk)}]</Tag>}
        {data.nextReview && <Tag>[Review: {String(data.nextReview)}]</Tag>}
      </div>
      <Handle type="source" position={Position.Right} className="!bg-cyan-500 !w-2 !h-2" />
    </NodeWrapper>
  );
});

export const FacilityNode = memo(({ data, selected }: NodeComponentProps) => {
  const status = data.status === 'Defaulted' ? 'red' : data.status === 'Watch' ? 'amber' : 'green';
  
  return (
    <NodeWrapper selected={selected} status={status}>
      <Handle type="target" position={Position.Left} className="!bg-cyan-500 !w-2 !h-2" />
      <div className="flex items-center gap-3 p-3 border-b border-slate-700/50">
        <div className="p-1.5 rounded-lg bg-blue-500/20">
          <CreditCard className="h-4 w-4 text-blue-400" />
        </div>
        <span className="font-semibold text-white truncate flex-1">{data.type || 'Facility'}</span>
        <StatusDot status={status} />
      </div>
      <div className="p-3 flex flex-wrap gap-1.5">
        <Tag>[{String(data.amount || '—')}]</Tag>
        <Tag variant={status === 'green' ? 'success' : status === 'amber' ? 'warning' : 'danger'}>[{String(data.status || 'Active')}]</Tag>
        {data.rate && <Tag>[Rate: {String(data.rate)}]</Tag>}
      </div>
      <Handle type="source" position={Position.Right} className="!bg-cyan-500 !w-2 !h-2" />
    </NodeWrapper>
  );
});

export const CollateralNode = memo(({ data, selected }: NodeComponentProps) => (
  <NodeWrapper selected={selected} status="neutral">
    <Handle type="target" position={Position.Left} className="!bg-cyan-500 !w-2 !h-2" />
    <div className="flex items-center gap-3 p-3 border-b border-slate-700/50">
      <div className="p-1.5 rounded-lg bg-amber-500/20">
        <Package className="h-4 w-4 text-amber-400" />
      </div>
      <span className="font-semibold text-white truncate flex-1">{data.type || 'Collateral'}</span>
    </div>
    <div className="p-3 flex flex-wrap gap-1.5">
      <Tag>[Value: {String(data.value || '—')}]</Tag>
      {data.advanceRate && <Tag>[Adv Rate: {String(data.advanceRate)}]</Tag>}
      {data.eligible && <Tag variant="success">[Eligible: {String(data.eligible)}]</Tag>}
    </div>
    <Handle type="source" position={Position.Right} className="!bg-cyan-500 !w-2 !h-2" />
  </NodeWrapper>
));

export const CovenantNode = memo(({ data, selected }: NodeComponentProps) => {
  const breached = data.breached === true;
  const headroom = typeof data.headroom === 'number' ? data.headroom : 100;
  const status = breached ? 'red' : headroom < 10 ? 'amber' : 'green';
  
  return (
    <NodeWrapper selected={selected} status={status}>
      <Handle type="target" position={Position.Left} className="!bg-cyan-500 !w-2 !h-2" />
      <motion.div 
        animate={breached ? { opacity: [1, 0.7, 1] } : {}}
        transition={{ repeat: Infinity, duration: 1.5 }}
        className={cn(
          "flex items-center gap-3 p-3 border-b",
          breached ? "border-red-700/50 bg-red-500/10" : "border-slate-700/50"
        )}
      >
        <div className={cn(
          "p-1.5 rounded-lg",
          breached ? "bg-red-500/20" : "bg-cyan-500/20"
        )}>
          <Scale className={cn("h-4 w-4", breached ? "text-red-400" : "text-cyan-400")} />
        </div>
        <span className={cn(
          "font-semibold truncate flex-1",
          breached ? "text-red-300" : "text-white"
        )}>{data.metric || 'Covenant'}</span>
        <StatusDot status={status} />
      </motion.div>
      <div className="p-3 flex flex-wrap gap-1.5">
        <Tag>[Threshold: {String(data.threshold || '—')}]</Tag>
        <Tag variant={status === 'red' ? 'danger' : status === 'amber' ? 'warning' : 'success'}>[Current: {String(data.current || '—')}]</Tag>
        {breached && <Tag variant="danger">[BREACHED]</Tag>}
      </div>
      <Handle type="source" position={Position.Right} className="!bg-cyan-500 !w-2 !h-2" />
    </NodeWrapper>
  );
});

// ================== Treasury Mode Nodes ==================

export const FundNode = memo(({ data, selected }: NodeComponentProps) => (
  <NodeWrapper selected={selected} status="green" className="w-[300px]">
    <Handle type="target" position={Position.Left} className="!bg-cyan-500 !w-2 !h-2" />
    <div className="flex items-center gap-3 p-3 border-b border-slate-700/50 bg-emerald-500/10">
      <div className="p-1.5 rounded-lg bg-emerald-500/20">
        <Landmark className="h-4 w-4 text-emerald-400" />
      </div>
      <span className="font-semibold text-white truncate flex-1">{data.name || 'Fund'}</span>
      <StatusDot status="green" />
    </div>
    <div className="p-3 flex flex-wrap gap-1.5">
      <Tag variant="success">[AUM: {String(data.aum || '—')}]</Tag>
      {data.vintage && <Tag>[Vintage: {String(data.vintage)}]</Tag>}
      {data.strategy && <Tag>[{String(data.strategy)}]</Tag>}
    </div>
    <Handle type="source" position={Position.Right} className="!bg-cyan-500 !w-2 !h-2" />
  </NodeWrapper>
));

export const LPNode = memo(({ data, selected }: NodeComponentProps) => {
  const status = data.funded ? 'green' : data.overdue ? 'red' : 'amber';
  
  return (
    <NodeWrapper selected={selected} status={status}>
      <Handle type="target" position={Position.Left} className="!bg-cyan-500 !w-2 !h-2" />
      <div className="flex items-center gap-3 p-3 border-b border-slate-700/50">
        <div className="p-1.5 rounded-lg bg-violet-500/20">
          <Users className="h-4 w-4 text-violet-400" />
        </div>
        <span className="font-semibold text-white truncate flex-1">{data.name || 'LP'}</span>
        <StatusDot status={status} />
      </div>
      <div className="p-3 flex flex-wrap gap-1.5">
        <Tag>[Commitment: {String(data.commitment || '—')}]</Tag>
        {data.called && <Tag>[Called: {String(data.called)}]</Tag>}
        {data.overdue && <Tag variant="danger">[OVERDUE]</Tag>}
      </div>
      <Handle type="source" position={Position.Right} className="!bg-cyan-500 !w-2 !h-2" />
    </NodeWrapper>
  );
});

export const CapitalCallNode = memo(({ data, selected }: NodeComponentProps) => {
  const status = data.status === 'Funded' ? 'green' : data.status === 'Overdue' ? 'red' : 'amber';
  
  return (
    <NodeWrapper selected={selected} status={status}>
      <Handle type="target" position={Position.Left} className="!bg-cyan-500 !w-2 !h-2" />
      <div className="flex items-center gap-3 p-3 border-b border-slate-700/50">
        <div className="p-1.5 rounded-lg bg-cyan-500/20">
          <DollarSign className="h-4 w-4 text-cyan-400" />
        </div>
        <span className="font-semibold text-white truncate flex-1">Capital Call</span>
        <StatusDot status={status} />
      </div>
      <div className="p-3 flex flex-wrap gap-1.5">
        <Tag>[Amount: {String(data.amount || '—')}]</Tag>
        <Tag>[Due: {String(data.dueDate || '—')}]</Tag>
        <Tag variant={status === 'green' ? 'success' : status === 'amber' ? 'warning' : 'danger'}>[{String(data.status || 'Pending')}]</Tag>
      </div>
      <Handle type="source" position={Position.Right} className="!bg-cyan-500 !w-2 !h-2" />
    </NodeWrapper>
  );
});

export const BankAccountNode = memo(({ data, selected }: NodeComponentProps) => (
  <NodeWrapper selected={selected} status="neutral">
    <Handle type="target" position={Position.Left} className="!bg-cyan-500 !w-2 !h-2" />
    <div className="flex items-center gap-3 p-3 border-b border-slate-700/50">
      <div className="p-1.5 rounded-lg bg-slate-500/20">
        <Wallet className="h-4 w-4 text-slate-400" />
      </div>
      <span className="font-semibold text-white truncate flex-1">{data.bank || 'Bank Account'}</span>
    </div>
    <div className="p-3 flex flex-wrap gap-1.5">
      <Tag>[Balance: {String(data.balance || '—')}]</Tag>
      <Tag>[****{String(data.lastFour || '0000')}]</Tag>
      {data.type && <Tag>[{String(data.type)}]</Tag>}
    </div>
    <Handle type="source" position={Position.Right} className="!bg-cyan-500 !w-2 !h-2" />
  </NodeWrapper>
));

// Export node types map for React Flow
export const palantirNodeTypes = {
  // M&A
  targetCompany: TargetCompanyNode,
  investor: InvestorNode,
  founder: FounderNode,
  riskAlert: RiskAlertNode,
  // Credit
  borrower: BorrowerNode,
  facility: FacilityNode,
  collateral: CollateralNode,
  covenant: CovenantNode,
  // Treasury
  fund: FundNode,
  lp: LPNode,
  capitalCall: CapitalCallNode,
  bankAccount: BankAccountNode,
};
