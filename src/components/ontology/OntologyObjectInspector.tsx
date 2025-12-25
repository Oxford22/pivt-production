import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  X, ChevronRight, GitBranch, AlertTriangle, Zap, Clock, CheckCircle, 
  Copy, Flag, Edit3, ExternalLink, MoreHorizontal, Route, ArrowUpRight, ArrowDownRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ObjectCard } from './ObjectCard';
import { RelationshipList } from './RelationshipList';
import type { OntologyObject, OntologyRelationship, ObjectGraph, ImpactResult } from '@/lib/ontology/types';
import { cn } from '@/lib/utils';

interface OntologyObjectInspectorProps {
  object: OntologyObject | null;
  relationships: OntologyRelationship[];
  lineage?: ObjectGraph;
  dependents?: ObjectGraph;
  impact?: ImpactResult;
  onClose: () => void;
  onNavigate: (objectId: string, objectType: string) => void;
  onShowImpact?: () => void;
  onTracePath?: (objectId: string, direction: 'upstream' | 'downstream' | 'both') => void;
  isTracing?: boolean;
  onResetTrace?: () => void;
}

const objectTypeLabels: Record<string, string> = {
  deal: 'DEAL',
  party: 'PARTY',
  recipient: 'RECIPIENT',
  bank_account: 'BANK ACCOUNT',
  document: 'DOCUMENT',
  data_point: 'DATA POINT',
  waterfall: 'WATERFALL',
  waterfall_tier: 'TIER',
  escrow: 'ESCROW',
  discrepancy: 'DISCREPANCY',
  calculation: 'CALCULATION',
};

