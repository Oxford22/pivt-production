/**
 * Notify Team Edge Function
 * 
 * Sends real-time notifications to deal team members.
 * Creates notification records and broadcasts via Supabase Realtime.
 * 
 * POST /notify-team
 * Body: { deal_id: string, notification_type: string, data: object }
 * Returns: Notification IDs and delivery status
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import {
  getSupabaseClient,
  handleCors,
  errorResponse,
  successResponse,
} from '../_shared/utils.ts';

interface NotificationTemplate {
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
}

const NOTIFICATION_TEMPLATES: Record<string, (data: any, dealName: string) => NotificationTemplate> = {
  document_processed: (data, dealName) => ({
    title: 'Document Processed',
    message: `A document in "${dealName}" has been processed. Readiness score: ${data.readiness_score}${data.score_change ? ` (${data.score_change >= 0 ? '+' : ''}${data.score_change})` : ''}.`,
    severity: 'info',
  }),

  critical_discrepancies: (data, dealName) => ({
    title: `⚠️ Critical Issues Detected`,
    message: `${data.critical_count} critical issue${data.critical_count > 1 ? 's' : ''} found in "${dealName}". Financial risk: $${data.financial_risk?.toLocaleString() || 0}. Immediate review required.`,
    severity: 'critical',
  }),

  discrepancy_detected: (data, dealName) => ({
    title: 'New Discrepancy Detected',
    message: `A ${data.severity} discrepancy was found in "${dealName}": ${data.description}`,
    severity: data.severity === 'critical' ? 'critical' : data.severity === 'high' ? 'warning' : 'info',
  }),

  verification_complete: (data, dealName) => ({
    title: 'Verification Complete',
    message: `Recipient verification completed for "${dealName}". ${data.verified_count}/${data.total_count} recipients verified.`,
    severity: data.verified_count === data.total_count ? 'info' : 'warning',
  }),

  deal_ready: (data, dealName) => ({
    title: '✅ Deal Ready for Execution',
    message: `"${dealName}" has reached a readiness score of ${data.readiness_score}. All critical items resolved.`,
    severity: 'info',
  }),

  payment_initiated: (data, dealName) => ({
    title: 'Payment Initiated',
    message: `Payment of $${data.amount?.toLocaleString() || 0} initiated for "${dealName}" to ${data.recipient_name}.`,
    severity: 'info',
  }),

  payment_completed: (data, dealName) => ({
    title: 'Payment Completed',
    message: `Payment of $${data.amount?.toLocaleString() || 0} completed for "${dealName}" to ${data.recipient_name}. Reference: ${data.reference}`,
    severity: 'info',
  }),

  team_mention: (data, dealName) => ({
    title: 'You were mentioned',
    message: `${data.mentioned_by} mentioned you in "${dealName}": "${data.comment}"`,
    severity: 'info',
  }),
};

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    const { deal_id, notification_type, data = {}, specific_user_ids } = await req.json();

    if (!deal_id || !notification_type) {
      return errorResponse('Missing required fields: deal_id, notification_type');
    }

    const supabase = getSupabaseClient();

    // Get deal info
    const { data: deal, error: dealError } = await supabase
      .from('deals')
      .select('name')
      .eq('id', deal_id)
      .single();

    if (dealError || !deal) {
      console.error('Deal not found:', deal_id);
      return errorResponse('Deal not found', 404);
    }

    const dealName = deal.name || `Deal ${deal_id.slice(0, 8)}`;

    // Get team members to notify
    let userIds: string[] = [];

    if (specific_user_ids && specific_user_ids.length > 0) {
      // Notify specific users
      userIds = specific_user_ids;
    } else {
      // Get all deal team members
      const { data: teamMembers } = await supabase
        .from('deal_parties')
        .select('user_id, role, notification_preferences')
        .eq('deal_id', deal_id);

      if (teamMembers) {
        // Filter based on notification preferences
        userIds = teamMembers
          .filter(member => {
            // Check if user has opted out of this notification type
            const prefs = member.notification_preferences || {};
            const typeKey = notification_type.replace('_', '');
            return prefs[typeKey] !== false; // Default to true if not set
          })
          .map(member => member.user_id);
      }
    }

    if (userIds.length === 0) {
      return successResponse({
        success: true,
        message: 'No users to notify',
        notifications_created: 0,
      });
    }

    // Get notification template
    const templateFn = NOTIFICATION_TEMPLATES[notification_type];
    if (!templateFn) {
      return errorResponse(`Unknown notification type: ${notification_type}`);
    }

    const template = templateFn(data, dealName);

    // Create notifications for each user
    const notifications = userIds.map(userId => ({
      user_id: userId,
      deal_id,
      notification_type,
      title: template.title,
      message: template.message,
      severity: template.severity,
      metadata: {
        ...data,
        deal_name: dealName,
      },
      created_at: new Date().toISOString(),
    }));

    const { data: createdNotifications, error: insertError } = await supabase
      .from('notifications')
      .insert(notifications)
      .select('id, user_id');

    if (insertError) {
      console.error('Failed to create notifications:', insertError);
      return errorResponse('Failed to create notifications', 500);
    }

    // Broadcast to Supabase Realtime channel for instant UI updates
    // This is handled automatically by Supabase when inserting into the table
    // The frontend subscribes to the notifications table

    // For critical notifications, also broadcast to a deal-specific channel
    if (template.severity === 'critical') {
      // The frontend can subscribe to this channel for immediate alerts
      const channel = supabase.channel(`deal:${deal_id}`);
      await channel.send({
        type: 'broadcast',
        event: 'critical_alert',
        payload: {
          notification_type,
          title: template.title,
          message: template.message,
          data,
        },
      });
    }

    return successResponse({
      success: true,
      notifications_created: createdNotifications?.length || 0,
      notification_ids: createdNotifications?.map(n => n.id) || [],
      severity: template.severity,
    });

  } catch (error) {
    console.error('Notify team error:', error);
    return errorResponse('Internal server error', 500);
  }
});
