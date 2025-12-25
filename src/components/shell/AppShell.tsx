import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { AppHeader } from './AppHeader';
import { AppSidebarV2 } from './AppSidebarV2';
import { CommandPalette } from './CommandPalette';
import { NewtonFloatingPanel } from './NewtonFloatingPanel';
import { DemoBanner, DemoTourOverlay } from '@/components/demo';
import { useAppMode } from '@/contexts/AppModeContext';
import { modeAccentColors } from '@/lib/navigation';

export function AppShell() {
  const [commandOpen, setCommandOpen] = useState(false);
  const { appMode } = useAppMode();

  // Update CSS accent variable based on mode
  useEffect(() => {
    document.documentElement.style.setProperty(
      '--accent',
      modeAccentColors[appMode]
    );
    document.documentElement.style.setProperty(
      '--ring',
      modeAccentColors[appMode]
    );
  }, [appMode]);

  return (
    <div className="flex min-h-screen w-full bg-background">
      <AppSidebarV2 />
      
      <div className="flex-1 flex flex-col min-w-0">
        <DemoBanner />
        <AppHeader onCommandPaletteOpen={() => setCommandOpen(true)} />
        
        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
      <NewtonFloatingPanel />
      <DemoTourOverlay />
    </div>
  );
}