export function OntologyObjectInspector({
  object,
  relationships,
  lineage,
  dependents,
  impact,
  onClose,
  onNavigate,
  onShowImpact,
  onTracePath,
  isTracing,
  onResetTrace,
}: OntologyObjectInspectorProps) {
  const [activeTab, setActiveTab] = useState('details');

  if (!object) return null;

  const renderPropertyValue = (value: unknown): string => {
    if (value === null || value === undefined) return '—';
    if (value instanceof Date) return value.toLocaleDateString();
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'number') {
      if (value > 1000) return value.toLocaleString();
      return value.toString();
    }
    if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : '—';
    if (typeof value === 'object') return JSON.stringify(value, null, 2);
    return String(value);
  };

  const getProperties = (obj: OntologyObject): [string, unknown][] => {
    const excluded = ['id', 'type', 'createdAt', 'updatedAt', 'isHighlighted', 'isSelected', 'onShowImpact', 'label'];
    return Object.entries(obj)
      .filter(([key]) => !excluded.includes(key))
      .sort(([a], [b]) => a.localeCompare(b));
  };

  const getObjectTitle = (): string => {
    switch (object.type) {
      case 'deal': return (object as any).name;
      case 'party': return (object as any).name;
      case 'recipient': return (object as any).legalName;
      case 'document': return (object as any).filename;
      case 'bank_account': return (object as any).bankName || 'Bank Account';
      case 'waterfall_tier': return (object as any).tierName;
      case 'discrepancy': return 'Discrepancy';
      default: return object.id.substring(0, 8);
    }
  };

  const getVerificationScore = (): number | null => {
    if (object.type === 'recipient') {
      return (object as any).verificationScore || 0;
    }
    return null;
  };

  const verificationScore = getVerificationScore();

  return (
    <motion.div
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed right-0 top-0 bottom-0 w-[400px] bg-white border-l border-slate-200 shadow-2xl z-50 flex flex-col"
    >
      {/* Header */}
      <div className="p-4 border-b border-slate-100 bg-slate-50/50">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Badge variant="outline" className="text-[10px] uppercase tracking-wider font-semibold bg-slate-100 text-slate-600 border-slate-200">
              {objectTypeLabels[object.type] || object.type}
            </Badge>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-500">
              <Flag className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-500">
              <Edit3 className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        {/* Object Title */}
        <div className="mb-3">
          <h2 className="text-lg font-semibold text-slate-900">{getObjectTitle()}</h2>
          {object.type === 'recipient' && (
            <p className="text-sm text-slate-500">{(object as any).email || 'Shareholder'}</p>
          )}
        </div>

        {/* Verification Score (for recipients) */}
        {verificationScore !== null && (
          <div className="mb-2">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-500 font-medium uppercase tracking-wide">Verification Score</span>
              <span className={cn(
                'font-semibold',
                verificationScore >= 80 ? 'text-emerald-600' :
                verificationScore >= 50 ? 'text-amber-600' : 'text-red-600'
              )}>{verificationScore}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div 
                className={cn(
                  'h-full rounded-full transition-all',
                  verificationScore >= 80 ? 'bg-emerald-500' :
                  verificationScore >= 50 ? 'bg-amber-500' : 'bg-red-500'
                )}
                style={{ width: `${verificationScore}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="mx-4 mt-3 grid grid-cols-4 bg-slate-100 rounded-lg p-1">
          <TabsTrigger value="details" className="text-xs rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm">Details</TabsTrigger>
          <TabsTrigger value="relationships" className="text-xs rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm">Links</TabsTrigger>
          <TabsTrigger value="lineage" className="text-xs rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm">Lineage</TabsTrigger>
          <TabsTrigger value="impact" className="text-xs rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm">Impact</TabsTrigger>
        </TabsList>

        <ScrollArea className="flex-1">
          {/* Details Tab */}
          <TabsContent value="details" className="p-4 space-y-4">
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Properties</h3>
              <div className="space-y-2.5">
                {getProperties(object).map(([key, value]) => (
                  <div key={key} className="flex justify-between items-start gap-4 py-1.5 border-b border-slate-50">
                    <span className="text-xs text-slate-500 capitalize shrink-0">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                    <span className="text-xs text-slate-800 font-medium text-right max-w-[200px] break-words">
                      {renderPropertyValue(value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Metadata */}
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Metadata</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Created {object.createdAt.toLocaleDateString()}</span>
                </div>
                {object.updatedAt && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <CheckCircle className="h-3.5 w-3.5" />
                    <span>Updated {object.updatedAt.toLocaleDateString()}</span>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Relationships Tab */}
          <TabsContent value="relationships" className="p-4">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">
              Connections ({relationships.length})
            </h3>
            <RelationshipList
              relationships={relationships}
              currentObjectId={object.id}
              onNavigate={onNavigate}
            />
          </TabsContent>

          {/* Lineage Tab */}
          <TabsContent value="lineage" className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-cyan-100">
                  <GitBranch className="h-4 w-4 text-cyan-600" />
                </div>
                <span className="text-sm font-semibold text-slate-700">Data Sources</span>
              </div>
            </div>

            {/* Trace Path Actions */}
            {onTracePath && (
              <div className="mb-4 space-y-2">
                <p className="text-xs text-slate-500 mb-2">Visualize data flow on the graph</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className={cn(
                      "gap-2 text-xs h-9 justify-start",
                      isTracing && "opacity-50 cursor-not-allowed"
                    )}
                    onClick={() => onTracePath(object.id, 'upstream')}
                    disabled={isTracing}
                  >
                    <ArrowUpRight className="h-3.5 w-3.5 text-cyan-600" />
                    Trace Sources
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className={cn(
                      "gap-2 text-xs h-9 justify-start",
                      isTracing && "opacity-50 cursor-not-allowed"
                    )}
                    onClick={() => onTracePath(object.id, 'downstream')}
                    disabled={isTracing}
                  >
                    <ArrowDownRight className="h-3.5 w-3.5 text-emerald-600" />
                    Trace Dependents
                  </Button>
                </div>
                <Button
                  variant="default"
                  size="sm"
                  className={cn(
                    "w-full gap-2 text-xs h-9 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700",
                    isTracing && "animate-pulse"
                  )}
                  onClick={() => onTracePath(object.id, 'both')}
                  disabled={isTracing}
                >
                  <Route className="h-3.5 w-3.5" />
                  {isTracing ? 'Tracing Path...' : 'Trace Full Path'}
                </Button>
                {onResetTrace && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full gap-2 text-xs h-8 text-slate-500"
                    onClick={onResetTrace}
                  >
                    Reset View
                  </Button>
                )}
              </div>
            )}

            <div className="border-t border-slate-100 pt-4">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Upstream Sources</h4>
              {lineage && lineage.nodes.length > 1 ? (
                <div className="space-y-2">
                  {lineage.nodes
                    .filter(n => n.id !== object.id)
                    .map(node => (
                      <ObjectCard
                        key={node.id}
                        object={node}
                        onClick={() => onNavigate(node.id, node.type)}
                        compact
                      />
                    ))}
                </div>
              ) : (
                <div className="text-sm text-slate-400 text-center py-6 bg-slate-50 rounded-xl">
                  No upstream sources found
                </div>
              )}
            </div>
          </TabsContent>

          {/* Impact Tab */}
          <TabsContent value="impact" className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-1.5 rounded-lg bg-amber-100">
                <Zap className="h-4 w-4 text-amber-600" />
              </div>
              <span className="text-sm font-semibold text-slate-700">Impact Analysis</span>
            </div>
            
            {impact && impact.affected.length > 0 ? (
              <div className="space-y-4">
                {/* Risk Summary */}
                {impact.totalRiskAmount > 0 && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-100">
                    <div className="flex items-center gap-2 mb-1">
                      <AlertTriangle className="h-4 w-4 text-red-500" />
                      <span className="text-xs font-semibold text-red-600 uppercase tracking-wide">Risk Exposure</span>
                    </div>
                    <span className="text-xl font-bold text-red-700">
                      ${impact.totalRiskAmount.toLocaleString()}
                    </span>
                  </div>
                )}

                {/* Affected Objects */}
                <div>
                  <span className="text-xs text-slate-400 font-semibold uppercase tracking-wide">
                    Affected Objects ({impact.affected.length})
                  </span>
                  <div className="space-y-2 mt-2">
                    {impact.affected.slice(0, 10).map(node => (
                      <ObjectCard
                        key={node.id}
                        object={node}
                        onClick={() => onNavigate(node.id, node.type)}
                        compact
                      />
                    ))}
                    {impact.affected.length > 10 && (
                      <div className="text-xs text-slate-400 text-center py-2">
                        +{impact.affected.length - 10} more affected
                      </div>
                    )}
                  </div>
                </div>

                {/* Calculations */}
                {impact.calculations.length > 0 && (
                  <div>
                    <span className="text-xs text-slate-400 font-semibold uppercase tracking-wide">
                      Dependent Calculations ({impact.calculations.length})
                    </span>
                    <div className="space-y-2 mt-2">
                      {impact.calculations.map(calc => (
                        <div
                          key={calc.id}
                          className="p-3 rounded-xl border border-slate-200 bg-slate-50"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-slate-700">{calc.calculationType}</span>
                            <Badge variant="outline" className="text-xs bg-white">
                              {calc.result.toLocaleString()}
                            </Badge>
                          </div>
                          <code className="text-[10px] text-slate-500 block mt-1 font-mono">
                            {calc.formula}
                          </code>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Show Full Impact Button */}
                {onShowImpact && (
                  <Button 
                    variant="outline" 
                    className="w-full mt-2 gap-2"
                    onClick={onShowImpact}
                  >
                    <Zap className="h-4 w-4" />
                    Run Full Impact Analysis
                  </Button>
                )}
              </div>
            ) : (
              <div className="text-sm text-slate-400 text-center py-8 bg-slate-50 rounded-xl">
                No downstream dependencies found
              </div>
            )}
          </TabsContent>
        </ScrollArea>
      </Tabs>

      {/* Actions Footer */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/50">
        <div className="flex items-center gap-2">
          <Button variant="default" size="sm" className="flex-1 gap-2 bg-slate-900 hover:bg-slate-800">
            <CheckCircle className="h-3.5 w-3.5" />
            Mark Verified
          </Button>
          <Button variant="outline" size="sm" className="flex-1 gap-2">
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button variant="outline" size="sm" className="gap-2">
            <Flag className="h-3.5 w-3.5" />
            Flag
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
