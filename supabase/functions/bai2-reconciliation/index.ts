import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface BAI2Request {
  action: string;
  dealId?: string;
  fileContent?: string;
  fileName?: string;
  transactionId?: string;
  paymentId?: string;
  confidence?: number;
}

// BAI2 Type Codes
const TYPE_CODES: Record<string, { description: string; type: 'credit' | 'debit' }> = {
  '115': { description: 'Lockbox Deposit', type: 'credit' },
  '165': { description: 'Preauthorized ACH Credit', type: 'credit' },
  '175': { description: 'ACH Credit', type: 'credit' },
  '195': { description: 'Incoming Wire Transfer', type: 'credit' },
  '455': { description: 'Preauthorized ACH Debit', type: 'debit' },
  '475': { description: 'ACH Debit', type: 'debit' },
  '495': { description: 'Outgoing Wire Transfer', type: 'debit' },
  '575': { description: 'Check Paid', type: 'debit' },
};

function parseBAI2(content: string) {
  const lines = content.split('\n').map(l => l.trim()).filter(l => l);
  const transactions: any[] = [];
  let currentAccount = '';
  let groupDate = '';
  
  for (const line of lines) {
    const recordType = line.substring(0, 2);
    const fields = line.substring(3).split(',').map(f => f.trim());
    
    if (recordType === '02') {
      groupDate = fields[4] || '';
    } else if (recordType === '03') {
      currentAccount = fields[0] || '';
    } else if (recordType === '16') {
      const typeCode = fields[0] || '';
      const typeInfo = TYPE_CODES[typeCode] || { description: 'Unknown', type: 'debit' };
      
      transactions.push({
        typeCode,
        typeDescription: typeInfo.description,
        isCredit: typeInfo.type === 'credit',
        amount: parseFloat(fields[1] || '0') / 100,
        fundsType: fields[2] || '',
        bankReference: fields[3] || '',
        customerReference: fields[4] || '',
        text: fields.slice(5).join(' '),
        accountNumber: currentAccount,
        transactionDate: groupDate
      });
    }
  }
  
  return transactions;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const request = await req.json() as BAI2Request;
    const { action } = request;

    switch (action) {
      case 'parse_file': {
        const { fileContent, fileName, dealId } = request;
        
        if (!fileContent) {
          throw new Error("fileContent required");
        }

        const transactions = parseBAI2(fileContent);
        
        // Calculate summary
        let totalCredits = 0;
        let totalDebits = 0;
        
        for (const txn of transactions) {
          if (txn.isCredit) {
            totalCredits += txn.amount;
          } else {
            totalDebits += txn.amount;
          }
        }

        // Store file record if dealId provided
        let fileId: string | null = null;
        if (dealId) {
          const { data: fileRecord } = await supabase
            .from('bai2_files')
            .insert({
              deal_id: dealId,
              file_name: fileName || 'upload.bai2',
              file_path: '',
              transaction_count: transactions.length,
              total_credits: totalCredits,
              total_debits: totalDebits,
              processed_at: new Date().toISOString()
            })
            .select()
            .single();
          
          fileId = fileRecord?.id;

          // Store transactions
          if (fileId) {
            for (const txn of transactions) {
              await supabase.from('bai2_transactions').insert({
                bai2_file_id: fileId,
                type_code: txn.typeCode,
                amount: txn.amount,
                funds_type: txn.fundsType,
                bank_reference: txn.bankReference,
                customer_reference: txn.customerReference,
                text_description: txn.text,
                transaction_date: txn.transactionDate ? 
                  `20${txn.transactionDate.substring(0,2)}-${txn.transactionDate.substring(2,4)}-${txn.transactionDate.substring(4,6)}` : 
                  null,
                match_status: 'unmatched'
              });
            }
          }
        }

        return new Response(
          JSON.stringify({
            fileId,
            transactions,
            summary: {
              totalCredits,
              totalDebits,
              creditCount: transactions.filter(t => t.isCredit).length,
              debitCount: transactions.filter(t => !t.isCredit).length,
              transactionCount: transactions.length
            }
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case 'run_reconciliation': {
        const { dealId } = request;
        
        if (!dealId) {
          throw new Error("dealId required for reconciliation");
        }

        // Get unmatched transactions
        const { data: transactions } = await supabase
          .from('bai2_transactions')
          .select(`
            *,
            bai2_files!inner(deal_id)
          `)
          .eq('bai2_files.deal_id', dealId)
          .eq('match_status', 'unmatched');

        // Get pending payments
        const { data: payments } = await supabase
          .from('payments')
          .select('id, amount, recipient_id, reference_number, payment_date, status')
          .eq('deal_id', dealId)
          .in('status', ['pending', 'processing', 'sent']);

        const matches: any[] = [];
        const exceptions: any[] = [];
        const matchedPaymentIds = new Set<string>();

        // Simple matching logic
        for (const txn of (transactions || [])) {
          // Only match outgoing wires
          if (txn.type_code !== '495') continue;

          let bestMatch: any = null;
          let bestScore = 0;

          for (const payment of (payments || [])) {
            if (matchedPaymentIds.has(payment.id)) continue;

            let score = 0;
            const amountDiff = Math.abs(txn.amount - Number(payment.amount));
            
            // Exact amount match
            if (amountDiff === 0) {
              score += 0.5;
            } else if (amountDiff < Number(payment.amount) * 0.01) {
              score += 0.3;
            }

            // Reference match
            if (txn.customer_reference && payment.reference_number) {
              if (txn.customer_reference.includes(payment.reference_number) ||
                  payment.reference_number.includes(txn.customer_reference)) {
                score += 0.4;
              }
            }

            if (score > bestScore) {
              bestScore = score;
              bestMatch = { payment, score };
            }
          }

          if (bestMatch && bestScore >= 0.5) {
            matches.push({
              transactionId: txn.id,
              paymentId: bestMatch.payment.id,
              confidence: bestScore,
              bankAmount: txn.amount,
              paymentAmount: Number(bestMatch.payment.amount),
              variance: Math.abs(txn.amount - Number(bestMatch.payment.amount))
            });
            matchedPaymentIds.add(bestMatch.payment.id);

            // Update transaction
            await supabase
              .from('bai2_transactions')
              .update({
                matched_payment_id: bestMatch.payment.id,
                match_confidence: bestScore,
                match_status: 'matched'
              })
              .eq('id', txn.id);
          } else {
            exceptions.push({
              transactionId: txn.id,
              bankAmount: txn.amount,
              reason: bestMatch ? 'Low confidence match' : 'No matching payment found',
              suggestedAction: 'Manual review required'
            });
          }
        }

        return new Response(
          JSON.stringify({
            totalTransactions: transactions?.length || 0,
            matchedCount: matches.length,
            unmatchedCount: exceptions.length,
            matches,
            exceptions
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case 'confirm_match': {
        const { transactionId, paymentId, confidence } = request;
        
        await supabase
          .from('bai2_transactions')
          .update({
            matched_payment_id: paymentId,
            match_confidence: confidence || 1.0,
            match_status: 'confirmed'
          })
          .eq('id', transactionId);

        await supabase
          .from('payments')
          .update({ status: 'completed', updated_at: new Date().toISOString() })
          .eq('id', paymentId);

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case 'reject_match': {
        const { transactionId } = request;
        
        await supabase
          .from('bai2_transactions')
          .update({
            matched_payment_id: null,
            match_confidence: null,
            match_status: 'rejected'
          })
          .eq('id', transactionId);

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }

  } catch (error: any) {
    console.error("BAI2 reconciliation error:", error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
