import { useDemo } from '@/contexts/DemoContext';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
export function DemoModeToggle() {
  const {
    isDemoMode,
    setDemoMode
  } = useDemo();
  return <Tooltip>
      <TooltipTrigger asChild>
        
      </TooltipTrigger>
      <TooltipContent side="bottom">
        <p>Toggle demo mode with simulated data</p>
      </TooltipContent>
    </Tooltip>;
}