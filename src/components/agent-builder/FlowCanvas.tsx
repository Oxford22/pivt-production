import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Plus, Sparkles } from "lucide-react";
import { FlowNode } from "./FlowNode";
import { FlowStep } from "@/data/agentTemplates";

interface FlowCanvasProps {
  flowSteps: FlowStep[];
  selectedStep: string | null;
  onSelectStep: (stepId: string) => void;
  onMoveStep: (stepId: string, direction: "up" | "down") => void;
  onRemoveStep: (stepId: string) => void;
  onAddStep: () => void;
}

export function FlowCanvas({
  flowSteps,
  selectedStep,
  onSelectStep,
  onMoveStep,
  onRemoveStep,
  onAddStep,
}: FlowCanvasProps) {
  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-newton-dark/5 to-transparent">
      <div className="p-4 border-b border-border/20 bg-background/50 backdrop-blur-sm">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-newton-primary" />
          Flow Builder
        </h3>
        <p className="text-xs text-muted-foreground mt-1">
          Build your automation workflow step by step
        </p>
      </div>

      <ScrollArea className="flex-1">
        {flowSteps.length === 0 ? (
          <div className="flex items-center justify-center h-full p-8">
            <div className="text-center space-y-4 max-w-sm">
              <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-newton-primary to-newton-accent flex items-center justify-center animate-breathing">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <div>
                <h3 className="font-semibold mb-2">Start Building</h3>
                <p className="text-sm text-muted-foreground">
                  Add triggers and actions from the side panels to create your agent workflow.
                </p>
              </div>
              <Button
                onClick={onAddStep}
                variant="outline"
                className="border-newton-primary/50 hover:bg-newton-primary/10"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add First Step
              </Button>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-0">
            {flowSteps.map((step, index) => (
              <FlowNode
                key={step.id}
                step={step}
                isFirst={index === 0}
                isLast={index === flowSteps.length - 1}
                isSelected={selectedStep === step.id}
                onSelect={() => onSelectStep(step.id)}
                onMoveUp={() => onMoveStep(step.id, "up")}
                onMoveDown={() => onMoveStep(step.id, "down")}
                onRemove={() => onRemoveStep(step.id)}
              />
            ))}

            <div className="flex justify-center pt-4">
              <Button
                onClick={onAddStep}
                variant="outline"
                size="sm"
                className="border-dashed border-newton-primary/50 hover:bg-newton-primary/10"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Step
              </Button>
            </div>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
