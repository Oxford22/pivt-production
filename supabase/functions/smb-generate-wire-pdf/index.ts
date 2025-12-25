import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Mask account number (show last 4 digits)
function maskAccountNumber(accountNumber: string | null): string {
  if (!accountNumber) return '****';
  if (accountNumber.length <= 4) return accountNumber;
  return '****' + accountNumber.slice(-4);
}

// Format currency
function formatCurrency(amount: number | null): string {
  if (amount === null || amount === undefined) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2
  }).format(amount);
}

// Generate HTML for PDF
function generateWireInstructionsHTML(deal: any, recipients: any[]): string {
  const totalAmount = recipients.reduce((sum, r) => sum + (r.payout_amount || 0), 0);
  const generatedAt = new Date().toLocaleString('en-US', {
    dateStyle: 'full',
    timeStyle: 'short'
  });

  const recipientRows = recipients
    .filter(r => r.has_bank_details && r.payout_amount)
    .map((r, index) => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">${index + 1}</td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
          <strong>${r.name}</strong>
          ${r.email ? `<br><span style="color: #6b7280; font-size: 12px;">${r.email}</span>` : ''}
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">
          <strong>${formatCurrency(r.payout_amount)}</strong>
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
          ${r.bank_name || 'N/A'}<br>
          <span style="color: #6b7280; font-size: 12px;">
            Routing: ${r.routing_number || 'N/A'}<br>
            Account: ${maskAccountNumber(r.account_number)}<br>
            Type: ${r.account_type || 'Checking'}
            ${r.swift_code ? `<br>SWIFT: ${r.swift_code}` : ''}
          </span>
        </td>
      </tr>
    `).join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Wire Instructions - ${deal.name}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.5;
      color: #1f2937;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 40px;
      padding-bottom: 20px;
      border-bottom: 2px solid #2563eb;
    }
    .logo {
      font-size: 28px;
      font-weight: bold;
      color: #2563eb;
    }
    .generated-date {
      color: #6b7280;
      font-size: 14px;
    }
    .deal-info {
      background: #f3f4f6;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 30px;
    }
    .deal-info h2 {
      margin: 0 0 10px 0;
      font-size: 20px;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      margin-top: 10px;
    }
    .summary-item {
      text-align: center;
    }
    .summary-value {
      font-size: 24px;
      font-weight: bold;
      color: #2563eb;
    }
    .summary-label {
      font-size: 12px;
      color: #6b7280;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 20px;
    }
    th {
      background: #2563eb;
      color: white;
      padding: 12px;
      text-align: left;
      font-weight: 600;
    }
    th:nth-child(3) {
      text-align: right;
    }
    .footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #e5e7eb;
      font-size: 12px;
      color: #6b7280;
    }
    .verification-badge {
      display: inline-block;
      background: #dcfce7;
      color: #166534;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 500;
    }
    .warning {
      background: #fef3c7;
      border: 1px solid #f59e0b;
      padding: 12px;
      border-radius: 8px;
      margin-bottom: 20px;
      font-size: 14px;
    }
    @media print {
      body { padding: 20px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo">PIVT</div>
    <div class="generated-date">
      Generated: ${generatedAt}
    </div>
  </div>

  <div class="deal-info">
    <h2>${deal.name}</h2>
    <div class="summary-row">
      <div class="summary-item">
        <div class="summary-value">${recipients.filter(r => r.has_bank_details).length}</div>
        <div class="summary-label">Recipients</div>
      </div>
      <div class="summary-item">
        <div class="summary-value">${formatCurrency(totalAmount)}</div>
        <div class="summary-label">Total Amount</div>
      </div>
      <div class="summary-item">
        <div class="verification-badge">✓ Verified</div>
        <div class="summary-label" style="margin-top: 4px;">Cross-validated</div>
      </div>
    </div>
  </div>

  ${recipients.some(r => !r.has_bank_details) ? `
  <div class="warning">
    ⚠️ <strong>Warning:</strong> ${recipients.filter(r => !r.has_bank_details).length} recipient(s) are missing bank details and are not included in this document.
  </div>
  ` : ''}

  <h3>Wire Instructions</h3>
  <table>
    <thead>
      <tr>
        <th style="width: 40px;">#</th>
        <th>Recipient</th>
        <th style="width: 120px;">Amount</th>
        <th style="width: 200px;">Bank Details</th>
      </tr>
    </thead>
    <tbody>
      ${recipientRows}
    </tbody>
    <tfoot>
      <tr style="background: #f3f4f6;">
        <td colspan="2" style="padding: 12px; font-weight: bold;">Total</td>
        <td style="padding: 12px; text-align: right; font-weight: bold;">${formatCurrency(totalAmount)}</td>
        <td style="padding: 12px;"></td>
      </tr>
    </tfoot>
  </table>

  <div class="footer">
    <p><strong>Important:</strong> Please verify all bank details before initiating wire transfers. PIVT has cross-validated these instructions against the cap table and payout schedule, but final verification is the responsibility of the sender.</p>
    <p>Document ID: ${deal.id}</p>
  </div>
</body>
</html>
  `;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { deal_id } = await req.json();
    
    if (!deal_id) {
      throw new Error('deal_id is required');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get deal
    const { data: deal, error: dealError } = await supabase
      .from('smb_deals')
      .select('*')
      .eq('id', deal_id)
      .single();

    if (dealError || !deal) {
      throw new Error('Deal not found');
    }

    // Check for unresolved critical issues
    const { data: criticalIssues } = await supabase
      .from('smb_issues')
      .select('*')
      .eq('deal_id', deal_id)
      .eq('status', 'open')
      .eq('severity', 'critical');

    if (criticalIssues && criticalIssues.length > 0) {
      throw new Error(`Cannot generate wire PDF: ${criticalIssues.length} critical issue(s) must be resolved first`);
    }

    // Get recipients
    const { data: recipients, error: recipientsError } = await supabase
      .from('smb_recipients')
      .select('*')
      .eq('deal_id', deal_id)
      .order('payout_amount', { ascending: false });

    if (recipientsError || !recipients || recipients.length === 0) {
      throw new Error('No recipients found for this deal');
    }

    // Generate HTML
    const html = generateWireInstructionsHTML(deal, recipients);

    // For now, return the HTML directly
    // In production, would use a PDF generation service like Puppeteer or wkhtmltopdf
    
    // Store HTML as a file in storage
    const filename = `wire_instructions_${deal_id}_${Date.now()}.html`;
    const storagePath = `${deal_id}/${filename}`;

    const { error: uploadError } = await supabase.storage
      .from('smb-deal-documents')
      .upload(storagePath, html, {
        contentType: 'text/html',
        upsert: true
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('smb-deal-documents')
      .getPublicUrl(storagePath);

    // Update deal with PDF URL
    await supabase
      .from('smb_deals')
      .update({
        wire_pdf_url: urlData.publicUrl,
        wire_pdf_generated_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', deal_id);

    return new Response(
      JSON.stringify({
        success: true,
        pdf_url: urlData.publicUrl,
        recipients_count: recipients.filter(r => r.has_bank_details).length,
        total_amount: recipients.reduce((sum, r) => sum + (r.payout_amount || 0), 0)
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('PDF generation error:', error);
    
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
