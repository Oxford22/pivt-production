import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import {
  Shield,
  FileText,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  User,
  Building2,
  CreditCard,
  Eye,
  Filter,
  ChevronDown,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface AuditEntry {
  id: string;
  action_type: string;
  action_description: string;
  entity_type: string;
  entity_id: string;
  deal_id: string;
  user_id: string;
  user_name?: string;
  created_at: string;
  metadata?: Record<string, any>;
}

interface AuditTimelineProps {
  dealId?: string;
  recipientId?: string;
  limit?: number;
}

const ACTION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  compliance_check: Shield,
  compliance_override: AlertTriangle,
  kyc_verification: User,
  kyc_data_access: Eye,
  bank_verification: Building2,
  tax_form_upload: FileText,
  payment_initiated: CreditCard,
  payment_completed: CheckCircle2,
  payment_failed: XCircle,
  document_upload: FileText,
};

const ACTION_COLORS: Record<string, string> = {
  compliance_check: 'text-primary bg-primary/10',
  compliance_override: 'text-amber-500 bg-amber-500/10',
  kyc_verification: 'text-emerald-500 bg-emerald-500/10',
  kyc_data_access: 'text-blue-500 bg-blue-500/10',
  bank_verification: 'text-violet-500 bg-violet-500/10',
  tax_form_upload: 'text-cyan-500 bg-cyan-500/10',
  payment_initiated: 'text-amber-500 bg-amber-500/10',
  payment_completed: 'text-emerald-500 bg-emerald-500/10',
  payment_failed: 'text-destructive bg-destructive/10',
  document_upload: 'text-blue-500 bg-blue-500/10',
};

export function AuditTimeline({ dealId, recipientId, limit = 50 }: AuditTimelineProps) {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [expandedEntries, setExpandedEntries] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchAuditEntries();
  }, [dealId, recipientId]);

  const fetchAuditEntries = async () => {
    setIsLoading(true);
    try {
      let query = supabase
        .from('audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (dealId) {
        query = query.eq('deal_id', dealId);
      }

      if (recipientId) {
        query = query.eq('entity_id', recipientId).eq('entity_type', 'recipient');
      }

      const { data, error } = await query;

      if (error) throw error;

      // Fetch user names
      const userIds = [...new Set((data || []).map(d => d.user_id))];
      const { data: users } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds);

      const userMap = new Map((users || []).map(u => [u.id, u.full_name]));

      const enrichedEntries = (data || []).map(entry => ({
        ...entry,
        user_name: userMap.get(entry.user_id) || 'Unknown User',
        metadata: entry.metadata as Record<string, any> | undefined,
      }));

      setEntries(enrichedEntries);
    } catch (err) {
      console.error('Failed to fetch audit entries:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleEntryExpanded = (id: string) => {
    setExpandedEntries(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const uniqueActionTypes = [...new Set(entries.map(e => e.action_type))];

  const filteredEntries = selectedTypes.length > 0
    ? entries.filter(e => selectedTypes.includes(e.action_type))
    : entries;

  const formatActionType = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  };

  return (
    <Card className="bg-card/50 backdrop-blur border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Audit Timeline
          </CardTitle>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filter
                {selectedTypes.length > 0 && (
                  <Badge variant="secondary" className="ml-2 h-5 px-1.5">
                    {selectedTypes.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {uniqueActionTypes.map(type => (
                <DropdownMenuCheckboxItem
                  key={type}
                  checked={selectedTypes.includes(type)}
                  onCheckedChange={(checked) => {
                    setSelectedTypes(prev =>
                      checked
                        ? [...prev, type]
                        : prev.filter(t => t !== type)
                    );
                  }}
                >
                  {formatActionType(type)}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[500px] pr-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Clock className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No audit entries found
            </div>
          ) : (
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />

              <div className="space-y-4">
                <AnimatePresence>
                  {filteredEntries.map((entry, index) => {
                    const Icon = ACTION_ICONS[entry.action_type] || Clock;
                    const colorClass = ACTION_COLORS[entry.action_type] || 'text-muted-foreground bg-muted';
                    const isExpanded = expandedEntries.has(entry.id);

                    return (
                      <motion.div
                        key={entry.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ delay: index * 0.03 }}
                        className="relative pl-10"
                      >
                        {/* Icon */}
                        <div className={cn(
                          'absolute left-0 top-1 h-8 w-8 rounded-full flex items-center justify-center',
                          colorClass
                        )}>
                          <Icon className="h-4 w-4" />
                        </div>

                        {/* Content */}
                        <div
                          className={cn(
                            'p-3 rounded-lg bg-background/50 border border-border/50',
                            'hover:border-primary/30 transition-colors cursor-pointer'
                          )}
                          onClick={() => entry.metadata && toggleEntryExpanded(entry.id)}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-sm">
                                  {formatActionType(entry.action_type)}
                                </span>
                                <Badge variant="outline" className="text-xs">
                                  {entry.entity_type}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground mt-1">
                                {entry.action_description}
                              </p>
                              <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <User className="h-3 w-3" />
                                  {entry.user_name}
                                </span>
                                <span>
                                  {format(new Date(entry.created_at), 'MMM d, yyyy h:mm a')}
                                </span>
                              </div>
                            </div>
                            {entry.metadata && (
                              <ChevronDown
                                className={cn(
                                  'h-4 w-4 text-muted-foreground transition-transform',
                                  isExpanded && 'rotate-180'
                                )}
                              />
                            )}
                          </div>

                          {/* Expanded metadata */}
                          <AnimatePresence>
                            {isExpanded && entry.metadata && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="mt-3 pt-3 border-t border-border/50">
                                  <p className="text-xs font-medium text-muted-foreground mb-2">
                                    Details
                                  </p>
                                  <div className="grid grid-cols-2 gap-2 text-xs">
                                    {Object.entries(entry.metadata).map(([key, value]) => (
                                      <div key={key} className="flex justify-between">
                                        <span className="text-muted-foreground">
                                          {key.replace(/_/g, ' ')}
                                        </span>
                                        <span className="font-mono">
                                          {typeof value === 'object'
                                            ? JSON.stringify(value)
                                            : String(value)
                                          }
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
