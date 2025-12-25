import { NavLink } from 'react-router-dom';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface NavigationItemProps {
  label: string;
  icon: LucideIcon;
  path: string;
  collapsed?: boolean;
  badge?: string;
}

export function NavigationItem({
  label,
  icon: Icon,
  path,
  collapsed,
  badge,
}: NavigationItemProps) {
  const content = (
    <NavLink
      to={path}
      end={path === '/'}
      className={({ isActive }) =>
        cn(
          'flex items-center rounded-md transition-all duration-200 group relative',
          'hover:bg-accent/5',
          isActive && 'bg-accent/15',
          collapsed ? 'flex-col gap-1 px-2 py-2' : 'gap-3 px-3 py-2'
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={cn(
              'h-4 w-4 shrink-0 transition-colors',
              isActive ? 'text-accent' : 'text-muted-foreground group-hover:text-foreground'
            )}
          />
          {collapsed ? (
            <span
              className={cn(
                'text-[10px] truncate max-w-[60px] text-center transition-colors',
                isActive ? 'text-foreground font-medium' : 'text-muted-foreground group-hover:text-foreground'
              )}
            >
              {label}
            </span>
          ) : (
            <>
              <span
                className={cn(
                  'text-sm transition-colors',
                  isActive ? 'text-foreground font-medium' : 'text-muted-foreground group-hover:text-foreground'
                )}
              >
                {label}
              </span>
              {badge && (
                <span className="ml-auto text-xs bg-accent/20 text-accent px-1.5 py-0.5 rounded">
                  {badge}
                </span>
              )}
            </>
          )}
        </>
      )}
    </NavLink>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{content}</TooltipTrigger>
        <TooltipContent side="right">{label}</TooltipContent>
      </Tooltip>
    );
  }

  return content;
}
