import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { SellerNote, SellerNotePayment } from '@/lib/palantir/consideration-types';

export function useSellerNotes(dealId?: string) {
  const [notes, setNotes] = useState<SellerNote[]>([]);
  const [payments, setPayments] = useState<Record<string, SellerNotePayment[]>>({});
  const [isLoading, setIsLoading] = useState(false);

  const fetchNotes = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('seller_notes')
        .select('*')
        .eq('deal_id', dealId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const mapped: SellerNote[] = (data || []).map(n => ({
        id: n.id,
        dealId: n.deal_id || '',
        noteName: n.note_name,
        principalAmount: Number(n.principal_amount),
        interestRate: Number(n.interest_rate || 0),
        interestType: n.interest_type as SellerNote['interestType'],
        termMonths: n.term_months,
        paymentFrequency: n.payment_frequency as SellerNote['paymentFrequency'],
        startDate: n.start_date,
        maturityDate: n.maturity_date,
        collateral: n.collateral || undefined,
        subordinationTerms: n.subordination_terms || undefined,
        prepaymentAllowed: n.prepayment_allowed ?? true,
        prepaymentPenaltyPercentage: n.prepayment_penalty_percentage ? Number(n.prepayment_penalty_percentage) : undefined,
        currentOutstandingPrincipal: Number(n.current_outstanding_principal || n.principal_amount),
        currentAccruedInterest: Number(n.current_accrued_interest || 0),
        payeePartyId: n.payee_party_id || undefined,
        payorPartyId: n.payor_party_id || undefined,
        status: n.status as SellerNote['status'],
      }));

      setNotes(mapped);
    } catch (err) {
      console.error('Error fetching seller notes:', err);
      toast.error('Failed to load seller notes');
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const fetchPayments = useCallback(async (noteId: string) => {
    try {
      const { data, error } = await supabase
        .from('seller_note_payments')
        .select('*')
        .eq('seller_note_id', noteId)
        .order('payment_number', { ascending: true });

      if (error) throw error;

      const mapped: SellerNotePayment[] = (data || []).map(p => ({
        id: p.id,
        sellerNoteId: p.seller_note_id || '',
        paymentNumber: p.payment_number,
        scheduledDate: p.scheduled_date,
        principalAmount: Number(p.principal_amount),
        interestAmount: Number(p.interest_amount),
        totalPayment: Number(p.total_payment),
        actualPaymentDate: p.actual_payment_date || undefined,
        actualAmountPaid: p.actual_amount_paid ? Number(p.actual_amount_paid) : undefined,
        status: p.status as SellerNotePayment['status'],
        wireReference: p.wire_reference || undefined,
        notes: p.notes || undefined,
      }));

      setPayments(prev => ({ ...prev, [noteId]: mapped }));
    } catch (err) {
      console.error('Error fetching payments:', err);
    }
  }, []);

  const createNote = useCallback(async (note: Omit<SellerNote, 'id'>) => {
    try {
      const { error } = await supabase.from('seller_notes').insert({
        deal_id: note.dealId,
        note_name: note.noteName,
        principal_amount: note.principalAmount,
        interest_rate: note.interestRate,
        interest_type: note.interestType,
        term_months: note.termMonths,
        payment_frequency: note.paymentFrequency,
        start_date: note.startDate,
        maturity_date: note.maturityDate,
        collateral: note.collateral,
        subordination_terms: note.subordinationTerms,
        prepayment_allowed: note.prepaymentAllowed,
        prepayment_penalty_percentage: note.prepaymentPenaltyPercentage,
        current_outstanding_principal: note.currentOutstandingPrincipal,
        payee_party_id: note.payeePartyId,
        payor_party_id: note.payorPartyId,
        status: note.status,
      });

      if (error) throw error;
      toast.success('Seller note created');
      await fetchNotes();
    } catch (err) {
      console.error('Error creating seller note:', err);
      toast.error('Failed to create seller note');
    }
  }, [fetchNotes]);

  const recordPayment = useCallback(async (noteId: string, paymentId: string, amount: number, date: string, wireRef?: string) => {
    try {
      const { error } = await supabase
        .from('seller_note_payments')
        .update({
          actual_payment_date: date,
          actual_amount_paid: amount,
          status: 'paid',
          wire_reference: wireRef,
        })
        .eq('id', paymentId);

      if (error) throw error;
      toast.success('Payment recorded');
      await fetchPayments(noteId);
    } catch (err) {
      console.error('Error recording payment:', err);
      toast.error('Failed to record payment');
    }
  }, [fetchPayments]);

  const generateAmortizationSchedule = useCallback((note: SellerNote): SellerNotePayment[] => {
    const schedule: SellerNotePayment[] = [];
    const monthlyRate = note.interestRate / 12;
    let balance = note.principalAmount;
    
    const paymentsPerYear = note.paymentFrequency === 'monthly' ? 12 : 
                            note.paymentFrequency === 'quarterly' ? 4 :
                            note.paymentFrequency === 'semi_annually' ? 2 : 
                            note.paymentFrequency === 'annually' ? 1 : 1;
    
    const totalPayments = note.paymentFrequency === 'bullet' ? 1 : Math.ceil(note.termMonths / (12 / paymentsPerYear));
    const periodicRate = note.interestRate / paymentsPerYear;
    
    if (note.paymentFrequency === 'bullet') {
      const totalInterest = note.principalAmount * note.interestRate * (note.termMonths / 12);
      schedule.push({
        id: `gen-1`,
        sellerNoteId: note.id,
        paymentNumber: 1,
        scheduledDate: note.maturityDate,
        principalAmount: note.principalAmount,
        interestAmount: totalInterest,
        totalPayment: note.principalAmount + totalInterest,
        status: 'scheduled',
      });
    } else {
      // Standard amortization
      const payment = balance * (periodicRate * Math.pow(1 + periodicRate, totalPayments)) / 
                      (Math.pow(1 + periodicRate, totalPayments) - 1);
      
      const startDate = new Date(note.startDate);
      const monthsPerPayment = 12 / paymentsPerYear;
      
      for (let i = 1; i <= totalPayments; i++) {
        const interest = balance * periodicRate;
        const principal = Math.min(payment - interest, balance);
        
        const paymentDate = new Date(startDate);
        paymentDate.setMonth(paymentDate.getMonth() + i * monthsPerPayment);
        
        schedule.push({
          id: `gen-${i}`,
          sellerNoteId: note.id,
          paymentNumber: i,
          scheduledDate: paymentDate.toISOString().split('T')[0],
          principalAmount: principal,
          interestAmount: interest,
          totalPayment: principal + interest,
          status: 'scheduled',
        });
        
        balance -= principal;
      }
    }
    
    return schedule;
  }, []);

  return {
    notes,
    payments,
    isLoading,
    fetchNotes,
    fetchPayments,
    createNote,
    recordPayment,
    generateAmortizationSchedule,
  };
}
