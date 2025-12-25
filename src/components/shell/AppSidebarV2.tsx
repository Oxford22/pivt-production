import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PanelLeftClose, PanelLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { useAppMode } from '@/contexts/AppModeContext';
import { navigationByMode } from '@/lib/navigation';
import { DealSwitcher } from './DealSwitcher';
import { NavigationItem } from './NavigationItem';
import { SystemStatus } from './SystemStatus';
import { cn } from '@/lib/utils';

export function AppSidebarV2() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const { appMode } = useAppMode();

  const navItems = navigationByMode[appMode];

  return (
    <TooltipProvider delayDuration={0}>
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 80 : 256 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className={cn(
          'h-screen flex flex-col bg-sidebar border-r border-sidebar-border shrink-0',
          'sticky top-0'
        )}
      >
        {/* Header with Logo */}
        <div className={cn(
          'flex items-center h-14 border-b border-sidebar-border px-3',
          collapsed ? 'justify-center' : 'justify-between'
        )}>
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-accent flex items-center justify-center">
              <span className="text-accent-foreground font-bold text-sm">P</span>
            </div>
            {!collapsed && (
              <span className="font-semibold text-lg tracking-tight">PIVT</span>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(!collapsed)}
            className="h-8 w-8"
          >
            {collapsed ? (
              <PanelLeft className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Deal Switcher */}
        <div className={cn('p-3', collapsed && 'flex justify-center')}>
          <DealSwitcher collapsed={collapsed} />
        </div>


        {/* Navigation */}
        <nav className="flex-1 px-2 py-2 space-y-1 overflow-y-auto">
          {navItems.map((item, index) => (
            <NavigationItem
              key={`${item.path}-${item.label}-${index}`}
              label={item.label}
              icon={item.icon}
              path={item.path}
              collapsed={collapsed}
              badge={item.badge}
            />
          ))}
        </nav>

        {/* System Status */}
        <SystemStatus collapsed={collapsed} />
      </motion.aside>
    </TooltipProvider>
  );
}
