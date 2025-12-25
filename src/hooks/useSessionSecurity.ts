/**
 * Session security management hook
 * Handles session timeout, re-authentication, and device management
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

const SESSION_TIMEOUT_MS = 8 * 60 * 60 * 1000; // 8 hours
const ACTIVITY_CHECK_INTERVAL_MS = 60 * 1000; // 1 minute
const REAUTH_REQUIRED_ACTIONS = ['payment_initiate', 'payment_approve', 'integration_manage'];

interface SessionInfo {
  lastActivity: number;
  sessionStart: number;
  deviceId: string;
}

export function useSessionSecurity() {
  const { user, signOut } = useAuth();
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);
  const [showReauthModal, setShowReauthModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const reauthCallbackRef = useRef<(() => void) | null>(null);

  // Generate or retrieve device ID
  const getDeviceId = (): string => {
    let deviceId = localStorage.getItem('pivt_device_id');
    if (!deviceId) {
      deviceId = crypto.randomUUID();
      localStorage.setItem('pivt_device_id', deviceId);
    }
    return deviceId;
  };

  // Update last activity timestamp
  const updateActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
    if (sessionInfo) {
      setSessionInfo((prev) => prev ? { ...prev, lastActivity: Date.now() } : null);
    }
  }, [sessionInfo]);

  // Check if session has timed out
  const checkSessionTimeout = useCallback((): boolean => {
    const timeSinceActivity = Date.now() - lastActivityRef.current;
    return timeSinceActivity >= SESSION_TIMEOUT_MS;
  }, []);

  // Initialize session tracking
  useEffect(() => {
    if (!user) {
      setSessionInfo(null);
      return;
    }

    const deviceId = getDeviceId();
    setSessionInfo({
      lastActivity: Date.now(),
      sessionStart: Date.now(),
      deviceId,
    });

    // Track user activity
    const activityEvents = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    activityEvents.forEach((event) => {
      window.addEventListener(event, updateActivity, { passive: true });
    });

    // Periodic session check
    const intervalId = setInterval(() => {
      if (checkSessionTimeout()) {
        console.log('[SessionSecurity] Session timed out due to inactivity');
        handleSessionTimeout();
      }
    }, ACTIVITY_CHECK_INTERVAL_MS);

    return () => {
      activityEvents.forEach((event) => {
        window.removeEventListener(event, updateActivity);
      });
      clearInterval(intervalId);
    };
  }, [user, updateActivity, checkSessionTimeout]);

  // Handle session timeout
  const handleSessionTimeout = async () => {
    // Log the timeout
    if (user) {
      await logSecurityEvent('session_timeout', {
        userId: user.id,
        lastActivity: lastActivityRef.current,
      });
    }
    
    // Sign out
    await signOut();
  };

  // Log security events
  const logSecurityEvent = async (eventType: string, metadata: Record<string, unknown>) => {
    try {
      await supabase.functions.invoke('audit-logger', {
        body: {
          entry: {
            user_id: user?.id || 'anonymous',
            action_type: eventType,
            action_description: `Security event: ${eventType}`,
            entity_type: 'session',
            entity_id: sessionInfo?.deviceId || 'unknown',
            metadata,
          },
        },
      });
    } catch (error) {
      console.error('[SessionSecurity] Failed to log event:', error);
    }
  };

  // Check if action requires re-authentication
  const requiresReauth = (action: string): boolean => {
    return REAUTH_REQUIRED_ACTIONS.includes(action);
  };

  // Request re-authentication for sensitive action
  const requestReauth = (action: string, callback: () => void): boolean => {
    if (!requiresReauth(action)) {
      callback();
      return false;
    }

    // Check if recently authenticated (within 5 minutes)
    const lastAuth = localStorage.getItem('pivt_last_auth');
    if (lastAuth) {
      const timeSinceAuth = Date.now() - parseInt(lastAuth);
      if (timeSinceAuth < 5 * 60 * 1000) {
        callback();
        return false;
      }
    }

    setPendingAction(action);
    reauthCallbackRef.current = callback;
    setShowReauthModal(true);
    return true;
  };

  // Complete re-authentication
  const completeReauth = async (password: string): Promise<boolean> => {
    if (!user?.email) return false;

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: user.email,
        password,
      });

      if (error) {
        await logSecurityEvent('reauth_failed', {
          userId: user.id,
          action: pendingAction,
          error: error.message,
        });
        return false;
      }

      // Store last auth time
      localStorage.setItem('pivt_last_auth', Date.now().toString());

      await logSecurityEvent('reauth_success', {
        userId: user.id,
        action: pendingAction,
      });

      // Execute pending action
      if (reauthCallbackRef.current) {
        reauthCallbackRef.current();
        reauthCallbackRef.current = null;
      }

      setShowReauthModal(false);
      setPendingAction(null);
      return true;
    } catch (error) {
      console.error('[SessionSecurity] Reauth error:', error);
      return false;
    }
  };

  // Cancel re-authentication
  const cancelReauth = () => {
    setShowReauthModal(false);
    setPendingAction(null);
    reauthCallbackRef.current = null;
  };

  // Sign out from all devices
  const signOutAllDevices = async () => {
    try {
      await logSecurityEvent('sign_out_all_devices', {
        userId: user?.id,
        currentDevice: sessionInfo?.deviceId,
      });

      // Sign out globally
      await supabase.auth.signOut({ scope: 'global' });
      
      // Clear local storage
      localStorage.removeItem('pivt_device_id');
      localStorage.removeItem('pivt_last_auth');
    } catch (error) {
      console.error('[SessionSecurity] Sign out all devices error:', error);
      throw error;
    }
  };

  // Get session duration
  const getSessionDuration = (): number => {
    if (!sessionInfo) return 0;
    return Date.now() - sessionInfo.sessionStart;
  };

  // Get time until timeout
  const getTimeUntilTimeout = (): number => {
    const timeSinceActivity = Date.now() - lastActivityRef.current;
    return Math.max(0, SESSION_TIMEOUT_MS - timeSinceActivity);
  };

  return {
    sessionInfo,
    showReauthModal,
    pendingAction,
    requiresReauth,
    requestReauth,
    completeReauth,
    cancelReauth,
    signOutAllDevices,
    getSessionDuration,
    getTimeUntilTimeout,
    updateActivity,
    logSecurityEvent,
  };
}
