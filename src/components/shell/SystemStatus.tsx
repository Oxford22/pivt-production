import { User } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

interface SystemStatusProps {
  collapsed?: boolean;
}

export function SystemStatus({ collapsed }: SystemStatusProps) {
  const isOnline = true; // Mock status

  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-2 py-3">
        <Avatar className="h-8 w-8">
          <AvatarFallback className="bg-accent/10 text-accent text-xs">
            JD
          </AvatarFallback>
        </Avatar>
        <div className={cn(
          'h-2 w-2 rounded-full',
          isOnline ? 'bg-verified-green' : 'bg-destructive'
        )} />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 px-3 py-3 border-t border-border">
      <Avatar className="h-8 w-8">
        <AvatarFallback className="bg-accent/10 text-accent text-xs">
          JD
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">John Doe</p>
        <div className="flex items-center gap-1.5">
          <div className={cn(
            'h-1.5 w-1.5 rounded-full',
            isOnline ? 'bg-verified-green' : 'bg-destructive'
          )} />
          <span className="text-xs text-muted-foreground">
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </div>
      </div>
    </div>
  );
}
