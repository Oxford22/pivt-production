/**
 * Pipeline Real-time Subscription Hooks
 * 
 * Provides hooks for subscribing to real-time pipeline state changes
 * for the "Magic Moment" demo experience.
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';

// Pipeline stage type
export type PipelineStage = 
  | 'ingested'
  | 'classifying'
  | 'classified'
  | 'extracting'
  | 'extracted'
  | 'validating'
  | 'validated'
  | 'calculating_impact'
  | 'complete'
  | 'failed';

export interface PipelineState {
  id: string;
  document_id: string;
  deal_id: string;
  stage: PipelineStage;
  stage_started_at: string;
  stage_completed_at: string | null;
  stage_metadata: Record<string, any>;
  error_message: string | null;
}

export interface StageHistoryEntry {
  stage: PipelineStage;
  timestamp: Date;
  metadata?: Record<string, any>;
}

/**
 * Hook to subscribe to pipeline state changes for a document
 */
export function usePipelineState(documentId: string | null) {
  const [currentStage, setCurrentStage] = useState<PipelineStage | null>(null);
  const [stageHistory, setStageHistory] = useState<StageHistoryEntry[]>([]);
  const [metadata, setMetadata] = useState<Record<string, any>>({});
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!documentId) {
      setIsLoading(false);
      return;
    }

    // Fetch initial state
    const fetchInitialState = async () => {
      try {
        const { data, error: fetchError } = await supabase
          .from('pipeline_state' as any)
          .select('*')
          .eq('document_id', documentId)
          .order('created_at', { ascending: true });

        if (fetchError) {
          console.error('Error fetching pipeline state:', fetchError);
          setError(fetchError.message);
        } else if (data && data.length > 0) {
          const history = data.map((state: any) => ({
            stage: state.stage as PipelineStage,
            timestamp: new Date(state.stage_started_at),
            metadata: state.stage_metadata,
          }));
          setStageHistory(history);
          
          const latestState = data[data.length - 1] as any;
          setCurrentStage(latestState.stage as PipelineStage);
          setMetadata(latestState.stage_metadata || {});
        }
      } catch (err) {
        console.error('Error in fetchInitialState:', err);
      }
      setIsLoading(false);
    };

    fetchInitialState();

    // Subscribe to real-time updates
    const channel = supabase
      .channel(`pipeline:${documentId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'pipeline_state',
          filter: `document_id=eq.${documentId}`,
        },
        (payload: any) => {
          const newState = payload.new as PipelineState;
          setCurrentStage(newState.stage);
          setMetadata(newState.stage_metadata || {});
          setStageHistory(prev => [
            ...prev,
            {
              stage: newState.stage,
              timestamp: new Date(newState.stage_started_at),
              metadata: newState.stage_metadata,
            },
          ]);
          
          if (newState.error_message) {
            setError(newState.error_message);
          }
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [documentId]);

  return {
    currentStage,
    stageHistory,
    metadata,
    error,
    isLoading,
  };
}

/**
 * Hook to subscribe to discrepancies for a deal
 */
export interface Discrepancy {
  id: string;
  deal_id: string;
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  source1_document_id: string;
  source1_document_type: string;
  source1_field: string;
  source1_value: string;
  source2_document_id: string;
  source2_document_type: string;
  source2_field: string;
  source2_value: string;
  description: string;
  impact: string;
  financial_impact: number;
  status: 'open' | 'resolved' | 'ignored';
  resolution?: string;
  resolved_by?: string;
  resolved_at?: string;
  created_at: string;
  isNew?: boolean; // For animation
}

export function useDiscrepanciesRealtime(dealId: string | null) {
  const [discrepancies, setDiscrepancies] = useState<Discrepancy[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!dealId) {
      setIsLoading(false);
      return;
    }

    // Fetch initial discrepancies
    const fetchDiscrepancies = async () => {
      try {
        const { data, error } = await supabase
          .from('deal_discrepancies')
          .select('*')
          .eq('deal_id', dealId)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Error fetching discrepancies:', error);
        } else {
          setDiscrepancies((data as unknown as Discrepancy[]) || []);
        }
      } catch (err) {
        console.error('Error in fetchDiscrepancies:', err);
      }
      setIsLoading(false);
    };

    fetchDiscrepancies();

    // Subscribe to new discrepancies
    const channel = supabase
      .channel(`discrepancies:${dealId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'discrepancies',
          filter: `deal_id=eq.${dealId}`,
        },
        (payload: any) => {
          const newDiscrepancy = {
            ...payload.new,
            isNew: true, // Flag for entrance animation
          } as Discrepancy;
          
          setDiscrepancies(prev => [newDiscrepancy, ...prev]);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'discrepancies',
          filter: `deal_id=eq.${dealId}`,
        },
        (payload: any) => {
          setDiscrepancies(prev =>
            prev.map(d => (d.id === payload.new.id ? { ...d, ...payload.new } : d))
          );
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [dealId]);

  const markAsViewed = useCallback((id: string) => {
    setDiscrepancies(prev =>
      prev.map(d => (d.id === id ? { ...d, isNew: false } : d))
    );
  }, []);

  return {
    discrepancies,
    isLoading,
    markAsViewed,
  };
}

