-- Create payments table to track disbursements
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES recipients(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  payment_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  payment_method TEXT,
  reference_number TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Finance and deal admins can manage payments
CREATE POLICY "Finance can manage payments"
ON public.payments
FOR ALL
USING (
  has_deal_role(auth.uid(), deal_id, 'finance'::app_role) OR 
  has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role)
);

-- Recipients can view their own payments
CREATE POLICY "Recipients can view their payments"
ON public.payments
FOR SELECT
USING (
  recipient_id IN (
    SELECT id FROM recipients WHERE user_id = auth.uid()
  )
);

-- Users can view payments for their deals
CREATE POLICY "Users can view deal payments"
ON public.payments
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = auth.uid() AND deal_id = payments.deal_id
  )
);

-- Add trigger for updated_at
CREATE TRIGGER update_payments_updated_at
BEFORE UPDATE ON public.payments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for payments
ALTER PUBLICATION supabase_realtime ADD TABLE public.payments;