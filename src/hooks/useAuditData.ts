import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface AuditEvent {
  id: string;
  timestamp: string;
  user: string;
  userId: string;
  action: string;
  object: string;
  objectId: string;
  result: 'Success' | 'Warning' | 'Error';
  severity: 'info' | 'warning' | 'error';
  details: string;
  hash: string;
  dealId: string | null;
  metadata: Record<string, any> | null;
}

interface AuditLogRow {
  id: string;
  user_id: string;
  action_type: string;
  action_description: string;
  entity_type: string | null;
  entity_id: string | null;
  deal_id: string | null;
  metadata: Record<string, any> | null;
  created_at: string;
}

interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string;
}

// Map action types to severity
function getSeverityFromAction(actionType: string): 'info' | 'warning' | 'error' {
  const errorActions = ['payment_failed', 'kyc_rejected', 'deal_rejected', 'blocker_created', 'error'];
  const warningActions = ['kyc_flagged', 'discrepancy_detected', 'approval_pending', 'warning'];
  
  if (errorActions.some(a => actionType.toLowerCase().includes(a))) return 'error';
  if (warningActions.some(a => actionType.toLowerCase().includes(a))) return 'warning';
  return 'info';
}

// Map action types to result
function getResultFromSeverity(severity: 'info' | 'warning' | 'error'): 'Success' | 'Warning' | 'Error' {
  switch (severity) {
    case 'error': return 'Error';
    case 'warning': return 'Warning';
    default: return 'Success';
  }
}

// Format action type for display
function formatAction(actionType: string): string {
  return actionType
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// Generate a deterministic hash from the log entry
function generateHash(log: AuditLogRow): string {
  const data = `${log.id}${log.created_at}${log.action_type}`;
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36) + log.id.slice(0, 8);
}

export function useAuditData() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    async function fetchAuditData() {
      setIsLoading(true);
      setError(null);
      
      try {
        // Fetch audit logs
        const { data: logs, error: logsError } = await supabase
          .from('audit_log')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(500);

        if (logsError) throw logsError;

        if (!logs || logs.length === 0) {
          setEvents([]);
          setIsLoading(false);
          return;
        }

        // Get unique user IDs
        const userIds = [...new Set(logs.map(l => l.user_id))];
        
        // Fetch profiles for user names
        const { data: profileData } = await supabase
          .from('profiles')
          .select('id, full_name, email')
          .in('id', userIds);

        const profileMap = new Map<string, string>();
        profileData?.forEach(p => {
          profileMap.set(p.id, p.full_name || p.email.split('@')[0]);
        });
        setProfiles(profileMap);

        // Transform to UI format
        const transformed: AuditEvent[] = logs.map((log: AuditLogRow) => {
          const severity = getSeverityFromAction(log.action_type);
          const userName = profileMap.get(log.user_id) || 'System';
          
          return {
            id: log.id,
            timestamp: new Date(log.created_at).toLocaleString('en-US', {
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: false
            }).replace(',', ''),
            user: userName,
            userId: log.user_id,
            action: formatAction(log.action_type),
            object: log.entity_type ? formatAction(log.entity_type) : 'System',
            objectId: log.entity_id ? `${log.entity_type?.toUpperCase() || 'SYS'}-${log.entity_id.slice(0, 8)}` : 'N/A',
            result: getResultFromSeverity(severity),
            severity,
            details: log.action_description,
            hash: generateHash(log),
            dealId: log.deal_id,
            metadata: log.metadata
          };
        });

        setEvents(transformed);
      } catch (err) {
        console.error('[useAuditData] Error fetching audit logs:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch audit logs');
        setEvents([]);
      } finally {
        setIsLoading(false);
      }
    }

    fetchAuditData();
  }, []);

  // Get unique values for filters
  const filterOptions = useMemo(() => {
    const users = [...new Set(events.map(e => e.user))];
    const actions = [...new Set(events.map(e => e.action))];
    const dealIds = [...new Set(events.filter(e => e.dealId).map(e => e.dealId!))];
    
    return { users, actions, dealIds };
  }, [events]);

  return { 
    events, 
    isLoading, 
    error,
    filterOptions,
    profiles
  };
}
