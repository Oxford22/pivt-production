import { Bell, MessageSquare, User } from "lucide-react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { Button } from "@/components/ui/button";
import { CommandBar } from "./CommandBar";

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <SidebarProvider>
      <CommandBar />
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          {/* Top bar */}
          <header className="h-14 border-b border-border/40 bg-background flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger />
              
              {/* Deal selector */}
              <select className="px-3 py-1.5 text-xs border border-border/40 rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-primary transition-all duration-150">
                <option>All Deals</option>
                <option>Acme Corp Acquisition</option>
                <option>Tech Merger Q4</option>
              </select>
            </div>
            
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="relative h-9 w-9">
                <Bell className="h-4 w-4 text-muted-foreground" />
                <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 bg-accent rounded-full"></span>
              </Button>
              
              <Button variant="ghost" size="icon" className="h-9 w-9">
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </Button>
              
              <Button variant="ghost" size="icon" className="h-9 w-9">
                <User className="h-4 w-4 text-muted-foreground" />
              </Button>
            </div>
          </header>
          
          {/* Main content */}
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
