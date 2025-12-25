-- Create party_role enum
CREATE TYPE party_role AS ENUM ('buyer', 'seller', 'target', 'buyer_counsel', 'seller_counsel', 'escrow_agent', 'advisor');

-- Create relationship_type enum
CREATE TYPE relationship_type AS ENUM (
  'HAS_PARTY', 'HAS_RECIPIENT', 'HAS_DOCUMENT', 'HAS_WATERFALL', 'HAS_DISCREPANCY',
  'HAS_ESCROW', 'PARTY_TO', 'REPRESENTS', 'RECEIVES_FROM', 'HAS_BANK_ACCOUNT',
  'MENTIONED_IN', 'RECEIVES_VIA', 'AFFILIATED_WITH', 'BELONGS_TO', 'SOURCED_FROM',
  'CONTAINS', 'CONFLICTS_WITH', 'EXTRACTED_FROM', 'REFERS_TO', 'USED_IN',
  'HAS_TIER', 'PART_OF', 'DISTRIBUTES_TO', 'FUNDED_BY', 'CALCULATED_FROM',
  'HELD_FROM', 'MANAGED_BY', 'AFFECTS', 'FOUND_BETWEEN', 'RELATED_TO', 'PRODUCES'
);

-- Create parties table
CREATE TABLE public.parties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  role party_role NOT NULL,
  contact_email TEXT,
  contact_phone TEXT,
  address JSONB,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create data_points table (atomic extracted fields with full lineage)
CREATE TABLE public.data_points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE NOT NULL,
  document_id UUID REFERENCES public.deal_documents(id) ON DELETE SET NULL,
  field_name TEXT NOT NULL,
  field_value TEXT NOT NULL,
  field_type TEXT NOT NULL,
  page_number INTEGER,
  location_in_document JSONB,
  extraction_confidence NUMERIC,
  is_verified BOOLEAN DEFAULT false,
  verified_by UUID REFERENCES public.profiles(id),
  verified_at TIMESTAMPTZ,
  refers_to_type TEXT,
  refers_to_id UUID,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create calculations table (audit trail for computed values)
CREATE TABLE public.calculations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE NOT NULL,
  calculation_type TEXT NOT NULL,
  formula TEXT NOT NULL,
  result NUMERIC NOT NULL,
  inputs JSONB NOT NULL DEFAULT '[]',
  output_data_point_id UUID REFERENCES public.data_points(id),
  waterfall_tier_id UUID REFERENCES public.waterfall_tiers(id),
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create ontology_relationships table (the graph edges)
CREATE TABLE public.ontology_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_type TEXT NOT NULL,
  from_id UUID NOT NULL,
  to_type TEXT NOT NULL,
  to_id UUID NOT NULL,
  relationship_type relationship_type NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(from_id, to_id, relationship_type)
);

-- Create indexes for fast traversal
CREATE INDEX idx_ontology_from ON public.ontology_relationships(from_type, from_id);
CREATE INDEX idx_ontology_to ON public.ontology_relationships(to_type, to_id);
CREATE INDEX idx_ontology_type ON public.ontology_relationships(relationship_type);
CREATE INDEX idx_data_points_deal ON public.data_points(deal_id);
CREATE INDEX idx_data_points_document ON public.data_points(document_id);
CREATE INDEX idx_parties_deal ON public.parties(deal_id);
CREATE INDEX idx_calculations_deal ON public.calculations(deal_id);

-- Extend recipients table
ALTER TABLE public.recipients 
ADD COLUMN IF NOT EXISTS name_variations TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS verification_score INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS affiliated_recipient_ids UUID[] DEFAULT '{}';

-- Extend deal_documents table
ALTER TABLE public.deal_documents 
ADD COLUMN IF NOT EXISTS source_hash TEXT,
ADD COLUMN IF NOT EXISTS extracted_fields_count INTEGER DEFAULT 0;

-- Extend waterfall_tiers table
ALTER TABLE public.waterfall_tiers 
ADD COLUMN IF NOT EXISTS distribution_rule TEXT DEFAULT 'pro_rata',
ADD COLUMN IF NOT EXISTS amount_remaining NUMERIC DEFAULT 0;

-- Enable RLS on new tables
ALTER TABLE public.parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calculations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ontology_relationships ENABLE ROW LEVEL SECURITY;

-- RLS Policies for parties
CREATE POLICY "Users can view parties for their deals"
ON public.parties FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.user_roles
  WHERE user_roles.user_id = auth.uid()
  AND user_roles.deal_id = parties.deal_id
));

CREATE POLICY "Deal admins can manage parties"
ON public.parties FOR ALL
USING (
  has_deal_role(auth.uid(), deal_id, 'deal_admin') OR
  has_deal_role(auth.uid(), deal_id, 'legal_buyer') OR
  has_deal_role(auth.uid(), deal_id, 'legal_seller')
);

-- RLS Policies for data_points
CREATE POLICY "Users can view data_points for their deals"
ON public.data_points FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.user_roles
  WHERE user_roles.user_id = auth.uid()
  AND user_roles.deal_id = data_points.deal_id
));

CREATE POLICY "Deal admins can manage data_points"
ON public.data_points FOR ALL
USING (
  has_deal_role(auth.uid(), deal_id, 'deal_admin') OR
  has_deal_role(auth.uid(), deal_id, 'legal_buyer') OR
  has_deal_role(auth.uid(), deal_id, 'legal_seller') OR
  has_deal_role(auth.uid(), deal_id, 'compliance')
);

-- RLS Policies for calculations
CREATE POLICY "Users can view calculations for their deals"
ON public.calculations FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.user_roles
  WHERE user_roles.user_id = auth.uid()
  AND user_roles.deal_id = calculations.deal_id
));

CREATE POLICY "Deal admins can manage calculations"
ON public.calculations FOR ALL
USING (
  has_deal_role(auth.uid(), deal_id, 'deal_admin') OR
  has_deal_role(auth.uid(), deal_id, 'finance')
);

-- RLS Policies for ontology_relationships (based on from_type being a deal)
CREATE POLICY "Users can view ontology relationships"
ON public.ontology_relationships FOR SELECT
USING (
  (from_type = 'deal' AND EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.deal_id = ontology_relationships.from_id
  )) OR
  (to_type = 'deal' AND EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.deal_id = ontology_relationships.to_id
  ))
);

CREATE POLICY "System can manage ontology relationships"
ON public.ontology_relationships FOR ALL
USING (true)
WITH CHECK (true);

-- Triggers for updated_at
CREATE TRIGGER update_parties_updated_at
BEFORE UPDATE ON public.parties
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_data_points_updated_at
BEFORE UPDATE ON public.data_points
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();