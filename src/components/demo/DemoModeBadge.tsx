/**
 * Demo Mode Badge Component
 * 
 * Shows "Demo Mode" badge in header when in demo mode.
 * Includes tooltip explaining demo mode limitations.
 */

import React from 'react';
import { RefreshCw, Loader2, Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useDemoMode } from '@/lib/demo/demoMode';

export const DemoModeBadge: React.FC = () => {
  const { isDemo, isResetting, resetDemo } = useDemoMode();

  if (!isDemo) return null;

  return (
    <div className="flex items-center gap-2">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge 
              variant="outline" 
              className="border-amber-500/50 text-amber-400 bg-amber-500/10 cursor-help"
            >
              <Info className="w-3 h-3 mr-1" />
              Demo Mode
            </Badge>
          </TooltipTrigger>
          <TooltipContent 
            side="bottom" 
            className="bg-slate-800 border-slate-700 text-slate-300 max-w-xs"
          >
            <p className="text-sm">
              You are viewing demo data. Changes will not affect real deals.
              Some features are simulated.
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => resetDemo()}
        disabled={isResetting}
        className="text-slate-400 hover:text-white hover:bg-slate-800 h-7 px-2"
      >
        {isResetting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <RefreshCw className="w-3.5 h-3.5" />
        )}
        <span className="ml-1.5 text-xs">Reset</span>
      </Button>
    </div>
  );
};

export default DemoModeBadge;
