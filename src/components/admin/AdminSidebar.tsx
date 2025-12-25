import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Plug,
  Key,
  Webhook,
  ScrollText,
  Settings,
  ArrowLeft,
  PanelLeftClose,
  PanelLeft,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/admin' },
  { label: 'Integrations', icon: Plug, path: '/admin/integrations' },
  { label: 'API Keys', icon: Key, path: '/admin/api-keys' },
  { label: 'Webhooks', icon: Webhook, path: '/admin/webhooks' },
  { label: 'Logs', icon: ScrollText, path: '/admin/logs' },
  { label: 'Settings', icon: Settings, path: '/admin/settings' },
];

export function AdminSidebar() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const isActive = (path: string) => {
    if (path === '/admin') {
      return location.pathname === '/admin';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          'h-screen flex flex-col bg-sidebar border-r border-sidebar-border shrink-0 sticky top-0 transition-all duration-200',
          collapsed ? 'w-20' : 'w-64'
        )}
      >
        {/* Header */}
        <div className={cn(
          'flex items-center h-14 border-b border-sidebar-border px-3',
          collapsed ? 'justify-center' : 'justify-between'
        )}>
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-accent flex items-center justify-center">
              <span className="text-accent-foreground font-bold text-sm">P</span>
            </div>
            {!collapsed && (
              <div>
                <span className="font-semibold text-sm">PIVT Admin</span>
              </div>
            )}
          </div>
          {!collapsed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(true)}
              className="h-8 w-8"
            >
              <PanelLeftClose className="h-4 w-4" />
            </Button>
          )}
          {collapsed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(false)}
              className="h-8 w-8 absolute right-2"
            >
              <PanelLeft className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const active = isActive(item.path);
            const linkContent = (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                  collapsed && 'justify-center px-2',
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                <div className={cn(
                  "p-1.5 rounded-md",
                  active ? "bg-primary/10" : "bg-transparent"
                )}>
                  <item.icon className="w-4 h-4" />
                </div>
                {!collapsed && item.label}
              </Link>
            );

            if (collapsed) {
              return (
                <Tooltip key={item.path}>
                  <TooltipTrigger asChild>
                    {linkContent}
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    {item.label}
                  </TooltipContent>
                </Tooltip>
              );
            }

            return linkContent;
          })}
        </nav>

        {/* Back to App */}
        <div className="p-3 border-t border-sidebar-border">
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                to="/"
                className={cn(
                  "flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted",
                  collapsed && 'justify-center px-2'
                )}
              >
                <ArrowLeft className="w-4 h-4" />
                {!collapsed && 'Back to App'}
              </Link>
            </TooltipTrigger>
            {collapsed && (
              <TooltipContent side="right">
                Back to App
              </TooltipContent>
            )}
          </Tooltip>
        </div>
      </aside>
    </TooltipProvider>
  );
}
