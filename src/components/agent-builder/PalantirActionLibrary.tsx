import { useState } from "react";
import { 
  Brain, Shield, TrendingUp, FileText, Zap, FlaskConical,
  ShieldAlert, Radar, Network, AlertTriangle, UserCheck, Send,
  Clock, Eye, FileDiff, FileSearch, AlertCircle, Radio, Wand2,
  FileBarChart, ChevronRight, Search, Sparkles
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { palantirActions, palantirActionCategories, PalantirAction } from "@/data/palantirActions";
import { cn } from "@/lib/utils";

interface PalantirActionLibraryProps {
  onSelectAction: (action: PalantirAction) => void;
  selectedActionId?: string;
}

const iconMap: Record<string, React.ElementType> = {
  Brain, Shield, TrendingUp, FileText, Zap, FlaskConical,
  ShieldAlert, Radar, Network, AlertTriangle, UserCheck, Send,
  Clock, Eye, FileDiff, FileSearch, AlertCircle, Radio, Wand2,
  FileBarChart
};

const categoryColorMap: Record<string, string> = {
  intelligence: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30 text-emerald-400',
  compliance: 'from-cyan-500/20 to-cyan-600/10 border-cyan-500/30 text-cyan-400',
  prediction: 'from-violet-500/20 to-violet-600/10 border-violet-500/30 text-violet-400',
  document: 'from-amber-500/20 to-amber-600/10 border-amber-500/30 text-amber-400',
  automation: 'from-rose-500/20 to-rose-600/10 border-rose-500/30 text-rose-400',
  simulation: 'from-blue-500/20 to-blue-600/10 border-blue-500/30 text-blue-400'
};

const categoryBadgeMap: Record<string, string> = {
  intelligence: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  compliance: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  prediction: 'bg-violet-500/20 text-violet-400 border-violet-500/30',
  document: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  automation: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  simulation: 'bg-blue-500/20 text-blue-400 border-blue-500/30'
};

export function PalantirActionLibrary({ onSelectAction, selectedActionId }: PalantirActionLibraryProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedCategory, setExpandedCategory] = useState<string | null>("intelligence");

  const filteredActions = palantirActions.filter(action =>
    action.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    action.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupedActions = palantirActionCategories.map(category => ({
    ...category,
    actions: filteredActions.filter(a => a.category === category.id)
  }));

  return (
    <div className="h-full flex flex-col bg-slate-900/50 border-l border-slate-800">
      {/* Header */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center gap-2 mb-3">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-violet-500/20 to-cyan-500/10 border border-violet-500/30">
            <Sparkles className="w-4 h-4 text-violet-400" />
          </div>
          <h3 className="font-semibold text-white text-sm">Palantir Actions</h3>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input
            placeholder="Search actions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 text-sm rounded-lg"
          />
        </div>
      </div>

      {/* Action Categories */}
      <ScrollArea className="flex-1">
        <div className="p-3 space-y-2">
          {groupedActions.map((group) => {
            const CategoryIcon = iconMap[group.icon] || Brain;
            const isExpanded = expandedCategory === group.id || searchQuery.length > 0;
            
            if (group.actions.length === 0 && searchQuery) return null;

            return (
              <div key={group.id} className="space-y-1">
                <button
                  onClick={() => setExpandedCategory(isExpanded ? null : group.id)}
                  className={cn(
                    "w-full flex items-center gap-2 p-2.5 rounded-lg transition-all",
                    "hover:bg-slate-800/80",
                    isExpanded && "bg-slate-800/50"
                  )}
                >
                  <div className={cn(
                    "p-1.5 rounded-md bg-gradient-to-br border",
                    categoryColorMap[group.id]
                  )}>
                    <CategoryIcon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-sm font-medium text-white flex-1 text-left">{group.name}</span>
                  <Badge variant="outline" className="text-xs border-slate-700 text-slate-400">
                    {group.actions.length}
                  </Badge>
                  <ChevronRight className={cn(
                    "w-4 h-4 text-slate-500 transition-transform",
                    isExpanded && "rotate-90"
                  )} />
                </button>

                {isExpanded && (
                  <div className="pl-2 space-y-1 animate-fade-in">
                    {group.actions.map((action) => {
                      const ActionIcon = iconMap[action.icon] || Zap;
                      const isSelected = selectedActionId === action.id;
                      
                      return (
                        <button
                          key={action.id}
                          onClick={() => onSelectAction(action)}
                          className={cn(
                            "w-full p-3 rounded-lg text-left transition-all group",
                            "border border-transparent",
                            isSelected 
                              ? "bg-slate-700 border-slate-600" 
                              : "hover:bg-slate-800/80 hover:border-slate-700"
                          )}
                        >
                          <div className="flex items-start gap-2.5">
                            <div className={cn(
                              "p-1.5 rounded-md bg-gradient-to-br border mt-0.5",
                              categoryColorMap[action.category]
                            )}>
                              <ActionIcon className="w-3 h-3" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-white truncate">{action.name}</p>
                              <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{action.description}</p>
                              <div className="flex items-center gap-2 mt-2">
                                <Badge variant="outline" className={cn("text-[10px] border", categoryBadgeMap[action.category])}>
                                  {action.category}
                                </Badge>
                                <span className="text-[10px] text-slate-500">{action.estimatedDuration}</span>
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="p-3 border-t border-slate-800">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Sparkles className="w-3 h-3 text-violet-400" />
          <span>{palantirActions.length} Palantir-powered actions</span>
        </div>
      </div>
    </div>
  );
}
