import type { ElementType } from 'react';
import { motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { Briefcase, Wallet, Settings, Building2 } from 'lucide-react';

import { useAppMode, AppMode } from '@/contexts/AppModeContext';
import { navigationByMode } from '@/lib/navigation';
import { cn } from '@/lib/utils';

const segments: {
  value: AppMode;
  label: string;
  icon: ElementType;
}[] = [
  { value: 'manda', label: 'M&A', icon: Briefcase },
  { value: 'credit', label: 'Credit', icon: Building2 },
  { value: 'treasury', label: 'Treasury', icon: Wallet },
  { value: 'admin', label: 'Admin', icon: Settings },
];

export function AluminumSegmentedControl() {
  const { appMode, setAppMode } = useAppMode();
  const navigate = useNavigate();
  const location = useLocation();

  const handleModeChange = (mode: AppMode) => {
    console.log('[PIVT] Switching to:', mode);
    setAppMode(mode);

    const targetPath = navigationByMode[mode]?.[0]?.path ?? '/';
    if (location.pathname !== targetPath) {
      navigate(targetPath);
    }
  };

  return (
    <div className="px-3 py-3">
      <div className="flex h-10 items-center gap-1 rounded-lg bg-muted p-1">
        {segments.map((segment) => {
          const Icon = segment.icon;
          const isActive = appMode === segment.value;

          return (
            <button
              key={segment.value}
              type="button"
              onClick={() => handleModeChange(segment.value)}
              className={cn(
                'relative flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-all',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background',
                isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="app-mode-pill"
                  className="pointer-events-none absolute inset-0 rounded-md bg-background shadow-sm"
                  transition={{ type: 'spring', stiffness: 400, damping: 35 }}
                />
              )}

              <span className="relative z-10 flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{segment.label}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
