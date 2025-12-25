import React from 'react';
import { motion } from 'framer-motion';
import { Node } from '@xyflow/react';
import { cn } from '@/lib/utils';
import { 
  X, ChevronRight, Expand, Flag, MessageSquare, 
  ExternalLink, History, AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

interface ObjectDetailPanelProps {
  node: Node;
  onClose: () => void;
  onExpandNeighbors?: () => void;
}

export const ObjectDetailPanel: React.FC<ObjectDetailPanelProps> = ({
  node,
  onClose,
  onExpandNeighbors,
}) => {
  const data = node.data as Record<string, any>;
  
  // Get icon based on node type
  const getTypeLabel = (type: string | undefined) => {
    const labels: Record<string, { label: string; color: string }> = {
      targetCompany: { label: 'Target Company', color: 'text-blue-400' },
      investor: { label: 'Investor', color: 'text-violet-400' },
      founder: { label: 'Founder', color: 'text-emerald-400' },
      riskAlert: { label: 'Risk Alert', color: 'text-red-400' },
      borrower: { label: 'Borrower', color: 'text-orange-400' },
      facility: { label: 'Facility', color: 'text-blue-400' },
      collateral: { label: 'Collateral', color: 'text-amber-400' },
      covenant: { label: 'Covenant', color: 'text-cyan-400' },
      fund: { label: 'Fund', color: 'text-emerald-400' },
      lp: { label: 'Limited Partner', color: 'text-violet-400' },
      capitalCall: { label: 'Capital Call', color: 'text-cyan-400' },
      bankAccount: { label: 'Bank Account', color: 'text-slate-400' },
    };
    return labels[type || ''] || { label: 'Object', color: 'text-slate-400' };
  };

  const typeInfo = getTypeLabel(node.type);

  // Filter out internal React Flow properties
  const displayData = Object.entries(data).filter(
    ([key]) => !['label', 'sourcePosition', 'targetPosition'].includes(key)
  );

  return (
    <motion.div
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      className={cn(
        "fixed right-0 top-0 h-full w-[380px]",
        "bg-slate-900/95 backdrop-blur-xl",
        "border-l border-slate-700/50",
        "shadow-2xl shadow-black/50",
        "z-50 flex flex-col"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-700/50">
        <div className="flex items-center gap-3">
          <span className={cn("text-xs font-mono uppercase", typeInfo.color)}>
            {typeInfo.label}
          </span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="h-8 w-8 text-slate-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Object Name */}
      <div className="p-4 border-b border-slate-700/50">
        <h2 className="text-xl font-semibold text-white">
          {data.name || data.type || data.metric || 'Unnamed Object'}
        </h2>
        <p className="text-sm text-slate-400 mt-1">ID: {node.id}</p>
      </div>

      {/* Quick Actions */}
      <div className="flex items-center gap-2 p-4 border-b border-slate-700/50">
        <Button
          variant="outline"
          size="sm"
          onClick={onExpandNeighbors}
          className="flex-1 bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
        >
          <Expand className="h-3.5 w-3.5 mr-1.5" />
          Expand
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="flex-1 bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
        >
          <Flag className="h-3.5 w-3.5 mr-1.5" />
          Flag
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="flex-1 bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
        >
          <MessageSquare className="h-3.5 w-3.5 mr-1.5" />
          Ask Newton
        </Button>
      </div>

      {/* Properties */}
      <div className="flex-1 overflow-y-auto p-4">
        <h3 className="text-[10px] font-mono uppercase text-slate-500 mb-3">
          Properties
        </h3>
        <div className="space-y-3">
          {displayData.map(([key, value]) => (
            <div key={key} className="flex items-start justify-between">
              <span className="text-sm text-slate-400 capitalize">
                {key.replace(/([A-Z])/g, ' $1').trim()}
              </span>
              <span className={cn(
                "text-sm font-medium text-right max-w-[200px] truncate",
                key === 'risk' && value === 'High' ? 'text-red-400' :
                key === 'risk' && value === 'Medium' ? 'text-amber-400' :
                key === 'risk' && value === 'Low' ? 'text-emerald-400' :
                key === 'breached' && value === true ? 'text-red-400' :
                key === 'status' && value === 'Overdue' ? 'text-red-400' :
                key === 'status' && value === 'Funded' ? 'text-emerald-400' :
                'text-white'
              )}>
                {typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)}
              </span>
            </div>
          ))}
        </div>

        <Separator className="my-4 bg-slate-700/50" />

        {/* Related Objects */}
        <h3 className="text-[10px] font-mono uppercase text-slate-500 mb-3">
          Related Objects
        </h3>
        <div className="space-y-2">
          {/* Placeholder for related objects */}
          <button className="w-full flex items-center justify-between p-2 rounded-lg bg-slate-800/50 hover:bg-slate-700/50 transition-colors">
            <span className="text-sm text-slate-300">View connections →</span>
            <ChevronRight className="h-4 w-4 text-slate-500" />
          </button>
        </div>

        <Separator className="my-4 bg-slate-700/50" />

        {/* Audit History */}
        <h3 className="text-[10px] font-mono uppercase text-slate-500 mb-3">
          <History className="h-3 w-3 inline mr-1" />
          Audit History
        </h3>
        <div className="space-y-2 text-sm text-slate-400">
          <div className="flex items-center justify-between">
            <span>Created</span>
            <span className="text-slate-500">Dec 10, 2025</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Last Modified</span>
            <span className="text-slate-500">Dec 14, 2025</span>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="p-4 border-t border-slate-700/50">
        <Button
          variant="outline"
          className="w-full bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
        >
          <ExternalLink className="h-4 w-4 mr-2" />
          Open Full View
        </Button>
      </div>
    </motion.div>
  );
};

export default ObjectDetailPanel;
