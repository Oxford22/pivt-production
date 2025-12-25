import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Zap, TrendingUp } from "lucide-react";

interface AgentSuggestion {
  pattern: string;
  frequency: number;
  suggestedName: string;
  suggestedDescription: string;
  triggerType: string;
  estimatedTimeSaved: string;
}

interface AgentSuggestionCardProps {
  suggestion: AgentSuggestion;
  onCreateAgent: () => void;
  onDismiss: () => void;
}

export function AgentSuggestionCard({ suggestion, onCreateAgent, onDismiss }: AgentSuggestionCardProps) {
  return (
    <Card className="p-4 bg-gradient-to-br from-newton-primary/10 to-newton-accent/10 border-newton-primary/30 animate-fade-in">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br from-newton-primary to-newton-accent flex items-center justify-center animate-breathing">
          <Sparkles className="w-6 h-6 text-white" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <h4 className="font-semibold text-sm">I can automate this for you!</h4>
            <Badge variant="outline" className="text-xs bg-newton-primary/20 border-newton-primary/50 text-newton-primary">
              <Zap className="w-3 h-3 mr-1" />
              Smart Suggestion
            </Badge>
          </div>

          <p className="text-sm text-muted-foreground mb-3">
            I've noticed you frequently ask about <span className="font-medium text-foreground">"{suggestion.pattern}"</span>. 
            I can create an agent to handle this automatically.
          </p>

          <div className="space-y-2 mb-3">
            <div className="flex items-center gap-2 text-xs">
              <TrendingUp className="w-3 h-3 text-newton-success" />
              <span className="text-muted-foreground">
                Asked <span className="font-medium text-foreground">{suggestion.frequency} times</span> recently
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <Zap className="w-3 h-3 text-newton-accent" />
              <span className="text-muted-foreground">
                Could save you <span className="font-medium text-foreground">{suggestion.estimatedTimeSaved}</span>
              </span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-background/50 border border-border/20 mb-3">
            <p className="text-xs font-medium mb-1">Suggested Agent:</p>
            <p className="text-sm font-semibold text-newton-primary mb-1">{suggestion.suggestedName}</p>
            <p className="text-xs text-muted-foreground">{suggestion.suggestedDescription}</p>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={onCreateAgent}
              size="sm"
              className="flex-1 bg-gradient-to-r from-newton-primary to-newton-accent hover:opacity-90"
            >
              <Sparkles className="w-3 h-3 mr-2" />
              Create Agent
            </Button>
            <Button
              onClick={onDismiss}
              size="sm"
              variant="ghost"
              className="text-muted-foreground hover:text-foreground"
            >
              Not Now
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
