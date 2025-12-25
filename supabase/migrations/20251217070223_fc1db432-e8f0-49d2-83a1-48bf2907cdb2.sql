-- Covenant extractions with citations and confidence
CREATE TABLE public.covenant_extractions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id UUID REFERENCES public.deals(id),
  document_id UUID REFERENCES public.deal_documents(id),
  borrower_name TEXT NOT NULL,
  extracted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  extracted_by UUID REFERENCES auth.users(id),
  extraction_model TEXT DEFAULT 'palantir-aip',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'approved', 'rejected')),
  overall_confidence NUMERIC(5,2),
  raw_extraction JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Individual covenant terms extracted with citations
CREATE TABLE public.covenant_terms (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  extraction_id UUID NOT NULL REFERENCES public.covenant_extractions(id) ON DELETE CASCADE,
  covenant_type TEXT NOT NULL, -- 'leverage', 'dscr', 'liquidity', 'fixed_charge', etc.
  covenant_name TEXT NOT NULL,
  threshold_type TEXT CHECK (threshold_type IN ('maximum', 'minimum')),
  threshold_value NUMERIC(15,4),
  threshold_unit TEXT, -- 'ratio', 'currency', 'percentage'
  formula TEXT,
  test_frequency TEXT, -- 'quarterly', 'monthly', 'annually'
  cure_period_days INTEGER,
  -- Citation info
  source_page INTEGER,
  source_section TEXT,
  source_text TEXT, -- Exact quoted text from document
  bounding_box JSONB, -- {x, y, width, height} for highlighting
  -- Confidence
  confidence_score NUMERIC(5,2),
  confidence_factors JSONB, -- Breakdown of what contributed to confidence
  -- Review
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  review_notes TEXT,
  is_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Covenant approval workflow
CREATE TABLE public.covenant_approvals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  extraction_id UUID NOT NULL REFERENCES public.covenant_extractions(id) ON DELETE CASCADE,
  workflow_status TEXT DEFAULT 'draft' CHECK (workflow_status IN ('draft', 'pending_review', 'pending_approval', 'approved', 'rejected', 'revision_requested')),
  current_step INTEGER DEFAULT 1,
  total_steps INTEGER DEFAULT 3,
  -- Step 1: Extraction Review
  extraction_reviewer_id UUID REFERENCES auth.users(id),
  extraction_reviewed_at TIMESTAMP WITH TIME ZONE,
  extraction_review_notes TEXT,
  -- Step 2: Calculation Verification
  calculation_verifier_id UUID REFERENCES auth.users(id),
  calculation_verified_at TIMESTAMP WITH TIME ZONE,
  calculation_discrepancies JSONB,
  -- Step 3: Final Approval
  final_approver_id UUID REFERENCES auth.users(id),
  final_approved_at TIMESTAMP WITH TIME ZONE,
  final_approval_notes TEXT,
  -- Audit trail
  rejection_reason TEXT,
  revision_comments TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Covenant calculation audit trail
CREATE TABLE public.covenant_calculations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  term_id UUID NOT NULL REFERENCES public.covenant_terms(id) ON DELETE CASCADE,
  calculation_date DATE NOT NULL,
  period_label TEXT, -- 'Q3 2024', 'October 2024'
  -- Calculation components
  input_values JSONB NOT NULL, -- All inputs used in calculation
  formula_applied TEXT,
  calculated_value NUMERIC(15,4),
  reported_value NUMERIC(15,4), -- What borrower reported
  variance NUMERIC(15,4),
  variance_percentage NUMERIC(5,2),
  -- Status
  compliance_status TEXT CHECK (compliance_status IN ('compliant', 'warning', 'breach', 'waived')),
  headroom NUMERIC(15,4),
  -- Source citations for inputs
  input_citations JSONB, -- Maps each input to document/page/section
  -- Review
  calculated_by UUID REFERENCES auth.users(id),
  verified_by UUID REFERENCES auth.users(id),
  verification_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.covenant_extractions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.covenant_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.covenant_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.covenant_calculations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for covenant_extractions
CREATE POLICY "Users can view extractions for deals they have access to"
ON public.covenant_extractions FOR SELECT
USING (public.has_deal_access(auth.uid(), deal_id) OR deal_id IS NULL);

CREATE POLICY "Users can create extractions for deals they have access to"
ON public.covenant_extractions FOR INSERT
WITH CHECK (public.has_deal_access(auth.uid(), deal_id) OR deal_id IS NULL);

CREATE POLICY "Users can update extractions for deals they have access to"
ON public.covenant_extractions FOR UPDATE
USING (public.has_deal_access(auth.uid(), deal_id) OR deal_id IS NULL);

-- RLS Policies for covenant_terms
CREATE POLICY "Users can view terms for accessible extractions"
ON public.covenant_terms FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.covenant_extractions ce
  WHERE ce.id = extraction_id
  AND (public.has_deal_access(auth.uid(), ce.deal_id) OR ce.deal_id IS NULL)
));

CREATE POLICY "Users can manage terms for accessible extractions"
ON public.covenant_terms FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.covenant_extractions ce
  WHERE ce.id = extraction_id
  AND (public.has_deal_access(auth.uid(), ce.deal_id) OR ce.deal_id IS NULL)
));

-- RLS Policies for covenant_approvals
CREATE POLICY "Users can view approvals for accessible extractions"
ON public.covenant_approvals FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.covenant_extractions ce
  WHERE ce.id = extraction_id
  AND (public.has_deal_access(auth.uid(), ce.deal_id) OR ce.deal_id IS NULL)
));

CREATE POLICY "Users can manage approvals for accessible extractions"
ON public.covenant_approvals FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.covenant_extractions ce
  WHERE ce.id = extraction_id
  AND (public.has_deal_access(auth.uid(), ce.deal_id) OR ce.deal_id IS NULL)
));

-- RLS Policies for covenant_calculations
CREATE POLICY "Users can view calculations for accessible terms"
ON public.covenant_calculations FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.covenant_terms ct
  JOIN public.covenant_extractions ce ON ce.id = ct.extraction_id
  WHERE ct.id = term_id
  AND (public.has_deal_access(auth.uid(), ce.deal_id) OR ce.deal_id IS NULL)
));

CREATE POLICY "Users can manage calculations for accessible terms"
ON public.covenant_calculations FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.covenant_terms ct
  JOIN public.covenant_extractions ce ON ce.id = ct.extraction_id
  WHERE ct.id = term_id
  AND (public.has_deal_access(auth.uid(), ce.deal_id) OR ce.deal_id IS NULL)
));

-- Trigger for updated_at
CREATE TRIGGER update_covenant_approvals_updated_at
BEFORE UPDATE ON public.covenant_approvals
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();