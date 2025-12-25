import { useState, useEffect } from "react";
import { X, Settings, Info, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FlowNodeData } from "./PalantirFlowNode";
import { cn } from "@/lib/utils";

interface ActionConfigPanelProps {
  node: FlowNodeData | null;
  onClose: () => void;
  onUpdate: (nodeId: string, config: Record<string, any>) => void;
}

export function ActionConfigPanel({ node, onClose, onUpdate }: ActionConfigPanelProps) {
  const [config, setConfig] = useState<Record<string, any>>({});

  useEffect(() => {
    if (node) {
      setConfig(node.config || {});
    }
  }, [node]);

  if (!node) {
    return (
      <div className="h-full flex flex-col bg-slate-900/50 border-l border-slate-800">
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center">
            <div className="w-12 h-12 mx-auto rounded-xl bg-slate-800/50 border border-slate-700 flex items-center justify-center mb-3">
              <Settings className="w-6 h-6 text-slate-600" />
            </div>
            <p className="text-sm text-slate-400">Select a node to configure</p>
          </div>
        </div>
      </div>
    );
  }

  const handleConfigChange = (key: string, value: any) => {
    const newConfig = { ...config, [key]: value };
    setConfig(newConfig);
    onUpdate(node.id, newConfig);
  };

  const palantirAction = node.palantirAction;

  return (
    <div className="h-full flex flex-col bg-slate-900/50 border-l border-slate-800">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-slate-400" />
          <span className="text-sm font-medium text-white">Configure</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 rounded-lg"
          onClick={onClose}
        >
          <X className="w-4 h-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* Node info */}
          <div className="p-3 rounded-lg bg-slate-800/50 border border-slate-700">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <span className="font-medium text-white text-sm">{node.label}</span>
            </div>
            {palantirAction && (
              <>
                <p className="text-xs text-slate-400 mb-3">{palantirAction.description}</p>
                <div className="flex flex-wrap gap-1">
                  <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-400">
                    {palantirAction.category}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-400">
                    {palantirAction.estimatedDuration}
                  </Badge>
                  {palantirAction.requiresDealContext && (
                    <Badge variant="outline" className="text-[10px] border-cyan-500/30 text-cyan-400">
                      Deal Context
                    </Badge>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Input configuration */}
          {palantirAction && palantirAction.inputs.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Inputs</span>
                <div className="flex-1 h-px bg-slate-800" />
              </div>

              {palantirAction.inputs.map((input) => (
                <div key={input.name} className="space-y-2">
                  <Label className="text-xs text-slate-300 flex items-center gap-1.5">
                    {input.name.replace(/_/g, ' ')}
                    {input.required && <span className="text-red-400">*</span>}
                  </Label>

                  {input.type === 'select' && input.options ? (
                    <Select
                      value={config[input.name] || ''}
                      onValueChange={(value) => handleConfigChange(input.name, value)}
                    >
                      <SelectTrigger className="h-9 bg-slate-800 border-slate-700 text-white text-sm rounded-lg">
                        <SelectValue placeholder={input.placeholder || `Select ${input.name}`} />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-800 border-slate-700">
                        {input.options.map((option) => (
                          <SelectItem key={option} value={option} className="text-white">
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : input.type === 'boolean' ? (
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={config[input.name] || false}
                        onCheckedChange={(checked) => handleConfigChange(input.name, checked)}
                      />
                      <span className="text-xs text-slate-400">
                        {config[input.name] ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                  ) : input.type === 'number' ? (
                    <Input
                      type="number"
                      value={config[input.name] || ''}
                      onChange={(e) => handleConfigChange(input.name, parseFloat(e.target.value) || 0)}
                      placeholder={input.placeholder}
                      className="h-9 bg-slate-800 border-slate-700 text-white text-sm rounded-lg"
                    />
                  ) : (
                    <Input
                      value={config[input.name] || ''}
                      onChange={(e) => handleConfigChange(input.name, e.target.value)}
                      placeholder={input.placeholder}
                      className="h-9 bg-slate-800 border-slate-700 text-white text-sm rounded-lg"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Outputs preview */}
          {palantirAction && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Outputs</span>
                <div className="flex-1 h-px bg-slate-800" />
              </div>

              <div className="p-3 rounded-lg bg-slate-800/30 border border-slate-700/50">
                <div className="flex flex-wrap gap-1.5">
                  {palantirAction.outputs.map((output) => (
                    <Badge 
                      key={output} 
                      variant="outline" 
                      className="text-xs border-slate-600 text-slate-300 font-mono"
                    >
                      {output}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  These values will be available for subsequent actions
                </p>
              </div>
            </div>
          )}

          {/* General config for non-palantir nodes */}
          {!palantirAction && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs text-slate-300">Description</Label>
                <Input
                  value={config.description || ''}
                  onChange={(e) => handleConfigChange('description', e.target.value)}
                  placeholder="Action description"
                  className="h-9 bg-slate-800 border-slate-700 text-white text-sm rounded-lg"
                />
              </div>
            </div>
          )}

          {/* Info box */}
          <div className="p-3 rounded-lg bg-violet-500/10 border border-violet-500/20">
            <div className="flex gap-2">
              <Info className="w-4 h-4 text-violet-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-violet-300">
                  This action will be executed automatically when the agent runs.
                </p>
              </div>
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
