import { Bell, Command, Sparkles } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { DemoModeToggle } from '@/components/demo';
import { AluminumSegmentedControl } from '@/components/AluminumSegmentedControl';
interface AppHeaderProps {
  onCommandPaletteOpen: () => void;
}
export function AppHeader({
  onCommandPaletteOpen
}: AppHeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();

  // Generate breadcrumb from pathname
  const getBreadcrumb = () => {
    const paths = location.pathname.split('/').filter(Boolean);
    if (paths.length === 0) return ['Dashboard'];
    return paths.map(p => p.charAt(0).toUpperCase() + p.slice(1).replace(/-/g, ' '));
  };
  const breadcrumb = getBreadcrumb();
  return <header className="h-14 border-b border-border bg-background/80 backdrop-blur-sm px-4 sticky top-0 z-40 grid grid-cols-[1fr_auto_1fr] items-center">
      {/* Left: Breadcrumb */}
      <div className="flex items-center gap-2 text-sm min-w-0">
        <span className="font-semibold text-foreground">PIVT</span>
        {breadcrumb.map((item, i) => <span key={i} className="flex items-center gap-2 min-w-0">
            <span className="text-muted-foreground">/</span>
            <span className={i === breadcrumb.length - 1 ? 'text-foreground' : 'text-muted-foreground'}>
              {item}
            </span>
          </span>)}
      </div>

      {/* Center: Mode Toggle */}
      <div className="justify-self-center">
        <AluminumSegmentedControl />
      </div>

      {/* Right: Actions */}
      <div className="items-center gap-3 justify-self-end flex flex-row">
        <Button size="sm" onClick={() => navigate('/trial')} className="gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs h-7 px-2.5">
          <Sparkles className="h-3 w-3" />
          Trial
        </Button>
        <div className="h-4 w-px bg-border" />
        <DemoModeToggle />
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-4 w-4" />
          <span className="absolute top-1 right-1 h-2 w-2 bg-destructive rounded-full" />
        </Button>
        
      </div>
    </header>;
}