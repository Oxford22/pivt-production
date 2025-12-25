import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronRight,
  ChevronDown,
  List,
  Code,
  Play,
  RefreshCw,
  ExternalLink,
  Copy,
  MoreHorizontal,
  Eye,
  Edit3,
  Trash2,
  Link2,
  AlertCircle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

// Object types
export type ObjectType = 'Deal' | 'Party' | 'Amount' | 'Document' | 'Verification' | 'Payment';

// Property definition
export interface ObjectProperty {
  name: string;
  value: string | number | boolean;
  type: 'string' | 'number' | 'boolean' | 'date' | 'currency' | 'reference';
  required?: boolean;
  editable?: boolean;
}

// Function definition
export interface ObjectFunction {
  name: string;
  description: string;
  parameters?: string[];
  returnType?: string;
  async?: boolean;
}

// Action definition
export interface ObjectAction {
  name: string;
  description: string;
  status?: 'available' | 'pending' | 'blocked' | 'completed';
  blockedReason?: string;
}

// Automation definition
export interface ObjectAutomation {
  name: string;
  trigger: string;
  enabled: boolean;
  lastRun?: string;
}

// Full object card data
export interface OntologyObject {
  id: string;
  type: ObjectType;
  name: string;
  status: 'active' | 'pending' | 'blocked' | 'completed';
  properties: ObjectProperty[];
  functions: ObjectFunction[];
  actions: ObjectAction[];
  automations: ObjectAutomation[];
  linkedObjects?: { type: ObjectType; count: number }[];
  createdAt: string;
  updatedAt: string;
}

// Color mapping for object types
const typeColors: Record<ObjectType, string> = {
  Deal: '#7C3AED',
  Party: '#2563EB',
  Amount: '#0D9488',
  Document: '#EA580C',
  Verification: '#16A34A',
  Payment: '#7C3AED',
};

// Status icons
const statusIcons = {
  active: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
  pending: <Clock className="h-4 w-4 text-amber-500" />,
  blocked: <AlertCircle className="h-4 w-4 text-red-500" />,
  completed: <CheckCircle2 className="h-4 w-4 text-blue-500" />,
};

interface OntologyObjectCardProps {
  object: OntologyObject;
  selected?: boolean;
  expanded?: boolean;
  onSelect?: () => void;
  onExpand?: () => void;
  onAction?: (actionName: string) => void;
  onFunction?: (functionName: string) => void;
  className?: string;
}

