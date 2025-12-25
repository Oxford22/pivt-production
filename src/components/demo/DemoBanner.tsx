import { AlertTriangle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDemo } from '@/contexts/DemoContext';
import { Button } from '@/components/ui/button';

export function DemoBanner() {
  const { isDemoMode, setDemoMode } = useDemo();

  return (
    <AnimatePresence>
      {isDemoMode && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="bg-amber-500/10 border-b border-amber-500/30 overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-2">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <span className="text-sm font-medium text-amber-600 dark:text-amber-400">
                DEMO MODE
              </span>
              <span className="text-sm text-muted-foreground">
                Exploring sample M&A transactions
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDemoMode(false)}
              className="h-7 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3 w-3 mr-1" />
              Exit Demo
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
