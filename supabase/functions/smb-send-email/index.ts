import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Email templates
const EMAIL_TEMPLATES = {
  welcome: {
    subject: 'Welcome to PIVT - Your first deal is free!',
    html: (data: any) => `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #2563eb; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">PIVT</h1>
        </div>
        <div style="padding: 30px;">
          <h2>Welcome, ${data.name || 'there'}!</h2>
          <p>Thanks for signing up for PIVT. You're now ready to verify wire instructions and catch costly errors before they happen.</p>
          <p><strong>Your first deal is completely free.</strong> No credit card required.</p>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Getting Started</h3>
            <ol style="padding-left: 20px;">
              <li>Create a new deal</li>
              <li>Upload your cap table and payout schedule</li>
              <li>Review detected issues</li>
              <li>Download verified wire instructions</li>
            </ol>
          </div>
          <a href="${data.dashboard_url}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 500;">Go to Dashboard</a>
        </div>
        <div style="padding: 20px; background: #f9fafb; text-align: center; font-size: 12px; color: #6b7280;">
          <p>PIVT - Wire Instruction Verification</p>
        </div>
      </div>
    `
  },

  deal_created: {
    subject: 'New Deal Created - Upload Documents to Continue',
    html: (data: any) => `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #2563eb; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">PIVT</h1>
        </div>
        <div style="padding: 30px;">
          <h2>Deal Created: ${data.deal_name}</h2>
          <p>Your deal has been created. Next, upload your documents to start the verification process.</p>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Required Documents</h3>
            <ul style="padding-left: 20px;">
              <li><strong>Cap Table</strong> - Excel or PDF showing shareholders and ownership</li>
              <li><strong>Payout Schedule</strong> - Excel or PDF with payment amounts and bank details</li>
            </ul>
          </div>
          <a href="${data.deal_url}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 500;">Upload Documents</a>
        </div>
      </div>
    `
  },

  issues_detected: {
    subject: '⚠️ Issues Detected - Review Required',
    html: (data: any) => `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #2563eb; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">PIVT</h1>
        </div>
        <div style="padding: 30px;">
          <h2>Issues Detected in ${data.deal_name}</h2>
          <p>Our cross-validation found ${data.issues_count} issue(s) that need your attention.</p>
          <div style="background: #fef2f2; border: 1px solid #ef4444; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #dc2626;">Critical Issues: ${data.critical_count}</h3>
            <p style="margin-bottom: 0;">These must be resolved before generating wire instructions.</p>
          </div>
          <a href="${data.deal_url}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 500;">Review Issues</a>
        </div>
      </div>
    `
  },

  deal_ready: {
    subject: '✅ Deal Ready - Generate Wire Instructions',
    html: (data: any) => `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #2563eb; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">PIVT</h1>
        </div>
        <div style="padding: 30px;">
          <h2>🎉 ${data.deal_name} is Ready!</h2>
          <p>All issues have been resolved. You can now generate verified wire instructions.</p>
          <div style="background: #f0fdf4; border: 1px solid #22c55e; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #16a34a;">Summary</h3>
            <p>Recipients: ${data.recipients_count}<br>Total Amount: ${data.total_amount}</p>
          </div>
          <a href="${data.deal_url}" style="display: inline-block; background: #22c55e; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 500;">Generate Wire PDF</a>
        </div>
      </div>
    `
  },

  payment_confirmation: {
    subject: 'Payment Confirmed - PIVT Deal Verification',
    html: (data: any) => `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #2563eb; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">PIVT</h1>
        </div>
        <div style="padding: 30px;">
          <h2>Payment Confirmed</h2>
          <p>Thank you for your payment. Your deal verification is now complete.</p>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0;"><strong>Deal:</strong> ${data.deal_name}<br><strong>Amount:</strong> $499.00</p>
          </div>
          <a href="${data.deal_url}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 500;">View Deal</a>
        </div>
      </div>
    `
  },

  payment_failed: {
    subject: '⚠️ Payment Failed - Action Required',
    html: (data: any) => `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #2563eb; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">PIVT</h1>
        </div>
        <div style="padding: 30px;">
          <h2>Payment Failed</h2>
          <p>We were unable to process your payment. Please update your payment method to continue using PIVT.</p>
          <a href="${data.settings_url}" style="display: inline-block; background: #ef4444; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 500;">Update Payment Method</a>
        </div>
      </div>
    `
  }
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { type, deal_id, user_id, custom_data } = await req.json();
    
    if (!type) {
      throw new Error('Email type is required');
    }

    const resendKey = Deno.env.get('RESEND_API_KEY');
    if (!resendKey) {
      console.log('Resend not configured, skipping email');
      return new Response(
        JSON.stringify({ success: true, skipped: true, reason: 'Email not configured' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get user/deal data
    let recipientEmail = '';
    let templateData: any = { ...custom_data };

    if (user_id) {
      const { data: profile } = await supabase
        .from('smb_profiles')
        .select('*')
        .eq('id', user_id)
        .single();

      if (profile) {
        recipientEmail = profile.email;
        templateData.name = profile.full_name;
        templateData.dashboard_url = `${Deno.env.get('APP_URL') || 'https://pivt.app'}/smb/dashboard`;
        templateData.settings_url = `${Deno.env.get('APP_URL') || 'https://pivt.app'}/smb/settings`;
      }
    }

    if (deal_id) {
      const { data: deal } = await supabase
        .from('smb_deals')
        .select('*, smb_profiles!inner(*)')
        .eq('id', deal_id)
        .single();

      if (deal) {
        recipientEmail = deal.smb_profiles.email;
        templateData.deal_name = deal.name;
        templateData.deal_url = `${Deno.env.get('APP_URL') || 'https://pivt.app'}/smb/deal/${deal_id}`;
        templateData.issues_count = deal.issues_count;
        templateData.critical_count = deal.issues_count; // Simplified
        templateData.recipients_count = deal.recipients_count;
        templateData.total_amount = new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD'
        }).format(deal.amount || 0);
      }
    }

    if (!recipientEmail) {
      throw new Error('Could not determine recipient email');
    }

    const template = EMAIL_TEMPLATES[type as keyof typeof EMAIL_TEMPLATES];
    if (!template) {
      throw new Error(`Unknown email type: ${type}`);
    }

    // Send email via Resend
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'PIVT <noreply@pivt.app>',
        to: [recipientEmail],
        subject: template.subject,
        html: template.html(templateData),
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Resend error: ${error}`);
    }

    const result = await response.json();

    return new Response(
      JSON.stringify({ success: true, email_id: result.id }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Email error:', error);
    
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