/**
 * Hook to subscribe to deal readiness score changes
 */
export interface DealMetrics {
  id: string;
  name: string;
  readiness_score: number;
  open_discrepancies_count: number;
  total_financial_risk: number;
  estimated_delay_days: number;
  last_analysis_at: string | null;
}

export function useDealMetrics(dealId: string | null) {
  const [metrics, setMetrics] = useState<DealMetrics | null>(null);
  const [previousScore, setPreviousScore] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!dealId) {
      setIsLoading(false);
      return;
    }

    // Fetch initial metrics
    const fetchMetrics = async () => {
      try {
        const { data, error } = await supabase
          .from('deals')
          .select('id, name')
          .eq('id', dealId)
          .single();

        if (error) {
          console.error('Error fetching deal metrics:', error);
        } else {
          // Map available fields to metrics interface
          const metrics: DealMetrics = {
            id: data?.id || '',
            name: data?.name || '',
            readiness_score: 0,
            open_discrepancies_count: 0,
            total_financial_risk: 0,
            estimated_delay_days: 0,
            last_analysis_at: null,
          };
          setMetrics(metrics);
          setPreviousScore(0);
        }
      } catch (err) {
        console.error('Error in fetchMetrics:', err);
      }
      setIsLoading(false);
    };

    fetchMetrics();

    // Subscribe to deal updates
    const channel = supabase
      .channel(`deal:${dealId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'deals',
          filter: `id=eq.${dealId}`,
        },
        (payload: any) => {
          setMetrics(prev => {
            if (prev) {
              setPreviousScore(prev.readiness_score);
            }
            return {
              ...prev,
              ...payload.new,
            } as DealMetrics;
          });
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [dealId]);

  return {
    metrics,
    previousScore,
    scoreChange: metrics && previousScore !== null ? metrics.readiness_score - previousScore : 0,
    isLoading,
  };
}

/**
 * Hook to subscribe to document extractions
 */
export interface DocumentExtraction {
  id: string;
  document_id: string;
  document_type: string;
  extracted_data: Record<string, any>;
  confidence_scores: Record<string, number>;
  overall_confidence: number;
  extracted_at: string;
}

export function useDocumentExtractions(dealId: string | null) {
  const [extractions, setExtractions] = useState<DocumentExtraction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!dealId) {
      setIsLoading(false);
      return;
    }

    // Fetch initial extractions
    const fetchExtractions = async () => {
      try {
        const { data, error } = await supabase
          .from('deal_documents')
          .select('id, file_name, file_type, extracted_data, extraction_confidence, extraction_status, created_at')
          .eq('deal_id', dealId)
          .not('extracted_data', 'is', null)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Error fetching extractions:', error);
        } else {
          // Map to DocumentExtraction interface
          const extractions: DocumentExtraction[] = (data || []).map((doc: any) => ({
            id: doc.id,
            document_id: doc.id,
            document_type: doc.file_type || 'unknown',
            extracted_data: doc.extracted_data || {},
            confidence_scores: {},
            overall_confidence: doc.extraction_confidence || 0,
            extracted_at: doc.created_at,
          }));
          setExtractions(extractions);
        }
      } catch (err) {
        console.error('Error in fetchExtractions:', err);
      }
      setIsLoading(false);
    };

    fetchExtractions();

    // Subscribe to new extractions
    const channel = supabase
      .channel(`extractions:${dealId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'document_extractions',
        },
        async (payload: any) => {
          // Check if this extraction belongs to our deal
          const { data: doc } = await supabase
            .from('deal_documents')
            .select('deal_id')
            .eq('id', payload.new.id)
            .single();

          if (doc?.deal_id === dealId) {
            const extraction: DocumentExtraction = {
              id: payload.new.id,
              document_id: payload.new.id,
              document_type: payload.new.file_type || 'unknown',
              extracted_data: payload.new.extracted_data || {},
              confidence_scores: {},
              overall_confidence: payload.new.extraction_confidence || 0,
              extracted_at: payload.new.created_at,
            };
            setExtractions(prev => [extraction, ...prev]);
          }
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [dealId]);

  return {
    extractions,
    isLoading,
  };
}

