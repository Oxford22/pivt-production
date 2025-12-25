import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AgentTemplate } from "@/data/agentTemplates";
import dynamicIconImports from "lucide-react/dynamicIconImports";
import { lazy, Suspense } from "react";
import { cn } from "@/lib/utils";

interface TemplateCardProps {
  template: AgentTemplate;
  onUseTemplate: (template: AgentTemplate) => void;
}

export function TemplateCard({ template, onUseTemplate }: TemplateCardProps) {
  const iconName = template.icon as keyof typeof dynamicIconImports;
  const Icon = lazy(dynamicIconImports[iconName]);

  return (
    <Card className="p-6 hover:shadow-lg transition-all duration-200 backdrop-blur-sm border-border/20 group">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br from-newton-primary to-newton-accent flex items-center justify-center group-hover:scale-110 transition-transform">
          <Suspense fallback={<div className="w-6 h-6 rounded-full bg-white/20 animate-pulse" />}>
            <Icon className="w-6 h-6 text-white" />
          </Suspense>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4 mb-2">
            <h3 className="font-semibold text-base">{template.name}</h3>
            <Badge variant="outline" className="text-xs capitalize">
              {template.category}
            </Badge>
          </div>

          <p className="text-sm text-muted-foreground mb-4">
            {template.description}
          </p>

          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4">
            <Badge variant="secondary" className="text-xs">
              {template.flow_definition.length} steps
            </Badge>
            <span>•</span>
            <span className="capitalize">{template.trigger_type}</span>
          </div>

          <Button
            onClick={() => onUseTemplate(template)}
            size="sm"
            className="w-full bg-gradient-to-r from-newton-primary to-newton-accent hover:opacity-90"
          >
            Use Template
          </Button>
        </div>
      </div>
    </Card>
  );
}
