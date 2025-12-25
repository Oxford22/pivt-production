import { ChevronDown, Building2, CheckCircle2, Clock, FileSearch, Plus, Sparkles, Database } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useDeal } from '@/contexts/DealContext';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';

interface DealSwitcherProps {
  collapsed?: boolean;
}

const statusConfig = {
  completed: { icon: CheckCircle2, label: 'Completed', color: 'text-emerald-500' },
  closing: { icon: Clock, label: 'Closing', color: 'text-amber-500' },
  signing: { icon: Clock, label: 'Signing', color: 'text-blue-500' },
  diligence: { icon: FileSearch, label: 'Due Diligence', color: 'text-blue-500' },
  drafting: { icon: FileSearch, label: 'Drafting', color: 'text-slate-500' },
  terminated: { icon: Building2, label: 'Terminated', color: 'text-red-500' },
};

export function DealSwitcher({ collapsed }: DealSwitcherProps) {
  const { demoDeals, realDeals, selectedDeal, setSelectedDeal, isLoading } = useDeal();
  const navigate = useNavigate();

  const formatConsideration = (amount: number) => {
    if (amount >= 1e9) return `$${(amount / 1e9).toFixed(1)}B`;
    if (amount >= 1e6) return `$${(amount / 1e6).toFixed(0)}M`;
    return `$${amount.toLocaleString()}`;
  };

  const getStatusConfig = (status: string) => {
    return statusConfig[status as keyof typeof statusConfig] || statusConfig.diligence;
  };

  const renderDealItem = (deal: typeof selectedDeal, showBadge = false) => {
    if (!deal) return null;
    const config = getStatusConfig(deal.status);
    const StatusIcon = config.icon;
    
    return (
      <DropdownMenuItem
        key={deal.id}
        onClick={() => setSelectedDeal(deal)}
        className={cn(
          'flex flex-col items-start py-3 cursor-pointer',
          selectedDeal?.id === deal.id && 'bg-accent'
        )}
      >
        <div className="flex items-center gap-2 w-full">
          <span className="font-medium truncate flex-1">{deal.name}</span>
          <StatusIcon className={cn('h-3.5 w-3.5', config.color)} />
          {showBadge && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
              {deal.isDemo ? 'Demo' : 'Live'}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
          <span className="font-mono tabular-nums">{formatConsideration(deal.consideration)}</span>
          <span>•</span>
          <span>{deal.totalRecipients} recipients</span>
        </div>
      </DropdownMenuItem>
    );
  };

  if (collapsed) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="w-10 h-10">
            <Building2 className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="right" className="w-80">
          <DropdownMenuItem onClick={() => navigate('/new-deal')} className="text-primary">
            <Plus className="h-4 w-4 mr-2" />
            Create New Deal
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          
          {realDeals.length > 0 && (
            <>
              <DropdownMenuLabel className="flex items-center gap-2 text-xs">
                <Database className="h-3 w-3" />
                Your Deals
              </DropdownMenuLabel>
              {realDeals.map((deal) => renderDealItem(deal, true))}
              <DropdownMenuSeparator />
            </>
          )}
          
          <DropdownMenuLabel className="flex items-center gap-2 text-xs">
            <Sparkles className="h-3 w-3" />
            Sample Deals
          </DropdownMenuLabel>
          {demoDeals.map((deal) => renderDealItem(deal))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-between h-auto py-2 px-3"
          disabled={isLoading}
        >
          <div className="flex flex-col items-start text-left">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Active Deal</span>
              {selectedDeal && !selectedDeal.isDemo && (
                <Badge variant="default" className="text-[9px] px-1 py-0 h-4 bg-emerald-500">
                  Live
                </Badge>
              )}
              {selectedDeal?.isDemo && (
                <Badge variant="secondary" className="text-[9px] px-1 py-0 h-4">
                  Demo
                </Badge>
              )}
            </div>
            <span className="font-medium text-sm truncate max-w-[160px]">
              {isLoading ? 'Loading...' : selectedDeal?.name || 'Select Deal'}
            </span>
          </div>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[300px]">
        <DropdownMenuItem onClick={() => navigate('/new-deal')} className="text-primary font-medium">
          <Plus className="h-4 w-4 mr-2" />
          Create New Deal
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        
        {realDeals.length > 0 && (
          <>
            <DropdownMenuLabel className="flex items-center gap-2 text-xs text-muted-foreground">
              <Database className="h-3 w-3" />
              Your Deals ({realDeals.length})
            </DropdownMenuLabel>
            {realDeals.map((deal) => renderDealItem(deal, true))}
            <DropdownMenuSeparator />
          </>
        )}
        
        <DropdownMenuLabel className="flex items-center gap-2 text-xs text-muted-foreground">
          <Sparkles className="h-3 w-3" />
          Sample Deals ({demoDeals.length})
        </DropdownMenuLabel>
        {demoDeals.map((deal) => renderDealItem(deal))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