/**
 * Hook to subscribe to notifications for current user
 */
export interface Notification {
  id: string;
  user_id: string;
  deal_id: string | null;
  notification_type: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  metadata: Record<string, any>;
  read_at: string | null;
  created_at: string;
}

export function useNotificationsRealtime() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    // Fetch initial notifications
    const fetchNotifications = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setIsLoading(false);
          return;
        }

        // Use audit_log as a proxy for notifications since notifications table doesn't exist
        const { data, error } = await supabase
          .from('audit_log')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(50);

        if (error) {
          console.error('Error fetching notifications:', error);
        } else {
          // Map audit_log to Notification interface
          const notifs: Notification[] = (data || []).map((log: any) => ({
            id: log.id,
            user_id: log.user_id,
            deal_id: log.deal_id,
            notification_type: log.action_type,
            title: log.action_type,
            message: log.action_description,
            severity: 'info' as const,
            metadata: log.metadata || {},
            read_at: null,
            created_at: log.created_at,
          }));
          setNotifications(notifs);
          setUnreadCount(notifs.filter(n => !n.read_at).length);
        }
      } catch (err) {
        console.error('Error in fetchNotifications:', err);
      }
      setIsLoading(false);
    };

    fetchNotifications();

    // Subscribe to new notifications
    const setupSubscription = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const channel = supabase
        .channel(`notifications:${user.id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`,
          },
          (payload: any) => {
            setNotifications(prev => [payload.new as Notification, ...prev]);
            setUnreadCount(prev => prev + 1);
          }
        )
        .subscribe();

      channelRef.current = channel;
    };

    setupSubscription();

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, []);

  const markAsRead = useCallback(async (notificationId: string) => {
    const { error } = await supabase
      .from('notifications' as any)
      .update({ read_at: new Date().toISOString() })
      .eq('id', notificationId);

    if (!error) {
      setNotifications(prev =>
        prev.map(n => (n.id === notificationId ? { ...n, read_at: new Date().toISOString() } : n))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('notifications' as any)
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .is('read_at', null);

    if (!error) {
      setNotifications(prev =>
        prev.map(n => ({ ...n, read_at: n.read_at || new Date().toISOString() }))
      );
      setUnreadCount(0);
    }
  }, []);

  return {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
  };
}
