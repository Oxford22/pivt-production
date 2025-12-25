import { useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Route,
  Zap,
  MessageSquare,
  Flag,
  Eye,
  Edit3,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  Copy,
  ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface NodeContextMenuProps {
  isOpen: boolean;
  position: { x: number; y: number };
  nodeId: string;
  nodeType: string;
  nodeLabel: string;
  onClose: () => void;
  onTraceUpstream: (nodeId: string) => void;
  onTraceDownstream: (nodeId: string) => void;
  onTraceFullPath: (nodeId: string) => void;
  onShowImpact: (nodeId: string) => void;
  onAskNewton: (nodeId: string, label: string) => void;
  onFlagForReview: (nodeId: string) => void;
  onViewDetails: (nodeId: string) => void;
}

interface MenuItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  shortcut?: string;
  onClick: () => void;
  variant?: 'default' | 'danger';
  dividerAfter?: boolean;
}

export function NodeContextMenu({
  isOpen,
  position,
  nodeId,
  nodeType,
  nodeLabel,
  onClose,
  onTraceUpstream,
  onTraceDownstream,
  onTraceFullPath,
  onShowImpact,
  onAskNewton,
  onFlagForReview,
  onViewDetails,
}: NodeContextMenuProps) {
  const handleItemClick = useCallback((action: () => void) => {
    action();
    onClose();
  }, [onClose]);

  const menuItems: MenuItem[] = [
    {
      id: 'view-details',
      label: 'View Details',
      icon: <Eye className="h-3.5 w-3.5" />,
      shortcut: 'Enter',
      onClick: () => handleItemClick(() => onViewDetails(nodeId)),
    },
    {
      id: 'trace-sources',
      label: 'Trace to Sources',
      icon: <ArrowUpRight className="h-3.5 w-3.5 text-cyan-600" />,
      onClick: () => handleItemClick(() => onTraceUpstream(nodeId)),
    },
    {
      id: 'trace-dependents',
      label: 'Trace Dependents',
      icon: <ArrowDownRight className="h-3.5 w-3.5 text-emerald-600" />,
      onClick: () => handleItemClick(() => onTraceDownstream(nodeId)),
    },
    {
      id: 'trace-full',
      label: 'Trace Full Path',
      icon: <Route className="h-3.5 w-3.5 text-blue-600" />,
      shortcut: 'T',
      onClick: () => handleItemClick(() => onTraceFullPath(nodeId)),
      dividerAfter: true,
    },
    {
      id: 'impact-analysis',
      label: 'Show Impact Analysis',
      icon: <Zap className="h-3.5 w-3.5 text-amber-500" />,
      shortcut: 'I',
      onClick: () => handleItemClick(() => onShowImpact(nodeId)),
    },
    {
      id: 'ask-newton',
      label: 'Ask Newton About This',
      icon: <MessageSquare className="h-3.5 w-3.5 text-purple-500" />,
      shortcut: 'N',
      onClick: () => handleItemClick(() => onAskNewton(nodeId, nodeLabel)),
      dividerAfter: true,
    },
    {
      id: 'flag-review',
      label: 'Flag for Review',
      icon: <Flag className="h-3.5 w-3.5 text-orange-500" />,
      shortcut: 'F',
      onClick: () => handleItemClick(() => onFlagForReview(nodeId)),
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-[100]" 
            onClick={onClose}
            onContextMenu={(e) => {
              e.preventDefault();
              onClose();
            }}
          />
          
          {/* Menu */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -5 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -5 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="fixed z-[101] w-56 bg-white rounded-xl border border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden"
            style={{
              left: position.x,
              top: position.y,
            }}
          >
            {/* Header */}
            <div className="px-3 py-2 border-b border-slate-100 bg-slate-50/50">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                {nodeType.replace(/_/g, ' ')}
              </p>
              <p className="text-sm font-medium text-slate-900 truncate">{nodeLabel}</p>
            </div>
            
            {/* Menu Items */}
            <div className="py-1">
              {menuItems.map((item) => (
                <div key={item.id}>
                  <button
                    onClick={item.onClick}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2 text-left transition-colors',
                      'hover:bg-slate-50 focus:bg-slate-50 focus:outline-none',
                      item.variant === 'danger' && 'text-red-600 hover:bg-red-50'
                    )}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span className="flex-1 text-sm text-slate-700">{item.label}</span>
                    {item.shortcut && (
                      <kbd className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded font-mono">
                        {item.shortcut}
                      </kbd>
                    )}
                  </button>
                  {item.dividerAfter && <div className="my-1 border-t border-slate-100" />}
                </div>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
