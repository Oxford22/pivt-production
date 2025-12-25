import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Shield, ShieldAlert, ShieldCheck, RefreshCw, Eye, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Conflict {
  id: string;
  deal_id: string;
  conflict_type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  entity_a_type: string;
  entity_a_id: string;
  entity_b_type: string;
  entity_b_id: string;
  description: string;
  evidence: Record<string, unknown>;
  status: string;
  created_at: string;
}

interface ConflictRadarProps {
  dealId?: string;
  onConflictClick?: (conflict: Conflict) => void;
}

const severityConfig = {
  critical: { color: 'hsl(var(--destructive))', ring: 1, label: 'Critical' },
  high: { color: 'hsl(0 84% 60%)', ring: 2, label: 'High' },
  medium: { color: 'hsl(38 92% 50%)', ring: 3, label: 'Medium' },
  low: { color: 'hsl(var(--muted-foreground))', ring: 4, label: 'Low' },
};

const conflictTypeLabels: Record<string, string> = {
  shared_bank_account: 'Shared Bank Account',
  email_domain_match: 'Email Domain Match',
  cross_deal_recipient: 'Cross-Deal Recipient',
  related_party: 'Related Party',
};

export function ConflictRadar({ dealId, onConflictClick }: ConflictRadarProps) {
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [selectedConflict, setSelectedConflict] = useState<Conflict | null>(null);

  const fetchConflicts = async () => {
    if (!dealId) return;
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('detected_conflicts')
        .select('*')
        .eq('deal_id', dealId)
        .eq('status', 'open')
        .order('severity', { ascending: true });

      if (error) throw error;
      setConflicts((data || []) as Conflict[]);
    } catch (error) {
      console.error('Failed to fetch conflicts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const runConflictScan = async () => {
    if (!dealId) return;
    
    setIsScanning(true);
    try {
      const { data, error } = await supabase.functions.invoke('conflict-detection', {
        body: { action: 'detect', dealId },
      });

      if (error) throw error;

      toast.success(`Scan complete: ${data.total} conflicts found`);
      fetchConflicts();
    } catch (error) {
      toast.error('Failed to run conflict scan');
      console.error(error);
    } finally {
      setIsScanning(false);
    }
  };

  const dismissConflict = async (conflictId: string) => {
    try {
      const { error } = await supabase
        .from('detected_conflicts')
        .update({ status: 'dismissed', resolved_at: new Date().toISOString() })
        .eq('id', conflictId);

      if (error) throw error;

      setConflicts(prev => prev.filter(c => c.id !== conflictId));
      setSelectedConflict(null);
      toast.success('Conflict dismissed');
    } catch (error) {
      toast.error('Failed to dismiss conflict');
    }
  };

  useEffect(() => {
    fetchConflicts();
  }, [dealId]);

  const bySeverity = {
    critical: conflicts.filter(c => c.severity === 'critical'),
    high: conflicts.filter(c => c.severity === 'high'),
    medium: conflicts.filter(c => c.severity === 'medium'),
    low: conflicts.filter(c => c.severity === 'low'),
  };

  const totalScore = 
    bySeverity.critical.length * 100 +
    bySeverity.high.length * 50 +
    bySeverity.medium.length * 20 +
    bySeverity.low.length * 5;

  const riskLevel = totalScore >= 100 ? 'Critical' : totalScore >= 50 ? 'Elevated' : totalScore > 0 ? 'Low' : 'Clear';

  return (
    <>
      <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              {totalScore >= 100 ? (
                <ShieldAlert className="h-4 w-4 text-destructive" />
              ) : totalScore > 0 ? (
                <Shield className="h-4 w-4 text-amber-500" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
              )}
              Conflict Radar
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={runConflictScan}
              disabled={isScanning || !dealId}
              className="h-7 text-xs"
            >
              <RefreshCw className={`h-3 w-3 mr-1 ${isScanning ? 'animate-spin' : ''}`} />
              {isScanning ? 'Scanning...' : 'Scan'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Radar Visualization */}
          <div className="relative w-full aspect-square max-w-[200px] mx-auto">
            {/* Concentric rings */}
            {[1, 2, 3, 4].map(ring => (
              <div
                key={ring}
                className="absolute inset-0 rounded-full border border-border/30"
                style={{
                  transform: `scale(${ring / 4})`,
                  transformOrigin: 'center',
                }}
              />
            ))}

            {/* Center point */}
            <motion.div
              className="absolute top-1/2 left-1/2 w-3 h-3 rounded-full bg-primary"
              style={{ transform: 'translate(-50%, -50%)' }}
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />

            {/* Conflict dots */}
            <AnimatePresence>
              {conflicts.map((conflict, index) => {
                const severity = severityConfig[conflict.severity];
                const angle = (index / conflicts.length) * Math.PI * 2;
                const distance = (severity.ring / 4) * 40; // percentage from center
                
                return (
                  <motion.button
                    key={conflict.id}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ 
                      scale: 1, 
                      opacity: 1,
                    }}
                    exit={{ scale: 0, opacity: 0 }}
                    whileHover={{ scale: 1.3 }}
                    onClick={() => setSelectedConflict(conflict)}
                    className="absolute w-3 h-3 rounded-full cursor-pointer"
                    style={{
                      backgroundColor: severity.color,
                      top: `${50 - Math.cos(angle) * distance}%`,
                      left: `${50 + Math.sin(angle) * distance}%`,
                      transform: 'translate(-50%, -50%)',
                      boxShadow: `0 0 8px ${severity.color}`,
                    }}
                  />
                );
              })}
            </AnimatePresence>

            {/* Scanning line */}
            {isScanning && (
              <motion.div
                className="absolute top-1/2 left-1/2 w-1/2 h-0.5 bg-primary/50 origin-left"
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              />
            )}
          </div>

          {/* Risk Level Badge */}
          <div className="text-center">
            <Badge 
              variant={totalScore >= 100 ? 'destructive' : totalScore > 0 ? 'secondary' : 'outline'}
              className="text-xs"
            >
              {riskLevel} Risk
            </Badge>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-4 gap-2">
            {Object.entries(bySeverity).map(([severity, items]) => (
              <div key={severity} className="text-center">
                <div 
                  className="text-lg font-bold"
                  style={{ color: severityConfig[severity as keyof typeof severityConfig].color }}
                >
                  {items.length}
                </div>
                <div className="text-[10px] text-muted-foreground capitalize">{severity}</div>
              </div>
            ))}
          </div>

          {/* Conflict List */}
          {conflicts.length > 0 && (
            <ScrollArea className="h-32">
              <div className="space-y-1.5">
                {conflicts.slice(0, 5).map(conflict => (
                  <button
                    key={conflict.id}
                    onClick={() => setSelectedConflict(conflict)}
                    className="w-full p-2 rounded-lg bg-muted/50 hover:bg-muted text-left transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: severityConfig[conflict.severity].color }}
                      />
                      <span className="text-xs font-medium truncate flex-1">
                        {conflictTypeLabels[conflict.conflict_type] || conflict.conflict_type}
                      </span>
                      <Eye className="h-3 w-3 text-muted-foreground" />
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          )}

          {conflicts.length === 0 && !isLoading && (
            <div className="text-center py-4 text-muted-foreground text-sm">
              No conflicts detected
            </div>
          )}
        </CardContent>
      </Card>

      {/* Conflict Detail Dialog */}
      <Dialog open={!!selectedConflict} onOpenChange={() => setSelectedConflict(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle 
                className="h-5 w-5" 
                style={{ color: selectedConflict ? severityConfig[selectedConflict.severity].color : undefined }}
              />
              Conflict Details
            </DialogTitle>
          </DialogHeader>

          {selectedConflict && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge 
                  variant="outline"
                  style={{ 
                    borderColor: severityConfig[selectedConflict.severity].color,
                    color: severityConfig[selectedConflict.severity].color,
                  }}
                >
                  {selectedConflict.severity.toUpperCase()}
                </Badge>
                <Badge variant="secondary">
                  {conflictTypeLabels[selectedConflict.conflict_type]}
                </Badge>
              </div>

              <p className="text-sm text-foreground">{selectedConflict.description}</p>

              {selectedConflict.evidence && Object.keys(selectedConflict.evidence).length > 0 && (
                <div className="bg-muted/50 rounded-lg p-3 space-y-1">
                  <div className="text-xs font-medium text-muted-foreground mb-2">Evidence</div>
                  {Object.entries(selectedConflict.evidence).map(([key, value]) => (
                    <div key={key} className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{key.replace(/_/g, ' ')}</span>
                      <span className="font-mono">{String(value)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => dismissConflict(selectedConflict.id)}
                >
                  Dismiss
                </Button>
                <Button 
                  size="sm" 
                  className="flex-1"
                  onClick={() => {
                    onConflictClick?.(selectedConflict);
                    setSelectedConflict(null);
                  }}
                >
                  Investigate
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export default ConflictRadar;
