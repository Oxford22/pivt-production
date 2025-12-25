-- Create deal_financials table for structured financial metrics
CREATE TABLE public.deal_financials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  metric_type TEXT NOT NULL CHECK (metric_type IN (
    'ebitda', 'adjusted_ebitda', 'revenue', 'gross_profit',
    'enterprise_value', 'purchase_price', 'net_working_capital',
    'target_nwc', 'debt', 'cash'
  )),
  value DECIMAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  period TEXT, -- e.g., 'LTM', 'FY2024', 'TTM Q3 2024'
  source_document_id UUID REFERENCES public.deal_documents(id) ON DELETE SET NULL,
  source_page INTEGER,
  source_excerpt TEXT,
  extraction_method TEXT CHECK (extraction_method IN ('ai_extracted', 'manual_entry', 'ocr_table')),
  confidence_score DECIMAL CHECK (confidence_score >= 0 AND confidence_score <= 1),
  is_verified BOOLEAN DEFAULT false,
  verified_by UUID REFERENCES public.profiles(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(deal_id, metric_type, period, source_document_id)
);

-- Create deal_multiples table for computed valuation multiples
CREATE TABLE public.deal_multiples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  multiple_type TEXT NOT NULL CHECK (multiple_type IN ('ev_ebitda', 'ev_revenue', 'ev_gross_profit')),
  value DECIMAL NOT NULL,
  numerator_metric_id UUID REFERENCES public.deal_financials(id) ON DELETE SET NULL,
  denominator_metric_id UUID REFERENCES public.deal_financials(id) ON DELETE SET NULL,
  is_implied BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create metric_discrepancies table for tracking conflicts between sources
CREATE TABLE public.metric_discrepancies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  metric_type TEXT NOT NULL,
  primary_value DECIMAL NOT NULL,
  primary_source_id UUID REFERENCES public.deal_financials(id) ON DELETE CASCADE,
  conflicting_value DECIMAL NOT NULL,
  conflicting_source_id UUID REFERENCES public.deal_financials(id) ON DELETE CASCADE,
  variance_amount DECIMAL,
  variance_percent DECIMAL,
  severity TEXT CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'ignored')),
  resolution_note TEXT,
  resolved_by UUID REFERENCES public.profiles(id),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Add trust_priority to deal_documents for source hierarchy
ALTER TABLE public.deal_documents 
ADD COLUMN IF NOT EXISTS trust_priority INTEGER DEFAULT 5;

-- Add comment explaining trust priority levels
COMMENT ON COLUMN public.deal_documents.trust_priority IS '1=QofE Report, 2=SPA/Purchase Agreement, 3=Management Financials, 4=CIM, 5=LOI/Other';

-- Enable RLS on all new tables
ALTER TABLE public.deal_financials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deal_multiples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metric_discrepancies ENABLE ROW LEVEL SECURITY;

-- RLS policies for deal_financials
CREATE POLICY "Users can view financials for their deals"
  ON public.deal_financials FOR SELECT
  USING (is_deal_participant(auth.uid(), deal_id));

CREATE POLICY "Deal admins can manage financials"
  ON public.deal_financials FOR ALL
  USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

-- RLS policies for deal_multiples
CREATE POLICY "Users can view multiples for their deals"
  ON public.deal_multiples FOR SELECT
  USING (is_deal_participant(auth.uid(), deal_id));

CREATE POLICY "Deal admins can manage multiples"
  ON public.deal_multiples FOR ALL
  USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

-- RLS policies for metric_discrepancies
CREATE POLICY "Users can view metric discrepancies for their deals"
  ON public.metric_discrepancies FOR SELECT
  USING (is_deal_participant(auth.uid(), deal_id));

CREATE POLICY "Deal admins can manage metric discrepancies"
  ON public.metric_discrepancies FOR ALL
  USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

-- Add updated_at trigger for deal_financials
CREATE TRIGGER update_deal_financials_updated_at
  BEFORE UPDATE ON public.deal_financials
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for performance
CREATE INDEX idx_deal_financials_deal_id ON public.deal_financials(deal_id);
CREATE INDEX idx_deal_financials_metric_type ON public.deal_financials(metric_type);
CREATE INDEX idx_deal_multiples_deal_id ON public.deal_multiples(deal_id);
CREATE INDEX idx_metric_discrepancies_deal_id ON public.metric_discrepancies(deal_id);
CREATE INDEX idx_metric_discrepancies_status ON public.metric_discrepancies(status);