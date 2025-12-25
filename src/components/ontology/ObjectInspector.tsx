import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronRight, GitBranch, AlertTriangle, Zap, Clock, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ObjectCard } from './ObjectCard';
import { RelationshipList } from './RelationshipList';
import type { OntologyObject, OntologyRelationship, ObjectGraph, ImpactResult } from '@/lib/ontology/types';

interface ObjectInspectorProps {
  object: OntologyObject | null;
  relationships: OntologyRelationship[];
  lineage?: ObjectGraph;
  dependents?: ObjectGraph;
  impact?: ImpactResult;
  onClose: () => void;
  onNavigate: (objectId: string, objectType: string) => void;
}

export function ObjectInspector({
  object,
  relationships,
  lineage,
  dependents,
  impact,
  onClose,
  onNavigate,
}: ObjectInspectorProps) {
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
    const excluded = ['id', 'type', 'createdAt', 'updatedAt'];
    return Object.entries(obj)
      .filter(([key]) => !excluded.includes(key))
      .sort(([a], [b]) => a.localeCompare(b));
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: '100%', opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed right-0 top-0 bottom-0 w-[400px] bg-background border-l border-border shadow-2xl z-50 flex flex-col"
      >
        {/* Header */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <Badge variant="outline" className="text-xs uppercase tracking-wide">
              {object.type.replace(/_/g, ' ')}
            </Badge>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <ObjectCard object={object} compact={false} />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
          <TabsList className="mx-4 mt-2 grid grid-cols-4">
            <TabsTrigger value="details" className="text-xs">Details</TabsTrigger>
            <TabsTrigger value="relationships" className="text-xs">Links</TabsTrigger>
            <TabsTrigger value="lineage" className="text-xs">Lineage</TabsTrigger>
            <TabsTrigger value="impact" className="text-xs">Impact</TabsTrigger>
          </TabsList>

          <ScrollArea className="flex-1">
            {/* Details Tab */}
            <TabsContent value="details" className="p-4 space-y-4">
              <div className="space-y-3">
                {getProperties(object).map(([key, value]) => (
                  <div key={key} className="flex justify-between items-start gap-4">
                    <span className="text-sm text-muted-foreground capitalize">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                    <span className="text-sm text-right max-w-[200px] break-words">
                      {renderPropertyValue(value)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Metadata */}
              <div className="pt-4 border-t border-border">
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                  <Clock className="h-3 w-3" />
                  <span>Created {object.createdAt.toLocaleDateString()}</span>
                </div>
                {object.updatedAt && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CheckCircle className="h-3 w-3" />
                    <span>Updated {object.updatedAt.toLocaleDateString()}</span>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Relationships Tab */}
            <TabsContent value="relationships" className="p-4">
              <RelationshipList
                relationships={relationships}
                currentObjectId={object.id}
                onNavigate={onNavigate}
              />
            </TabsContent>

            {/* Lineage Tab */}
            <TabsContent value="lineage" className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <GitBranch className="h-4 w-4 text-cyan-400" />
                <span className="text-sm font-medium">Data Sources</span>
              </div>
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
                <div className="text-sm text-muted-foreground text-center py-8">
                  No upstream sources found
                </div>
              )}
            </TabsContent>

            {/* Impact Tab */}
            <TabsContent value="impact" className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <Zap className="h-4 w-4 text-amber-400" />
                <span className="text-sm font-medium">Impact Analysis</span>
              </div>
              
              {impact && impact.affected.length > 0 ? (
                <div className="space-y-4">
                  {/* Risk Summary */}
                  {impact.totalRiskAmount > 0 && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                      <div className="flex items-center gap-2 mb-1">
                        <AlertTriangle className="h-4 w-4 text-red-400" />
                        <span className="text-sm font-medium text-red-400">Risk Exposure</span>
                      </div>
                      <span className="text-lg font-bold text-red-400">
                        ${impact.totalRiskAmount.toLocaleString()}
                      </span>
                    </div>
                  )}

                  {/* Affected Objects */}
                  <div>
                    <span className="text-xs text-muted-foreground uppercase tracking-wide">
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
                        <div className="text-xs text-muted-foreground text-center py-2">
                          +{impact.affected.length - 10} more affected
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Calculations */}
                  {impact.calculations.length > 0 && (
                    <div>
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Dependent Calculations ({impact.calculations.length})
                      </span>
                      <div className="space-y-2 mt-2">
                        {impact.calculations.map(calc => (
                          <div
                            key={calc.id}
                            className="p-2 rounded-lg border border-border bg-muted/30"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">{calc.calculationType}</span>
                              <Badge variant="outline" className="text-xs">
                                {calc.result.toLocaleString()}
                              </Badge>
                            </div>
                            <code className="text-xs text-muted-foreground block mt-1">
                              {calc.formula}
                            </code>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground text-center py-8">
                  No downstream dependencies found
                </div>
              )}
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </motion.div>
    </AnimatePresence>
  );
}