export function OntologyObjectCard({
  object,
  selected = false,
  expanded = false,
  onSelect,
  onExpand,
  onAction,
  onFunction,
  className,
}: OntologyObjectCardProps) {
  const [sectionsOpen, setSectionsOpen] = useState({
    properties: true,
    functions: false,
    actions: false,
    automations: false,
  });

  const toggleSection = (section: keyof typeof sectionsOpen) => {
    setSectionsOpen(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const color = typeColors[object.type];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "bg-white border-2 rounded-lg overflow-hidden transition-all",
        selected ? "border-black shadow-lg" : "border-gray-200 hover:border-gray-400",
        className
      )}
      style={{ borderLeftColor: color, borderLeftWidth: 4 }}
    >
      {/* Header */}
      <div 
        className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={onSelect}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold"
              style={{ backgroundColor: color }}
            >
              {object.type[0]}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-black">{object.name}</span>
                {statusIcons[object.status]}
              </div>
              <div className="text-xs text-gray-500 flex items-center gap-2">
                <span>{object.type}</span>
                <span>·</span>
                <span>{object.id}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Linked objects count */}
            {object.linkedObjects && object.linkedObjects.length > 0 && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Badge variant="outline" className="gap-1">
                      <Link2 className="h-3 w-3" />
                      {object.linkedObjects.reduce((sum, l) => sum + l.count, 0)}
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>
                    <div className="text-xs">
                      {object.linkedObjects.map(l => (
                        <div key={l.type}>{l.count} {l.type}s</div>
                      ))}
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}

            {/* Actions menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  <Eye className="h-4 w-4 mr-2" />
                  View Details
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Edit3 className="h-4 w-4 mr-2" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Copy className="h-4 w-4 mr-2" />
                  Copy ID
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open in New Tab
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-red-600">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Expand/collapse */}
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8"
              onClick={(e) => {
                e.stopPropagation();
                onExpand?.();
              }}
            >
              {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t-2 border-gray-100">
          {/* Properties Section */}
          <Collapsible open={sectionsOpen.properties} onOpenChange={() => toggleSection('properties')}>
            <CollapsibleTrigger className="w-full px-4 py-2 flex items-center justify-between hover:bg-gray-50 transition-colors">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <List className="h-4 w-4" />
                Properties
                <Badge variant="secondary" className="text-xs">{object.properties.length}</Badge>
              </div>
              {sectionsOpen.properties ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="px-4 pb-3 space-y-2">
                {object.properties.map((prop) => (
                  <div key={prop.name} className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">{prop.name}</span>
                    <span className="font-medium text-black">
                      {prop.type === 'currency' && '$'}
                      {typeof prop.value === 'boolean' ? (prop.value ? 'Yes' : 'No') : prop.value}
                    </span>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>

          <Separator />

          {/* Functions Section */}
          <Collapsible open={sectionsOpen.functions} onOpenChange={() => toggleSection('functions')}>
            <CollapsibleTrigger className="w-full px-4 py-2 flex items-center justify-between hover:bg-gray-50 transition-colors">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Code className="h-4 w-4" />
                <span className="italic">Functions</span>
                <Badge variant="secondary" className="text-xs">{object.functions.length}</Badge>
              </div>
              {sectionsOpen.functions ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="px-4 pb-3 space-y-2">
                {object.functions.map((func) => (
                  <div 
                    key={func.name} 
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => onFunction?.(func.name)}
                  >
                    <div>
                      <div className="text-sm font-medium text-black italic">{func.name}()</div>
                      <div className="text-xs text-gray-500">{func.description}</div>
                    </div>
                    <Button variant="outline" size="sm" className="h-7">
                      <Play className="h-3 w-3 mr-1" />
                      Run
                    </Button>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>

          <Separator />

          {/* Actions Section */}
          <Collapsible open={sectionsOpen.actions} onOpenChange={() => toggleSection('actions')}>
            <CollapsibleTrigger className="w-full px-4 py-2 flex items-center justify-between hover:bg-gray-50 transition-colors">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Play className="h-4 w-4" />
                Actions
                <Badge variant="secondary" className="text-xs">{object.actions.length}</Badge>
              </div>
              {sectionsOpen.actions ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="px-4 pb-3 space-y-2">
                {object.actions.map((action) => (
                  <div 
                    key={action.name} 
                    className={cn(
                      "flex items-center justify-between p-2 rounded-lg transition-colors",
                      action.status === 'blocked' ? "bg-red-50" : "hover:bg-gray-50"
                    )}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-black">→ {action.name}</span>
                        {action.status === 'blocked' && (
                          <Badge variant="destructive" className="text-xs">Blocked</Badge>
                        )}
                        {action.status === 'completed' && (
                          <Badge variant="secondary" className="text-xs bg-emerald-100 text-emerald-700">Done</Badge>
                        )}
                      </div>
                      <div className="text-xs text-gray-500">{action.description}</div>
                      {action.blockedReason && (
                        <div className="text-xs text-red-500 mt-1">{action.blockedReason}</div>
                      )}
                    </div>
                    <Button 
                      variant={action.status === 'blocked' ? 'destructive' : 'default'}
                      size="sm" 
                      className="h-7"
                      disabled={action.status === 'completed'}
                      onClick={() => onAction?.(action.name)}
                    >
                      {action.status === 'blocked' ? 'Resolve' : 'Execute'}
                    </Button>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>

          <Separator />

          {/* Automations Section */}
          <Collapsible open={sectionsOpen.automations} onOpenChange={() => toggleSection('automations')}>
            <CollapsibleTrigger className="w-full px-4 py-2 flex items-center justify-between hover:bg-gray-50 transition-colors">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <RefreshCw className="h-4 w-4" />
                Automations
                <Badge variant="secondary" className="text-xs">{object.automations.length}</Badge>
              </div>
              {sectionsOpen.automations ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="px-4 pb-3 space-y-2">
                {object.automations.map((auto) => (
                  <div key={auto.name} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-black">⟳ {auto.name}</span>
                        <Badge 
                          variant="outline" 
                          className={cn(
                            "text-xs",
                            auto.enabled ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-gray-50"
                          )}
                        >
                          {auto.enabled ? 'Active' : 'Disabled'}
                        </Badge>
                      </div>
                      <div className="text-xs text-gray-500">Trigger: {auto.trigger}</div>
                      {auto.lastRun && (
                        <div className="text-xs text-gray-400">Last run: {auto.lastRun}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>
      )}
    </motion.div>
  );
}

// Compact card for grid view
interface OntologyObjectCardCompactProps {
  object: OntologyObject;
  selected?: boolean;
  onClick?: () => void;
}

export function OntologyObjectCardCompact({ object, selected, onClick }: OntologyObjectCardCompactProps) {
  const color = typeColors[object.type];

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        "bg-white border-2 rounded-lg p-4 cursor-pointer transition-all",
        selected ? "border-black shadow-lg" : "border-gray-200 hover:border-gray-400"
      )}
      style={{ borderLeftColor: color, borderLeftWidth: 4 }}
      onClick={onClick}
    >
      <div className="flex items-center gap-3 mb-3">
        <div 
          className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
          style={{ backgroundColor: color }}
        >
          {object.type[0]}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-black text-sm truncate">{object.name}</div>
          <div className="text-xs text-gray-500">{object.type}</div>
        </div>
        {statusIcons[object.status]}
      </div>

      <div className="grid grid-cols-4 gap-2 text-center">
        <div>
          <div className="text-lg font-bold text-black">{object.properties.length}</div>
          <div className="text-[10px] text-gray-500">Props</div>
        </div>
        <div>
          <div className="text-lg font-bold text-black italic">{object.functions.length}</div>
          <div className="text-[10px] text-gray-500">Funcs</div>
        </div>
        <div>
          <div className="text-lg font-bold text-black">{object.actions.length}</div>
          <div className="text-[10px] text-gray-500">Actions</div>
        </div>
        <div>
          <div className="text-lg font-bold text-black">{object.automations.length}</div>
          <div className="text-[10px] text-gray-500">Auto</div>
        </div>
      </div>
    </motion.div>
  );
}

export default OntologyObjectCard;
