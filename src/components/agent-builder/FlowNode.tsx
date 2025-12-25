import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowDown, ArrowUp, Trash2, Edit, Zap, GitBranch, Activity } from "lucide-react";
import dynamicIconImports from "lucide-react/dynamicIconImports";
import { FlowStep } from "@/data/agentTemplates";
import { cn } from "@/lib/utils";
import { lazy, Suspense } from "react";

interface FlowNodeProps {
  step: FlowStep;
  isFirst: boolean;
  isLast: boolean;
  isSelected: boolean;
  onSelect: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
}

export function FlowNode({
  step,
  isFirst,
  isLast,
  isSelected,
  onSelect,
  onMoveUp,
  onMoveDown,
  onRemove,
}: FlowNodeProps) {
  const getTypeColor = () => {
    switch (step.type) {
      case "trigger":
        return "bg-newton-primary/20 border-newton-primary/50";
      case "condition":
        return "bg-newton-accent/20 border-newton-accent/50";
      case "action":
        return "bg-newton-success/20 border-newton-success/50";
      default:
        return "bg-muted border-border";
    }
  };

  const getTypeIcon = () => {
    switch (step.type) {
      case "trigger":
        return <Zap className="w-4 h-4" />;
      case "condition":
        return <GitBranch className="w-4 h-4" />;
      case "action":
        return <Activity className="w-4 h-4" />;
      default:
        return null;
    }
  };

  // Dynamically import icon
  const iconName = (step.icon || "Circle") as keyof typeof dynamicIconImports;
  const Icon = lazy(dynamicIconImports[iconName]);

  return (
    <div className="relative">
      <Card
        className={cn(
          "p-4 cursor-pointer transition-all duration-200 backdrop-blur-sm border-2",
          getTypeColor(),
          isSelected && "ring-2 ring-newton-primary shadow-lg scale-105"
        )}
        onClick={onSelect}
      >
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-background/50 flex items-center justify-center">
            <Suspense fallback={<div className="w-5 h-5 rounded-full bg-muted animate-pulse" />}>
              <Icon className="w-5 h-5" />
            </Suspense>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline" className="text-xs capitalize">
                {getTypeIcon()}
                <span className="ml-1">{step.type}</span>
              </Badge>
            </div>
            <h4 className="font-medium text-sm truncate">{step.label}</h4>
            {step.config && Object.keys(step.config).length > 0 && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                {JSON.stringify(step.config).slice(0, 60)}...
              </p>
            )}
          </div>

          {isSelected && (
            <div className="flex gap-1">
              {!isFirst && (
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); onMoveUp(); }}>
                  <ArrowUp className="w-3 h-3" />
                </Button>
              )}
              {!isLast && (
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); onMoveDown(); }}>
                  <ArrowDown className="w-3 h-3" />
                </Button>
              )}
              <Button size="icon" variant="ghost" className="h-6 w-6 text-destructive" onClick={(e) => { e.stopPropagation(); onRemove(); }}>
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Connector line */}
      {!isLast && (
        <div className="flex justify-center py-2">
          <div className="w-0.5 h-6 bg-gradient-to-b from-newton-primary via-newton-accent to-transparent" />
        </div>
      )}
    </div>
  );
}
