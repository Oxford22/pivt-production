// /src/components/layout/AppHeader.tsx
// Application header with prominent upload button

import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Upload, Bell, Settings, User, Menu, X, 
  LayoutDashboard, CreditCard, Wallet, FileText,
  AlertCircle, BarChart3, ChevronDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { GlobalUploadButton } from '@/components/upload/GlobalUploadButton';
import { UploadPreview } from '@/components/upload/UploadPreview';
import { DemoModeBadge } from '@/components/demo/DemoModeBadge';
import { cn } from '@/lib/utils';
import type { ParsedExcelResult } from '@/lib/parsers/excelParser';
import type { ParsedPDFResult } from '@/lib/parsers/pdfParser';

// ============================================================================
// TYPES
// ============================================================================

interface AppHeaderProps {
  className?: string;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
  children?: NavItem[];
}

// ============================================================================
// NAVIGATION CONFIG
// ============================================================================

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/platform',
    icon: LayoutDashboard,
  },
  {
    label: 'M&A',
    href: '/demo/live',
    icon: FileText,
    children: [
      { label: 'Live Demo', href: '/demo/live', icon: FileText },
      { label: 'Realtime', href: '/demo/realtime', icon: FileText },
      { label: 'Dashboard', href: '/demo/dashboard', icon: LayoutDashboard },
    ]
  },
  {
    label: 'Credit',
    href: '/credit/dashboard',
    icon: CreditCard,
    children: [
      { label: 'Dashboard', href: '/credit/dashboard', icon: LayoutDashboard },
      { label: 'Analytics', href: '/credit/analytics', icon: BarChart3 },
      { label: 'Import Data', href: '/credit/import', icon: Upload },
    ]
  },
  {
    label: 'Treasury',
    href: '/treasury/lp-portal',
    icon: Wallet,
    children: [
      { label: 'LP Portal', href: '/treasury/lp-portal', icon: User },
      { label: 'Analytics', href: '/treasury/analytics', icon: BarChart3 },
      { label: 'Import Data', href: '/treasury/import', icon: Upload },
    ]
  },
  {
    label: 'Alerts',
    href: '/alerts',
    icon: AlertCircle,
    badge: '3',
  },
  {
    label: 'Reports',
    href: '/reports',
    icon: BarChart3,
  },
];

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function AppHeader({ className }: AppHeaderProps) {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [parseResult, setParseResult] = useState<ParsedExcelResult | ParsedPDFResult | null>(null);
  
  const handleFilesParsed = (results: (ParsedExcelResult | ParsedPDFResult)[]) => {
    if (results.length > 0) {
      setParseResult(results[0]);
      setUploadDialogOpen(true);
    }
  };
  
  const handleConfirmImport = (mappings: any[]) => {
    console.log('Import confirmed with mappings:', mappings);
    // TODO: Process the import
    setUploadDialogOpen(false);
    setParseResult(null);
  };
  
  const handleCancelImport = () => {
    setUploadDialogOpen(false);
    setParseResult(null);
  };
  
  const isActive = (href: string) => {
    return location.pathname === href || location.pathname.startsWith(href + '/');
  };
  
  return (
    <>
      <header className={cn(
        'sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60',
        className
      )}>
        <div className="container flex h-16 items-center justify-between px-4">
          {/* Logo */}
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center">
                <span className="text-white font-bold text-sm">P</span>
              </div>
              <span className="font-bold text-xl hidden sm:inline">PIVT</span>
            </Link>
            
            {/* Demo Mode Badge */}
            <DemoModeBadge />
          </div>
          
          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              item.children ? (
                <DropdownMenu key={item.label}>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="ghost" 
                      className={cn(
                        'gap-1',
                        isActive(item.href) && 'bg-muted'
                      )}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                      <ChevronDown className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    {item.children.map((child) => (
                      <DropdownMenuItem key={child.href} asChild>
                        <Link to={child.href} className="flex items-center gap-2">
                          <child.icon className="h-4 w-4" />
                          {child.label}
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button
                  key={item.label}
                  variant="ghost"
                  asChild
                  className={cn(isActive(item.href) && 'bg-muted')}
                >
                  <Link to={item.href} className="flex items-center gap-2">
                    <item.icon className="h-4 w-4" />
                    {item.label}
                    {item.badge && (
                      <Badge variant="destructive" className="h-5 px-1.5 text-xs">
                        {item.badge}
                      </Badge>
                    )}
                  </Link>
                </Button>
              )
            ))}
          </nav>
          
          {/* Right Side Actions */}
          <div className="flex items-center gap-2">
            {/* PROMINENT UPLOAD BUTTON */}
            <GlobalUploadButton 
              onFilesProcessed={handleFilesParsed}
              variant="default"
              size="default"
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md"
            />
            
            {/* Notifications */}
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-[10px] text-white flex items-center justify-center">
                3
              </span>
            </Button>
            
            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <User className="h-4 w-4 mr-2" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Settings className="h-4 w-4 mr-2" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-red-600">
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            {/* Mobile Menu Toggle */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80">
                <SheetHeader>
                  <SheetTitle>Menu</SheetTitle>
                </SheetHeader>
                <nav className="flex flex-col gap-2 mt-6">
                  {NAV_ITEMS.map((item) => (
                    <React.Fragment key={item.label}>
                      {item.children ? (
                        <>
                          <div className="px-3 py-2 text-sm font-medium text-muted-foreground">
                            {item.label}
                          </div>
                          {item.children.map((child) => (
                            <Button
                              key={child.href}
                              variant="ghost"
                              asChild
                              className={cn(
                                'justify-start pl-6',
                                isActive(child.href) && 'bg-muted'
                              )}
                              onClick={() => setMobileMenuOpen(false)}
                            >
                              <Link to={child.href} className="flex items-center gap-2">
                                <child.icon className="h-4 w-4" />
                                {child.label}
                              </Link>
                            </Button>
                          ))}
                        </>
                      ) : (
                        <Button
                          variant="ghost"
                          asChild
                          className={cn(
                            'justify-start',
                            isActive(item.href) && 'bg-muted'
                          )}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          <Link to={item.href} className="flex items-center gap-2">
                            <item.icon className="h-4 w-4" />
                            {item.label}
                            {item.badge && (
                              <Badge variant="destructive" className="ml-auto">
                                {item.badge}
                              </Badge>
                            )}
                          </Link>
                        </Button>
                      )}
                    </React.Fragment>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
      
      {/* Upload Preview Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review Uploaded File</DialogTitle>
            <DialogDescription>
              Review the extracted data and column mappings before importing.
            </DialogDescription>
          </DialogHeader>
          {parseResult && (
            <UploadPreview
              result={parseResult}
              onConfirm={handleConfirmImport}
              onCancel={handleCancelImport}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export default AppHeader;
