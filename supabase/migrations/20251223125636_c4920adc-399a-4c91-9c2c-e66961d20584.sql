-- Add module_type to deals table
ALTER TABLE public.deals ADD COLUMN IF NOT EXISTS module_type text DEFAULT 'manda' CHECK (module_type IN ('manda', 'credit', 'treasury'));

-- Create credit_facilities table
CREATE TABLE IF NOT EXISTS public.credit_facilities (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id uuid REFERENCES public.deals(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL DEFAULT 'term_loan',
  commitment numeric NOT NULL DEFAULT 0,
  drawn numeric NOT NULL DEFAULT 0,
  available numeric GENERATED ALWAYS AS (commitment - drawn) STORED,
  rate text,
  maturity text,
  status text DEFAULT 'active',
  borrower_name text,
  sponsor text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  archived_at timestamp with time zone
);

-- Create treasury_funds table  
CREATE TABLE IF NOT EXISTS public.treasury_funds (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  vintage integer,
  total_commitment numeric NOT NULL DEFAULT 0,
  called_capital numeric DEFAULT 0,
  uncalled_capital numeric GENERATED ALWAYS AS (total_commitment - called_capital) STORED,
  distributed numeric DEFAULT 0,
  nav numeric DEFAULT 0,
  irr numeric,
  tvpi numeric,
  lp_count integer DEFAULT 0,
  status text DEFAULT 'Active',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  archived_at timestamp with time zone
);

-- Enable RLS
ALTER TABLE public.credit_facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treasury_funds ENABLE ROW LEVEL SECURITY;

-- RLS Policies for credit_facilities
CREATE POLICY "Users can view their own credit facilities"
  ON public.credit_facilities FOR SELECT
  USING (auth.uid() = created_by);

CREATE POLICY "Users can create credit facilities"
  ON public.credit_facilities FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own credit facilities"
  ON public.credit_facilities FOR UPDATE
  USING (auth.uid() = created_by);

CREATE POLICY "Users can delete their own credit facilities"
  ON public.credit_facilities FOR DELETE
  USING (auth.uid() = created_by);

-- RLS Policies for treasury_funds
CREATE POLICY "Users can view their own treasury funds"
  ON public.treasury_funds FOR SELECT
  USING (auth.uid() = created_by);

CREATE POLICY "Users can create treasury funds"
  ON public.treasury_funds FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own treasury funds"
  ON public.treasury_funds FOR UPDATE
  USING (auth.uid() = created_by);

CREATE POLICY "Users can delete their own treasury funds"
  ON public.treasury_funds FOR DELETE
  USING (auth.uid() = created_by);

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_credit_facilities_updated_at
  BEFORE UPDATE ON public.credit_facilities
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_treasury_funds_updated_at
  BEFORE UPDATE ON public.treasury_funds
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();