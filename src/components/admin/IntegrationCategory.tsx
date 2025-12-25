import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { IntegrationCard, Integration } from './IntegrationCard';

interface IntegrationCategoryProps {
  title: string;
  description: string;
  integrations: Integration[];
  defaultOpen?: boolean;
  onConfigure: (integration: Integration) => void;
  onSync?: (integration: Integration) => void;
  onBrowse?: (integration: Integration) => void;
}

export function IntegrationCategory({
  title,
  description,
  integrations,
  defaultOpen = true,
  onConfigure,
  onSync,
  onBrowse,
}: IntegrationCategoryProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const connectedCount = integrations.filter(i => i.status === 'connected').length;

  return (
    <div className="border border-slate-800 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-slate-900/50 hover:bg-slate-900 transition-colors"
      >
        <div className="flex items-center gap-3">
          <h2 className="text-white font-medium">{title}</h2>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
            {connectedCount}/{integrations.length} connected
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">{description}</span>
          <ChevronDown 
            className={cn(
              "w-4 h-4 text-slate-500 transition-transform",
              isOpen && "rotate-180"
            )} 
          />
        </div>
      </button>

      {/* Content */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-950/50">
              {integrations.map((integration) => (
                <IntegrationCard
                  key={integration.id}
                  integration={integration}
                  onConfigure={onConfigure}
                  onSync={onSync}
                  onBrowse={onBrowse}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
