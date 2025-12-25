import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { actionTypes } from "@/data/agentTemplates";
import dynamicIconImports from "lucide-react/dynamicIconImports";
import { lazy, Suspense } from "react";
import { cn } from "@/lib/utils";

interface ActionLibraryProps {
  onSelectAction: (action: typeof actionTypes[0]) => void;
}

export function ActionLibrary({ onSelectAction }: ActionLibraryProps) {
  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-border/20">
        <h3 className="font-semibold text-sm">Actions</h3>
        <p className="text-xs text-muted-foreground mt-1">
          What should happen when triggered?
        </p>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-2">
          {actionTypes.map((action) => {
            const iconName = action.icon as keyof typeof dynamicIconImports;
            const Icon = lazy(dynamicIconImports[iconName]);

            return (
              <Card
                key={action.id}
                className={cn(
                  "p-3 cursor-pointer transition-all duration-200",
                  "hover:bg-newton-success/10 hover:border-newton-success/50 hover:scale-102",
                  "border border-border/20 backdrop-blur-sm"
                )}
                onClick={() => onSelectAction(action)}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-newton-success/20 flex items-center justify-center">
                    <Suspense fallback={<div className="w-4 h-4 rounded-full bg-muted animate-pulse" />}>
                      <Icon className="w-4 h-4 text-newton-success" />
                    </Suspense>
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm">{action.label}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {action.description}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
