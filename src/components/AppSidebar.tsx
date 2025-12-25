import { LayoutDashboard, Briefcase, Shield, TrendingUp, FileText, MessageSquare, DollarSign, BarChart3, Bot, Brain, Upload, Rocket, GitBranch, PieChart, FileSpreadsheet, Settings, CreditCard, Landmark, Sparkles, ChevronRight } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

import { useAppMode } from "@/contexts/AppModeContext";
import { navigationByMode } from "@/lib/navigation";

export function AppSidebar() {
  const { open, toggleSidebar } = useSidebar();
  const location = useLocation();
  const { appMode } = useAppMode();

  const navigationItems = navigationByMode[appMode];

  return (
    <Sidebar collapsible="icon">
      <SidebarContent className="pt-4">
        {/* Logo / Header */}
        <div className="px-4 py-4 flex items-center justify-between">
          {open ? (
            <h1 className="text-xl font-semibold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-newton-accent to-newton-primary drop-shadow-[0_0_8px_hsl(var(--newton-accent)/0.5)]">
              PIVT
            </h1>
          ) : (
            <button
              onClick={toggleSidebar}
              className="w-full flex items-center justify-center p-2 rounded-md hover:bg-sidebar-accent transition-colors"
              title="Expand sidebar"
            >
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>
          )}
        </div>
        
        <SidebarGroup>
          <SidebarGroupLabel className={open ? '' : 'sr-only'}>
            Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigationItems.map((item) => {
                const isActive = location.pathname === item.path;
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton asChild tooltip={!open ? item.label : undefined}>
                      <NavLink
                        to={item.path}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-150 ${
                          isActive 
                            ? 'bg-sidebar-accent text-sidebar-accent-foreground' 
                            : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
                        }`}
                      >
                        <Icon className="h-4 w-4 flex-shrink-0" />
                        {open && <span className="text-xs font-medium">{item.label}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      
      {/* Rail provides a hover/click target on the edge to expand */}
      <SidebarRail />
    </Sidebar>
  );
}
