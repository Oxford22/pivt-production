import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { triggerTypes } from "@/data/agentTemplates";
import dynamicIconImports from "lucide-react/dynamicIconImports";
import { lazy, Suspense } from "react";
import { cn } from "@/lib/utils";

interface TriggerLibraryProps {
  onSelectTrigger: (trigger: typeof triggerTypes[0]) => void;
}

export function TriggerLibrary({ onSelectTrigger }: TriggerLibraryProps) {
  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-border/20">
        <h3 className="font-semibold text-sm">Triggers</h3>
        <p className="text-xs text-muted-foreground mt-1">
          When should this agent run?
        </p>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-2">
          {triggerTypes.map((trigger) => {
            const iconName = trigger.icon as keyof typeof dynamicIconImports;
            const Icon = lazy(dynamicIconImports[iconName]);

            return (
              <Card
                key={trigger.id}
                className={cn(
                  "p-3 cursor-pointer transition-all duration-200",
                  "hover:bg-newton-primary/10 hover:border-newton-primary/50 hover:scale-102",
                  "border border-border/20 backdrop-blur-sm"
                )}
                onClick={() => onSelectTrigger(trigger)}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-newton-primary/20 flex items-center justify-center">
                    <Suspense fallback={<div className="w-4 h-4 rounded-full bg-muted animate-pulse" />}>
                      <Icon className="w-4 h-4 text-newton-primary" />
                    </Suspense>
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm">{trigger.label}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {trigger.description}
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
