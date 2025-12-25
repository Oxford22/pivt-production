import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Shield,
  ArrowRightLeft,
  Calculator,
  Phone,
  FileText,
  Building,
  Users,
  CreditCard,
  Sparkles,
} from 'lucide-react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [open, onOpenChange]);

  const handleSelect = (path: string) => {
    navigate(path);
    onOpenChange(false);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search loans, borrowers, LPs, or run actions..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        
        <CommandGroup heading="Navigation">
          <CommandItem onSelect={() => handleSelect('/')}>
            <LayoutDashboard className="mr-2 h-4 w-4" />
            <span>Go to Dashboard</span>
            <CommandShortcut>⌘D</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => handleSelect('/operations/credit/covenants')}>
            <Shield className="mr-2 h-4 w-4" />
            <span>Go to Covenant Monitor</span>
            <CommandShortcut>⌘M</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => handleSelect('/operations/credit')}>
            <ArrowRightLeft className="mr-2 h-4 w-4" />
            <span>Go to Drawdowns</span>
          </CommandItem>
          <CommandItem onSelect={() => handleSelect('/newton')}>
            <Sparkles className="mr-2 h-4 w-4" />
            <span>Go to NEWTON AI</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Search">
          <CommandItem>
            <Building className="mr-2 h-4 w-4" />
            <span>Borrower: TechFlow Industries</span>
          </CommandItem>
          <CommandItem>
            <Users className="mr-2 h-4 w-4" />
            <span>LP: CalPERS</span>
          </CommandItem>
          <CommandItem>
            <CreditCard className="mr-2 h-4 w-4" />
            <span>Facility: Term Loan A</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Actions">
          <CommandItem>
            <Calculator className="mr-2 h-4 w-4" />
            <span>Run Waterfall Calculation</span>
            <CommandShortcut>⌘W</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => handleSelect('/operations/treasury')}>
            <Phone className="mr-2 h-4 w-4" />
            <span>Create Capital Call</span>
            <CommandShortcut>⌘C</CommandShortcut>
          </CommandItem>
          <CommandItem>
            <FileText className="mr-2 h-4 w-4" />
            <span>Generate Waiver Letter</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
