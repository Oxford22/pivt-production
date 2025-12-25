import { motion } from 'framer-motion';
import { X, GitCompare, CheckCircle, AlertTriangle, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { OntologyObject } from '@/lib/ontology/types';
import { cn } from '@/lib/utils';

interface ComparisonPanelProps {
  objects: OntologyObject[];
  onClose: () => void;
  onRemoveObject: (id: string) => void;
  onClearAll: () => void;
}

const objectTypeLabels: Record<string, string> = {
  deal: 'Deal',
  party: 'Party',
  recipient: 'Recipient',
  bank_account: 'Bank Account',
  document: 'Document',
  data_point: 'Data Point',
  waterfall: 'Waterfall',
  waterfall_tier: 'Tier',
  escrow: 'Escrow',
  discrepancy: 'Discrepancy',
  calculation: 'Calculation',
};

const objectTypeColors: Record<string, string> = {
  deal: '#3b82f6',
  party: '#8b5cf6',
  recipient: '#22c55e',
  bank_account: '#f59e0b',
  document: '#06b6d4',
  data_point: '#6366f1',
  waterfall: '#ec4899',
  waterfall_tier: '#f43f5e',
  escrow: '#d97706',
  discrepancy: '#ef4444',
  calculation: '#f97316',
};

const getObjectTitle = (obj: OntologyObject): string => {
  switch (obj.type) {
    case 'deal': return (obj as any).name;
    case 'party': return (obj as any).name;
    case 'recipient': return (obj as any).legalName;
    case 'document': return (obj as any).filename;
    case 'bank_account': return (obj as any).bankName || 'Bank Account';
    case 'waterfall_tier': return (obj as any).tierName;
    case 'discrepancy': return 'Discrepancy';
    default: return obj.id.substring(0, 8);
  }
};

const renderPropertyValue = (value: unknown): string => {
  if (value === null || value === undefined) return '—';
  if (value instanceof Date) return value.toLocaleDateString();
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    if (value > 1000) return value.toLocaleString();
    return value.toString();
  }
  if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const getProperties = (obj: OntologyObject): [string, unknown][] => {
  const excluded = ['id', 'type', 'createdAt', 'updatedAt', 'isHighlighted', 'isSelected', 'onShowImpact', 'label'];
  return Object.entries(obj)
    .filter(([key]) => !excluded.includes(key))
    .sort(([a], [b]) => a.localeCompare(b));
};

const getAllPropertyKeys = (objects: OntologyObject[]): string[] => {
  const keys = new Set<string>();
  objects.forEach(obj => {
    getProperties(obj).forEach(([key]) => keys.add(key));
  });
  return Array.from(keys).sort();
};

export function ComparisonPanel({
  objects,
  onClose,
  onRemoveObject,
  onClearAll,
}: ComparisonPanelProps) {
  if (objects.length < 2) return null;

  const allKeys = getAllPropertyKeys(objects);
  const objectValues = objects.map(obj => {
    const props = getProperties(obj);
    return Object.fromEntries(props);
  });

  // Find differences
  const getDifferenceStatus = (key: string): 'same' | 'different' | 'partial' => {
    const values = objectValues.map(v => renderPropertyValue(v[key]));
    const uniqueValues = new Set(values);
    if (uniqueValues.size === 1) return 'same';
    if (values.some(v => v === '—')) return 'partial';
    return 'different';
  };

  return (
    <motion.div
      initial={{ y: '100%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed bottom-0 left-0 right-0 h-[45vh] bg-white border-t border-slate-200 shadow-2xl z-50 flex flex-col"
    >
      {/* Header */}
      <div className="h-14 border-b border-slate-100 bg-slate-50/80 backdrop-blur-sm flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600">
            <GitCompare className="h-4 w-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Comparing {objects.length} Objects
            </h2>
            <p className="text-xs text-slate-500">
              Side-by-side property comparison
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onClearAll} className="text-slate-500">
            Clear All
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Object Headers */}
      <div className="border-b border-slate-100 bg-white">
        <div className="flex">
          {/* Property column header */}
          <div className="w-44 shrink-0 p-3 border-r border-slate-100 bg-slate-50">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Property
            </span>
          </div>
          
          {/* Object column headers */}
          {objects.map((obj) => (
            <div 
              key={obj.id} 
              className="flex-1 min-w-[200px] p-3 border-r border-slate-100 last:border-r-0"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: objectTypeColors[obj.type] }}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {getObjectTitle(obj)}
                    </p>
                    <Badge 
                      variant="outline" 
                      className="text-[10px] mt-0.5"
                      style={{ 
                        borderColor: objectTypeColors[obj.type],
                        color: objectTypeColors[obj.type],
                      }}
                    >
                      {objectTypeLabels[obj.type]}
                    </Badge>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-6 w-6 text-slate-400 hover:text-slate-600"
                  onClick={() => onRemoveObject(obj.id)}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Comparison Table */}
      <ScrollArea className="flex-1">
        <div className="min-w-max">
          {allKeys.map((key) => {
            const status = getDifferenceStatus(key);
            
            return (
              <div 
                key={key} 
                className={cn(
                  "flex border-b border-slate-50 hover:bg-slate-50/50 transition-colors",
                  status === 'different' && "bg-amber-50/30",
                  status === 'partial' && "bg-slate-50/30"
                )}
              >
                {/* Property name */}
                <div className="w-44 shrink-0 p-3 border-r border-slate-100 flex items-center gap-2">
                  {status === 'different' && (
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  )}
                  {status === 'same' && (
                    <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  )}
                  {status === 'partial' && (
                    <Minus className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  )}
                  <span className="text-xs text-slate-600 font-medium capitalize truncate">
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                </div>
                
                {/* Property values */}
                {objectValues.map((values, idx) => {
                  const value = renderPropertyValue(values[key]);
                  const isDifferent = status === 'different';
                  
                  return (
                    <div 
                      key={objects[idx].id}
                      className={cn(
                        "flex-1 min-w-[200px] p-3 border-r border-slate-100 last:border-r-0",
                        isDifferent && "font-medium"
                      )}
                    >
                      <span className={cn(
                        "text-xs break-words",
                        value === '—' ? 'text-slate-300' : 'text-slate-800'
                      )}>
                        {value}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </ScrollArea>

      {/* Footer with legend */}
      <div className="h-10 border-t border-slate-100 bg-slate-50/50 flex items-center justify-center gap-6 px-4 shrink-0">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
          <span>Same value</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
          <span>Different values</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Minus className="h-3.5 w-3.5 text-slate-400" />
          <span>Missing in some</span>
        </div>
      </div>
    </motion.div>
  );
}
