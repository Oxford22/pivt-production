import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { motion } from 'framer-motion';
import { 
  Building2, FileText, Wallet, User, AlertTriangle, 
  Shield, Layers, CheckCircle, Clock, XCircle,
  Briefcase, Users, FileSpreadsheet, FileCheck
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// Status color mappings
const statusColors = {
  verified: 'border-emerald-400 bg-emerald-50',
  pending: 'border-amber-400 bg-amber-50',
  discrepancy: 'border-red-400 bg-red-50',
  incomplete: 'border-slate-300 bg-slate-50',
};

const statusDotColors = {
  verified: 'bg-emerald-500',
  pending: 'bg-amber-500',
  discrepancy: 'bg-red-500',
  incomplete: 'bg-slate-400',
};

// Document type colors
const documentTypeColors: Record<string, string> = {
  spa: 'border-l-blue-500',
  payout: 'border-l-emerald-500',
  wire: 'border-l-orange-500',
  captable: 'border-l-purple-500',
  default: 'border-l-slate-400',
};

// Base node wrapper
const NodeWrapper = ({ 
  children, 
  className, 
  isSelected, 
  isHighlighted,
  hasDiscrepancy,
}: { 
  children: React.ReactNode; 
  className?: string;
  isSelected?: boolean;
  isHighlighted?: boolean;
  hasDiscrepancy?: boolean;
}) => (
  <motion.div
    initial={{ scale: 0.9, opacity: 0 }}
    animate={{ scale: 1, opacity: 1 }}
    whileHover={{ scale: 1.02 }}
    className={cn(
      'relative transition-all duration-200',
      isSelected && 'ring-2 ring-blue-500 ring-offset-2',
      isHighlighted && 'ring-2 ring-amber-400 ring-offset-2',
      hasDiscrepancy && 'animate-pulse',
      className
    )}
  >
    {children}
  </motion.div>
);

// DEAL NODE - Center node with gradient border
export const DealNode = memo(({ data, selected }: NodeProps) => {
  const deal = data as any;
  
  return (
    <NodeWrapper isSelected={selected} className="w-[300px]">
      <Handle type="source" position={Position.Right} className="!bg-blue-500 !w-3 !h-3" />
      <Handle type="target" position={Position.Left} className="!bg-blue-500 !w-3 !h-3" />
      
      <div className="rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 p-[2px] shadow-lg shadow-blue-500/20">
        <div className="bg-white rounded-2xl p-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 shrink-0">
              <Briefcase className="h-5 w-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-slate-900 truncate">{deal.name || 'Deal'}</h3>
                <Badge variant="outline" className={cn(
                  'text-[10px] shrink-0',
                  deal.status === 'completed' && 'bg-emerald-50 text-emerald-700 border-emerald-200',
                  deal.status === 'in_progress' && 'bg-blue-50 text-blue-700 border-blue-200',
                  deal.status === 'setup' && 'bg-amber-50 text-amber-700 border-amber-200'
                )}>
                  {deal.status || 'Active'}
                </Badge>
              </div>
              <div className="space-y-1 text-xs text-slate-500">
                <p className="font-medium text-slate-700 text-sm">
                  ${(deal.totalConsideration || 0).toLocaleString()}
                </p>
                <p>Closing: {deal.closingDate ? new Date(deal.closingDate).toLocaleDateString() : 'TBD'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </NodeWrapper>
  );
});

DealNode.displayName = 'DealNode';

// RECIPIENT NODE
export const RecipientNode = memo(({ data, selected }: NodeProps) => {
  const recipient = data as any;
  const status = recipient.verificationStatus || 'pending';
  const hasDiscrepancy = status === 'discrepancy' || recipient.hasDiscrepancy;
  
  return (
    <NodeWrapper isSelected={selected} isHighlighted={data.isHighlighted as boolean} hasDiscrepancy={hasDiscrepancy}>
      <Handle type="target" position={Position.Left} className="!bg-emerald-500 !w-2.5 !h-2.5" />
      <Handle type="source" position={Position.Right} className="!bg-emerald-500 !w-2.5 !h-2.5" />
      
      <div className={cn(
        'w-[220px] rounded-xl border-2 bg-white shadow-sm overflow-hidden transition-all',
        statusColors[status as keyof typeof statusColors] || statusColors.incomplete
      )}>
        <div className="p-3">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center shrink-0">
              <User className="h-4 w-4 text-slate-600" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                <h4 className="font-medium text-sm text-slate-900 truncate">{recipient.legalName || recipient.label}</h4>
                <div className={cn('w-2 h-2 rounded-full shrink-0', statusDotColors[status as keyof typeof statusDotColors])} />
              </div>
              <p className="text-xs text-slate-500 truncate">{recipient.email || 'Shareholder'}</p>
            </div>
          </div>
          
          <div className="mt-2.5 pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-400">Payment</span>
              <p className="font-semibold text-slate-700">${(recipient.netAmount || 0).toLocaleString()}</p>
            </div>
            <div>
              <span className="text-slate-400">Ownership</span>
              <p className="font-semibold text-slate-700">{(recipient.percentage || 0).toFixed(1)}%</p>
            </div>
          </div>
          
          {/* Verification Score Bar */}
          <div className="mt-2">
            <div className="flex items-center justify-between text-[10px] mb-1">
              <span className="text-slate-400">Verification</span>
              <span className="text-slate-600 font-medium">{recipient.verificationScore || 0}%</span>
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div 
                className={cn(
                  'h-full rounded-full transition-all',
                  (recipient.verificationScore || 0) >= 80 ? 'bg-emerald-500' :
                  (recipient.verificationScore || 0) >= 50 ? 'bg-amber-500' : 'bg-red-500'
                )}
                style={{ width: `${recipient.verificationScore || 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </NodeWrapper>
  );
});

RecipientNode.displayName = 'RecipientNode';

// DOCUMENT NODE
export const DocumentNode = memo(({ data, selected }: NodeProps) => {
  const doc = data as any;
  const docType = (doc.category || 'default').toLowerCase();
  const borderColor = documentTypeColors[docType] || documentTypeColors.default;
  
  const getDocIcon = () => {
    switch (docType) {
      case 'spa': return <FileCheck className="h-4 w-4" />;
      case 'payout': return <FileSpreadsheet className="h-4 w-4" />;
      case 'wire': return <Wallet className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };
  
  return (
    <NodeWrapper isSelected={selected} isHighlighted={data.isHighlighted as boolean}>
      <Handle type="target" position={Position.Left} className="!bg-cyan-500 !w-2.5 !h-2.5" />
      <Handle type="source" position={Position.Right} className="!bg-cyan-500 !w-2.5 !h-2.5" />
      
      <div className={cn(
        'w-[180px] rounded-lg bg-white border border-slate-200 shadow-sm overflow-hidden border-l-4',
        borderColor
      )}>
        {/* Paper fold effect */}
        <div className="absolute top-0 right-0 w-4 h-4 bg-gradient-to-br from-slate-100 to-slate-200" 
             style={{ clipPath: 'polygon(100% 0, 0 0, 100% 100%)' }} />
        
        <div className="p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 rounded-md bg-slate-100 text-slate-600">
              {getDocIcon()}
            </div>
            <span className="text-[10px] uppercase tracking-wide text-slate-400 font-medium">
              {doc.category || 'Document'}
            </span>
          </div>
          <h4 className="font-medium text-xs text-slate-800 truncate mb-1.5">{doc.filename || doc.label}</h4>
          <div className="flex items-center justify-between text-[10px] text-slate-500">
            <span>{doc.pageCount || '—'} pages</span>
            {doc.extractionConfidence && (
              <Badge variant="outline" className="text-[9px] h-4 px-1.5 bg-cyan-50 text-cyan-700 border-cyan-200">
                {Math.round(doc.extractionConfidence)}% conf.
              </Badge>
            )}
          </div>
        </div>
      </div>
    </NodeWrapper>
  );
});

DocumentNode.displayName = 'DocumentNode';

// BANK ACCOUNT NODE
export const BankAccountNode = memo(({ data, selected }: NodeProps) => {
  const bank = data as any;
  
  return (
    <NodeWrapper isSelected={selected} isHighlighted={data.isHighlighted as boolean}>
      <Handle type="target" position={Position.Left} className="!bg-amber-500 !w-2.5 !h-2.5" />
      <Handle type="source" position={Position.Right} className="!bg-amber-500 !w-2.5 !h-2.5" />
      
      <div className="w-[160px] rounded-lg bg-slate-700 shadow-sm overflow-hidden">
        <div className="p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 rounded-md bg-slate-600">
              <Building2 className="h-3.5 w-3.5 text-slate-300" />
            </div>
            <span className="text-[10px] uppercase tracking-wide text-slate-400 font-medium">Bank</span>
          </div>
          <h4 className="font-medium text-sm text-white truncate mb-1">{bank.bankName || 'Bank Account'}</h4>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="font-mono">****{bank.accountNumberLast4 || '0000'}</span>
            {bank.isVerified && <CheckCircle className="h-3 w-3 text-emerald-400" />}
          </div>
        </div>
      </div>
    </NodeWrapper>
  );
});

BankAccountNode.displayName = 'BankAccountNode';

// WATERFALL TIER NODE
export const WaterfallTierNode = memo(({ data, selected }: NodeProps) => {
  const tier = data as any;
  const tierNumber = tier.tierNumber || 1;
  
  const tierGradients = [
    'from-slate-800 to-slate-700',
    'from-slate-700 to-slate-600',
    'from-slate-600 to-slate-500',
    'from-slate-500 to-slate-400',
  ];
  
  return (
    <NodeWrapper isSelected={selected} isHighlighted={data.isHighlighted as boolean}>
      <Handle type="target" position={Position.Left} className="!bg-rose-500 !w-2.5 !h-2.5" />
      <Handle type="source" position={Position.Right} className="!bg-rose-500 !w-2.5 !h-2.5" />
      
      <div className={cn(
        'w-[180px] rounded-xl bg-gradient-to-br shadow-sm overflow-hidden text-white',
        tierGradients[Math.min(tierNumber - 1, tierGradients.length - 1)]
      )}>
        <div className="p-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center text-xs font-bold">
                {tierNumber}
              </div>
              <span className="text-xs text-white/70 uppercase tracking-wide">Tier</span>
            </div>
            <Layers className="h-4 w-4 text-white/50" />
          </div>
          <h4 className="font-medium text-sm truncate mb-1">{tier.tierName || tier.label}</h4>
          <div className="flex items-center justify-between text-xs text-white/70">
            <span>${(tier.totalAmount || 0).toLocaleString()}</span>
            <span>{tier.recipientCount || 0} recipients</span>
          </div>
        </div>
      </div>
    </NodeWrapper>
  );
});

WaterfallTierNode.displayName = 'WaterfallTierNode';

// DISCREPANCY NODE
export const DiscrepancyNode = memo(({ data, selected }: NodeProps) => {
  const disc = data as any;
  const severity = disc.severity || 'warning';
  
  const severityStyles = {
    critical: 'bg-red-500 shadow-red-500/30 animate-pulse',
    warning: 'bg-amber-500 shadow-amber-500/30',
    info: 'bg-blue-500 shadow-blue-500/30',
  };
  
  return (
    <NodeWrapper isSelected={selected} isHighlighted={data.isHighlighted as boolean}>
      <Handle type="target" position={Position.Left} className="!bg-red-500 !w-2 !h-2" />
      <Handle type="source" position={Position.Right} className="!bg-red-500 !w-2 !h-2" />
      
      <div className={cn(
        'w-12 h-12 rotate-45 rounded-lg flex items-center justify-center shadow-lg',
        severityStyles[severity as keyof typeof severityStyles]
      )}>
        <AlertTriangle className="h-5 w-5 text-white -rotate-45" />
      </div>
    </NodeWrapper>
  );
});

DiscrepancyNode.displayName = 'DiscrepancyNode';

// ESCROW NODE
export const EscrowNode = memo(({ data, selected }: NodeProps) => {
  const escrow = data as any;
  
  return (
    <NodeWrapper isSelected={selected} isHighlighted={data.isHighlighted as boolean}>
      <Handle type="target" position={Position.Left} className="!bg-amber-600 !w-2.5 !h-2.5" />
      <Handle type="source" position={Position.Right} className="!bg-amber-600 !w-2.5 !h-2.5" />
      
      <div className="w-[140px] rounded-xl bg-gradient-to-br from-amber-100 to-amber-200 border-2 border-amber-300 shadow-sm overflow-hidden">
        <div className="p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 rounded-lg bg-amber-500/20">
              <Shield className="h-4 w-4 text-amber-700" />
            </div>
            <span className="text-[10px] uppercase tracking-wide text-amber-700 font-semibold">Escrow</span>
          </div>
          <p className="font-bold text-amber-900 text-sm">${(escrow.amount || 0).toLocaleString()}</p>
          <p className="text-[10px] text-amber-700 mt-1">
            Release: {escrow.releaseDate ? new Date(escrow.releaseDate).toLocaleDateString() : 'TBD'}
          </p>
        </div>
      </div>
    </NodeWrapper>
  );
});

EscrowNode.displayName = 'EscrowNode';

// PARTY NODE
export const PartyNode = memo(({ data, selected }: NodeProps) => {
  const party = data as any;
  
  const roleColors: Record<string, string> = {
    buyer: 'bg-blue-100 text-blue-700 border-blue-200',
    seller: 'bg-purple-100 text-purple-700 border-purple-200',
    target: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    counsel: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  
  return (
    <NodeWrapper isSelected={selected} isHighlighted={data.isHighlighted as boolean}>
      <Handle type="target" position={Position.Left} className="!bg-purple-500 !w-2.5 !h-2.5" />
      <Handle type="source" position={Position.Right} className="!bg-purple-500 !w-2.5 !h-2.5" />
      
      <div className="w-[180px] rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 rounded-lg bg-purple-100">
              <Users className="h-4 w-4 text-purple-600" />
            </div>
            <Badge variant="outline" className={cn('text-[9px]', roleColors[party.role] || roleColors.counsel)}>
              {party.role || 'Party'}
            </Badge>
          </div>
          <h4 className="font-medium text-sm text-slate-800 truncate">{party.name || party.label}</h4>
          {party.contactEmail && (
            <p className="text-[10px] text-slate-500 truncate mt-1">{party.contactEmail}</p>
          )}
        </div>
      </div>
    </NodeWrapper>
  );
});

PartyNode.displayName = 'PartyNode';

// Export node types mapping
export const nodeTypes = {
  deal: DealNode,
  party: PartyNode,
  recipient: RecipientNode,
  document: DocumentNode,
  bankAccount: BankAccountNode,
  bank_account: BankAccountNode,
  waterfallTier: WaterfallTierNode,
  waterfall_tier: WaterfallTierNode,
  discrepancy: DiscrepancyNode,
  escrow: EscrowNode,
};
