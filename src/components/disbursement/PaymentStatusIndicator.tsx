import { PaymentStatus } from '@/lib/disbursement';
import { Badge } from '@/components/ui/badge';
import { 
  Clock, 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Send
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface PaymentStatusIndicatorProps {
  status: PaymentStatus;
  animated?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const statusConfig: Record<PaymentStatus, {
  label: string;
  icon: React.ElementType;
  className: string;
  animate?: boolean;
}> = {
  pending: {
    label: 'Pending',
    icon: Clock,
    className: 'bg-muted text-muted-foreground border-border'
  },
  initiated: {
    label: 'Initiated',
    icon: Send,
    className: 'bg-blue-500/20 text-blue-400 border-blue-500/30'
  },
  processing: {
    label: 'Processing',
    icon: Loader2,
    className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    animate: true
  },
  completed: {
    label: 'Completed',
    icon: CheckCircle2,
    className: 'bg-green-500/20 text-green-400 border-green-500/30'
  },
  failed: {
    label: 'Failed',
    icon: XCircle,
    className: 'bg-destructive/20 text-destructive border-destructive/30'
  },
  cancelled: {
    label: 'Cancelled',
    icon: AlertCircle,
    className: 'bg-muted text-muted-foreground border-border'
  }
};

const sizeClasses = {
  sm: 'text-xs px-2 py-0.5',
  md: 'text-sm px-2.5 py-1',
  lg: 'text-base px-3 py-1.5'
};

const iconSizes = {
  sm: 'h-3 w-3',
  md: 'h-3.5 w-3.5',
  lg: 'h-4 w-4'
};

export function PaymentStatusIndicator({ 
  status, 
  animated = true, 
  size = 'md' 
}: PaymentStatusIndicatorProps) {
  const config = statusConfig[status];
  const Icon = config.icon;
  const shouldAnimate = animated && config.animate;

  return (
    <Badge 
      variant="outline" 
      className={cn(config.className, sizeClasses[size], 'gap-1.5 font-medium')}
    >
      <Icon className={cn(iconSizes[size], shouldAnimate && 'animate-spin')} />
      {config.label}
    </Badge>
  );
}
