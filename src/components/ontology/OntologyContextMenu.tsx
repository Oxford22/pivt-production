import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Node } from '@xyflow/react';
import { cn } from '@/lib/utils';
import { 
  Eye, Expand, Route, Target, Flag, MessageSquare, 
  Table, AlertTriangle, Sparkles
} from 'lucide-react';

interface OntologyContextMenuProps {
  x: number;
  y: number;
  node: Node;
  onClose: () => void;
  onViewDetails: () => void;
  onExpandNeighbors: () => void;
  onViewInTable?: () => void;
  onTracePath?: () => void;
  onShowImpact?: () => void;
  onFlagForReview?: () => void;
  onAskNewton?: () => void;
}

interface MenuItem {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  variant?: 'default' | 'warning' | 'danger';
  divider?: boolean;
}

export const OntologyContextMenu: React.FC<OntologyContextMenuProps> = ({
  x,
  y,
  node,
  onClose,
  onViewDetails,
  onExpandNeighbors,
  onViewInTable,
  onTracePath,
  onShowImpact,
  onFlagForReview,
  onAskNewton,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as HTMLElement)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const menuItems: MenuItem[] = [
    {
      icon: <Eye className="h-4 w-4" />,
      label: 'View Details',
      onClick: onViewDetails,
    },
    {
      icon: <Table className="h-4 w-4" />,
      label: 'View in Table',
      onClick: onViewInTable || (() => {}),
    },
    {
      icon: <Expand className="h-4 w-4" />,
      label: 'Expand Neighbors',
      onClick: onExpandNeighbors,
      divider: true,
    },
    {
      icon: <Route className="h-4 w-4" />,
      label: 'Trace Path To...',
      onClick: onTracePath || (() => {}),
    },
    {
      icon: <Target className="h-4 w-4" />,
      label: 'Show Impact Analysis',
      onClick: onShowImpact || (() => {}),
      divider: true,
    },
    {
      icon: <Sparkles className="h-4 w-4" />,
      label: 'Ask Newton About This',
      onClick: onAskNewton || (() => {}),
    },
    {
      icon: <Flag className="h-4 w-4" />,
      label: 'Flag for Review',
      onClick: onFlagForReview || (() => {}),
      variant: 'warning',
    },
  ];

  // Adjust position to stay within viewport
  const adjustedX = Math.min(x, window.innerWidth - 220);
  const adjustedY = Math.min(y, window.innerHeight - 300);

  return (
    <motion.div
      ref={menuRef}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.1 }}
      style={{ left: adjustedX, top: adjustedY }}
      className={cn(
        "fixed z-50 w-[200px]",
        "bg-slate-900/95 backdrop-blur-xl",
        "border border-slate-700/50 rounded-xl",
        "shadow-2xl shadow-black/50",
        "py-1 overflow-hidden"
      )}
    >
      {/* Header */}
      <div className="px-3 py-2 border-b border-slate-700/50">
        <p className="text-xs font-mono text-slate-500 truncate">
          {(node.data as any)?.name || node.id}
        </p>
      </div>

      {/* Menu Items */}
      <div className="py-1">
        {menuItems.map((item, index) => (
          <React.Fragment key={index}>
            <button
              onClick={item.onClick}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2",
                "text-sm text-left transition-colors",
                item.variant === 'warning' 
                  ? "text-amber-400 hover:bg-amber-500/10" 
                  : item.variant === 'danger'
                  ? "text-red-400 hover:bg-red-500/10"
                  : "text-slate-300 hover:bg-slate-700/50"
              )}
            >
              {item.icon}
              {item.label}
            </button>
            {item.divider && (
              <div className="my-1 border-t border-slate-700/50" />
            )}
          </React.Fragment>
        ))}
      </div>
    </motion.div>
  );
};

export default OntologyContextMenu;
