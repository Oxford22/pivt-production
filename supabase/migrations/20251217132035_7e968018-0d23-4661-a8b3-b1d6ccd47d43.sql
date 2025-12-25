
-- ===========================================
-- M&A ONTOLOGY STRICT DATABASE SCHEMA
-- ===========================================

-- Edge type enum for strict relationship typing
CREATE TYPE ontology_edge_type AS ENUM (
  -- M&A edges
  'cap_table',
  'founded',
  'affects',
  'invested_in',
  'board_seat',
  'key_person',
  'litigation',
  'regulatory',
  
  -- Treasury edges
  'committed',
  'funds',
  'banks_at',
  'escrow_at',
  'custody_at',
  'allocated_to',
  'distributed_to',
  
  -- Cross-domain
  'owned_by',
  'managed_by',
  'related_to',
  'part_of',
  'depends_on'
);

-- ===========================================
-- M&A DEAL NETWORK TABLES
-- ===========================================

-- 1. Target Companies (acquisition targets)
CREATE TABLE public.ontology_target_companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  valuation NUMERIC,
  sector TEXT CHECK (sector IN ('SaaS', 'FinTech', 'Healthcare', 'Manufacturing', 'Retail', 'Energy', 'Technology', 'Media', 'Other')),
  risk_level TEXT CHECK (risk_level IN ('Low', 'Medium', 'High', 'Critical')) DEFAULT 'Medium',
  status TEXT CHECK (status IN ('Active', 'Under_Review', 'Acquired', 'Dropped')) DEFAULT 'Active',
  employee_count INTEGER,
  revenue NUMERIC,
  ebitda NUMERIC,
  headquarters TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Investors (VCs, PE firms, angels)
CREATE TABLE public.ontology_investors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE SET NULL,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  investor_type TEXT CHECK (investor_type IN ('VC', 'PE', 'Crossover', 'Angel', 'Strategic', 'Family_Office', 'Sovereign_Wealth')) NOT NULL,
  stake_percentage NUMERIC CHECK (stake_percentage >= 0 AND stake_percentage <= 100),
  investment_amount NUMERIC,
  has_board_seat BOOLEAN DEFAULT false,
  lead_investor BOOLEAN DEFAULT false,
  contact_email TEXT,
  contact_phone TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Founders (founders and executives)
CREATE TABLE public.ontology_founders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_company_id UUID REFERENCES public.ontology_target_companies(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  role TEXT CHECK (role IN ('CEO', 'CTO', 'COO', 'CFO', 'Founder', 'Co-Founder', 'President', 'VP', 'Director', 'Other')) NOT NULL,
  shares_owned NUMERIC DEFAULT 0,
  ownership_percentage NUMERIC CHECK (ownership_percentage >= 0 AND ownership_percentage <= 100),
  vesting_remaining_months INTEGER,
  is_key_person BOOLEAN DEFAULT false,
  employment_status TEXT CHECK (employment_status IN ('Active', 'Departing', 'Departed', 'Advisory')) DEFAULT 'Active',
  email TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Risk Alerts (risk flags and issues)
CREATE TABLE public.ontology_risk_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  target_company_id UUID REFERENCES public.ontology_target_companies(id) ON DELETE CASCADE,
  risk_type TEXT CHECK (risk_type IN ('IP_Litigation', 'Key_Person', 'Regulatory', 'Financial', 'Compliance', 'Cybersecurity', 'Environmental', 'Reputational', 'Market', 'Other')) NOT NULL,
  severity TEXT CHECK (severity IN ('Info', 'Warning', 'High', 'Critical')) NOT NULL DEFAULT 'Warning',
  estimated_exposure NUMERIC,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT CHECK (status IN ('Open', 'Mitigated', 'Accepted', 'Resolved', 'Escalated')) DEFAULT 'Open',
  detected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  due_date DATE,
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES public.profiles(id),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ===========================================
-- TREASURY/FUND MODE TABLES
-- ===========================================

-- 5. Funds (PE/Credit funds)
CREATE TABLE public.ontology_funds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  fund_type TEXT CHECK (fund_type IN ('PE', 'Credit', 'Venture', 'Hedge', 'Real_Estate', 'Infrastructure', 'Distressed')) NOT NULL,
  strategy TEXT CHECK (strategy IN ('Direct_Lending', 'Buyout', 'Growth', 'Distressed', 'Mezzanine', 'Secondaries', 'Co_Investment', 'Fund_of_Funds')),
  aum NUMERIC, -- Assets Under Management
  vintage_year INTEGER CHECK (vintage_year >= 1900 AND vintage_year <= 2100),
  status TEXT CHECK (status IN ('Fundraising', 'Investing', 'Harvesting', 'Closed', 'Liquidating')) DEFAULT 'Fundraising',
  target_size NUMERIC,
  current_size NUMERIC,
  management_fee_percent NUMERIC CHECK (management_fee_percent >= 0 AND management_fee_percent <= 10),
  carried_interest_percent NUMERIC CHECK (carried_interest_percent >= 0 AND carried_interest_percent <= 50),
  hurdle_rate NUMERIC,
  fund_term_years INTEGER,
  investment_period_years INTEGER,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Limited Partners (LPs investing in funds)
CREATE TABLE public.ontology_limited_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fund_id UUID REFERENCES public.ontology_funds(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  lp_type TEXT CHECK (lp_type IN ('Pension', 'Endowment', 'Sovereign_Wealth', 'Family_Office', 'Insurance', 'Fund_of_Funds', 'Corporate', 'HNWI', 'Other')) NOT NULL,
  commitment_amount NUMERIC NOT NULL CHECK (commitment_amount > 0),
  called_amount NUMERIC DEFAULT 0 CHECK (called_amount >= 0),
  funded_amount NUMERIC DEFAULT 0 CHECK (funded_amount >= 0),
  distributed_amount NUMERIC DEFAULT 0 CHECK (distributed_amount >= 0),
  unfunded_commitment NUMERIC GENERATED ALWAYS AS (commitment_amount - called_amount) STORED,
  ownership_percentage NUMERIC GENERATED ALWAYS AS (
    CASE WHEN commitment_amount > 0 THEN commitment_amount END
  ) STORED,
  status TEXT CHECK (status IN ('Active', 'Defaulted', 'Withdrawn', 'Transferred')) DEFAULT 'Active',
  is_funded BOOLEAN DEFAULT false,
  is_overdue BOOLEAN DEFAULT false,
  overdue_amount NUMERIC DEFAULT 0,
  contact_name TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  address JSONB,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Capital Calls (capital call events)
CREATE TABLE public.ontology_capital_calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fund_id UUID REFERENCES public.ontology_funds(id) ON DELETE CASCADE NOT NULL,
  call_number INTEGER NOT NULL,
  total_amount NUMERIC NOT NULL CHECK (total_amount > 0),
  due_date DATE NOT NULL,
  status TEXT CHECK (status IN ('Draft', 'Sent', 'Pending', 'Partially_Funded', 'Funded', 'Overdue', 'Cancelled')) DEFAULT 'Draft',
  purpose TEXT,
  investment_name TEXT,
  notice_sent_at TIMESTAMPTZ,
  reminder_sent_at TIMESTAMPTZ,
  funded_at TIMESTAMPTZ,
  funded_amount NUMERIC DEFAULT 0,
  outstanding_amount NUMERIC GENERATED ALWAYS AS (total_amount - COALESCE(funded_amount, 0)) STORED,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  UNIQUE(fund_id, call_number)
);

-- 8. Capital Call Allocations (LP allocations per call)
CREATE TABLE public.ontology_capital_call_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  capital_call_id UUID REFERENCES public.ontology_capital_calls(id) ON DELETE CASCADE NOT NULL,
  lp_id UUID REFERENCES public.ontology_limited_partners(id) ON DELETE CASCADE NOT NULL,
  allocated_amount NUMERIC NOT NULL CHECK (allocated_amount > 0),
  funded_amount NUMERIC DEFAULT 0 CHECK (funded_amount >= 0),
  status TEXT CHECK (status IN ('Pending', 'Partial', 'Funded', 'Overdue', 'Defaulted')) DEFAULT 'Pending',
  funded_at TIMESTAMPTZ,
  wire_reference TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  UNIQUE(capital_call_id, lp_id)
);

-- 9. Fund Bank Accounts (fund banking relationships)
CREATE TABLE public.ontology_fund_bank_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fund_id UUID REFERENCES public.ontology_funds(id) ON DELETE CASCADE NOT NULL,
  bank_name TEXT NOT NULL,
  account_type TEXT CHECK (account_type IN ('Operating', 'Escrow', 'Custody', 'Reserve', 'Distribution', 'Investment')) NOT NULL,
  balance NUMERIC DEFAULT 0,
  currency TEXT DEFAULT 'USD' CHECK (currency IN ('USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CHF')),
  account_last_four TEXT CHECK (length(account_last_four) = 4),
  routing_last_four TEXT CHECK (length(routing_last_four) = 4),
  is_primary BOOLEAN DEFAULT false,
  is_verified BOOLEAN DEFAULT false,
  verified_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ===========================================
-- UNIFIED EDGE TABLE
-- ===========================================

-- 10. Ontology Edges (all typed relationships)
CREATE TABLE public.ontology_edges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  edge_type ontology_edge_type NOT NULL,
  source_node_type TEXT NOT NULL CHECK (source_node_type IN (
    'target_company', 'investor', 'founder', 'risk_alert',
    'fund', 'lp', 'capital_call', 'bank_account',
    'deal', 'party', 'recipient', 'document'
  )),
  source_node_id UUID NOT NULL,
  target_node_type TEXT NOT NULL CHECK (target_node_type IN (
    'target_company', 'investor', 'founder', 'risk_alert',
    'fund', 'lp', 'capital_call', 'bank_account',
    'deal', 'party', 'recipient', 'document'
  )),
  target_node_id UUID NOT NULL,
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  fund_id UUID REFERENCES public.ontology_funds(id) ON DELETE CASCADE,
  weight NUMERIC, -- for strength/amount edges
  label TEXT, -- display label override
  properties JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES public.profiles(id)
);

-- Indexes for fast graph traversal
CREATE INDEX idx_ontology_edges_source ON public.ontology_edges(source_node_type, source_node_id);
CREATE INDEX idx_ontology_edges_target ON public.ontology_edges(target_node_type, target_node_id);
CREATE INDEX idx_ontology_edges_deal ON public.ontology_edges(deal_id) WHERE deal_id IS NOT NULL;
CREATE INDEX idx_ontology_edges_fund ON public.ontology_edges(fund_id) WHERE fund_id IS NOT NULL;
CREATE INDEX idx_ontology_edges_type ON public.ontology_edges(edge_type);
CREATE UNIQUE INDEX idx_ontology_edges_unique ON public.ontology_edges(
  source_node_type, source_node_id, 
  target_node_type, target_node_id, 
  edge_type
) WHERE is_active = true;

-- ===========================================
-- GRAPH LAYOUT STORAGE
-- ===========================================

-- 11. Node Positions (user-specific graph layouts)
CREATE TABLE public.ontology_node_positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  context_type TEXT NOT NULL CHECK (context_type IN ('deal', 'fund', 'global')),
  context_id UUID, -- deal_id or fund_id
  graph_mode TEXT NOT NULL CHECK (graph_mode IN ('ma', 'treasury', 'full')),
  node_type TEXT NOT NULL,
  node_id UUID NOT NULL,
  position_x NUMERIC NOT NULL,
  position_y NUMERIC NOT NULL,
  is_pinned BOOLEAN DEFAULT false,
  is_collapsed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_node_positions_unique 
  ON public.ontology_node_positions(user_id, context_type, context_id, graph_mode, node_type, node_id);

-- ===========================================
-- INDEXES ON NODE TABLES
-- ===========================================

CREATE INDEX idx_target_companies_deal ON public.ontology_target_companies(deal_id);
CREATE INDEX idx_target_companies_sector ON public.ontology_target_companies(sector);
CREATE INDEX idx_target_companies_risk ON public.ontology_target_companies(risk_level);

CREATE INDEX idx_investors_deal ON public.ontology_investors(deal_id);
CREATE INDEX idx_investors_type ON public.ontology_investors(investor_type);
CREATE INDEX idx_investors_org ON public.ontology_investors(organization_id);

CREATE INDEX idx_founders_company ON public.ontology_founders(target_company_id);
CREATE INDEX idx_founders_role ON public.ontology_founders(role);
CREATE INDEX idx_founders_key_person ON public.ontology_founders(is_key_person) WHERE is_key_person = true;

CREATE INDEX idx_risk_alerts_deal ON public.ontology_risk_alerts(deal_id);
CREATE INDEX idx_risk_alerts_company ON public.ontology_risk_alerts(target_company_id);
CREATE INDEX idx_risk_alerts_severity ON public.ontology_risk_alerts(severity);
CREATE INDEX idx_risk_alerts_status ON public.ontology_risk_alerts(status);

CREATE INDEX idx_funds_org ON public.ontology_funds(organization_id);
CREATE INDEX idx_funds_type ON public.ontology_funds(fund_type);
CREATE INDEX idx_funds_status ON public.ontology_funds(status);

CREATE INDEX idx_lps_fund ON public.ontology_limited_partners(fund_id);
CREATE INDEX idx_lps_type ON public.ontology_limited_partners(lp_type);
CREATE INDEX idx_lps_overdue ON public.ontology_limited_partners(is_overdue) WHERE is_overdue = true;

CREATE INDEX idx_capital_calls_fund ON public.ontology_capital_calls(fund_id);
CREATE INDEX idx_capital_calls_status ON public.ontology_capital_calls(status);
CREATE INDEX idx_capital_calls_due ON public.ontology_capital_calls(due_date);

CREATE INDEX idx_allocations_call ON public.ontology_capital_call_allocations(capital_call_id);
CREATE INDEX idx_allocations_lp ON public.ontology_capital_call_allocations(lp_id);
CREATE INDEX idx_allocations_status ON public.ontology_capital_call_allocations(status);

CREATE INDEX idx_fund_accounts_fund ON public.ontology_fund_bank_accounts(fund_id);
CREATE INDEX idx_fund_accounts_type ON public.ontology_fund_bank_accounts(account_type);

-- ===========================================
-- ROW LEVEL SECURITY
-- ===========================================

ALTER TABLE public.ontology_target_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ontology_investors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ontology_founders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ontology_risk_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ontology_funds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ontology_limited_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ontology_capital_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ontology_capital_call_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ontology_fund_bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ontology_edges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ontology_node_positions ENABLE ROW LEVEL SECURITY;

-- Target Companies: deal participants can view/manage
CREATE POLICY "Deal participants can view target companies"
  ON public.ontology_target_companies FOR SELECT
  USING (is_deal_participant(auth.uid(), deal_id) OR deal_id IS NULL);

CREATE POLICY "Deal admins can manage target companies"
  ON public.ontology_target_companies FOR ALL
  USING (has_deal_role(auth.uid(), deal_id, 'deal_admin'));

-- Investors: deal participants can view, admins can manage
CREATE POLICY "Deal participants can view investors"
  ON public.ontology_investors FOR SELECT
  USING (is_deal_participant(auth.uid(), deal_id) OR deal_id IS NULL);

CREATE POLICY "Deal admins can manage investors"
  ON public.ontology_investors FOR ALL
  USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR deal_id IS NULL);

-- Founders: via target company access
CREATE POLICY "Users can view founders for accessible companies"
  ON public.ontology_founders FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM ontology_target_companies tc
    WHERE tc.id = ontology_founders.target_company_id
    AND (is_deal_participant(auth.uid(), tc.deal_id) OR tc.deal_id IS NULL)
  ));

CREATE POLICY "Deal admins can manage founders"
  ON public.ontology_founders FOR ALL
  USING (EXISTS (
    SELECT 1 FROM ontology_target_companies tc
    WHERE tc.id = ontology_founders.target_company_id
    AND has_deal_role(auth.uid(), tc.deal_id, 'deal_admin')
  ));

-- Risk Alerts: deal participants can view, admins can manage
CREATE POLICY "Deal participants can view risk alerts"
  ON public.ontology_risk_alerts FOR SELECT
  USING (is_deal_participant(auth.uid(), deal_id) OR deal_id IS NULL);

CREATE POLICY "Deal admins can manage risk alerts"
  ON public.ontology_risk_alerts FOR ALL
  USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_role(auth.uid(), 'compliance'));

-- Funds: organization members can view, admins can manage
CREATE POLICY "Org members can view funds"
  ON public.ontology_funds FOR SELECT
  USING (user_belongs_to_org(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage funds"
  ON public.ontology_funds FOR ALL
  USING (user_belongs_to_org(auth.uid(), organization_id) AND has_role(auth.uid(), 'deal_admin'));

-- LPs: via fund access
CREATE POLICY "Users can view LPs for accessible funds"
  ON public.ontology_limited_partners FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM ontology_funds f
    WHERE f.id = ontology_limited_partners.fund_id
    AND user_belongs_to_org(auth.uid(), f.organization_id)
  ));

CREATE POLICY "Admins can manage LPs"
  ON public.ontology_limited_partners FOR ALL
  USING (EXISTS (
    SELECT 1 FROM ontology_funds f
    WHERE f.id = ontology_limited_partners.fund_id
    AND user_belongs_to_org(auth.uid(), f.organization_id)
    AND has_role(auth.uid(), 'deal_admin')
  ));

-- Capital Calls: via fund access
CREATE POLICY "Users can view capital calls for accessible funds"
  ON public.ontology_capital_calls FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM ontology_funds f
    WHERE f.id = ontology_capital_calls.fund_id
    AND user_belongs_to_org(auth.uid(), f.organization_id)
  ));

CREATE POLICY "Admins can manage capital calls"
  ON public.ontology_capital_calls FOR ALL
  USING (EXISTS (
    SELECT 1 FROM ontology_funds f
    WHERE f.id = ontology_capital_calls.fund_id
    AND user_belongs_to_org(auth.uid(), f.organization_id)
    AND has_role(auth.uid(), 'deal_admin')
  ));

-- Capital Call Allocations: via capital call access
CREATE POLICY "Users can view allocations for accessible calls"
  ON public.ontology_capital_call_allocations FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM ontology_capital_calls cc
    JOIN ontology_funds f ON f.id = cc.fund_id
    WHERE cc.id = ontology_capital_call_allocations.capital_call_id
    AND user_belongs_to_org(auth.uid(), f.organization_id)
  ));

CREATE POLICY "Admins can manage allocations"
  ON public.ontology_capital_call_allocations FOR ALL
  USING (EXISTS (
    SELECT 1 FROM ontology_capital_calls cc
    JOIN ontology_funds f ON f.id = cc.fund_id
    WHERE cc.id = ontology_capital_call_allocations.capital_call_id
    AND user_belongs_to_org(auth.uid(), f.organization_id)
    AND has_role(auth.uid(), 'deal_admin')
  ));

-- Fund Bank Accounts: via fund access
CREATE POLICY "Users can view fund bank accounts"
  ON public.ontology_fund_bank_accounts FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM ontology_funds f
    WHERE f.id = ontology_fund_bank_accounts.fund_id
    AND user_belongs_to_org(auth.uid(), f.organization_id)
  ));

CREATE POLICY "Admins can manage fund bank accounts"
  ON public.ontology_fund_bank_accounts FOR ALL
  USING (EXISTS (
    SELECT 1 FROM ontology_funds f
    WHERE f.id = ontology_fund_bank_accounts.fund_id
    AND user_belongs_to_org(auth.uid(), f.organization_id)
    AND has_role(auth.uid(), 'finance')
  ));

-- Edges: based on deal or fund context
CREATE POLICY "Users can view edges for accessible deals"
  ON public.ontology_edges FOR SELECT
  USING (
    (deal_id IS NOT NULL AND is_deal_participant(auth.uid(), deal_id))
    OR (fund_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM ontology_funds f
      WHERE f.id = ontology_edges.fund_id
      AND user_belongs_to_org(auth.uid(), f.organization_id)
    ))
    OR (deal_id IS NULL AND fund_id IS NULL)
  );

CREATE POLICY "Admins can manage edges"
  ON public.ontology_edges FOR ALL
  USING (
    (deal_id IS NOT NULL AND has_deal_role(auth.uid(), deal_id, 'deal_admin'))
    OR (fund_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM ontology_funds f
      WHERE f.id = ontology_edges.fund_id
      AND user_belongs_to_org(auth.uid(), f.organization_id)
      AND has_role(auth.uid(), 'deal_admin')
    ))
    OR has_role(auth.uid(), 'deal_admin')
  );

-- Node Positions: users can only manage their own
CREATE POLICY "Users can manage their own node positions"
  ON public.ontology_node_positions FOR ALL
  USING (auth.uid() = user_id);

-- ===========================================
-- GRAPH TRAVERSAL FUNCTIONS
-- ===========================================

-- Get all nodes connected to a given node
CREATE OR REPLACE FUNCTION public.get_connected_nodes(
  p_node_type TEXT,
  p_node_id UUID,
  p_max_depth INTEGER DEFAULT 1
)
RETURNS TABLE (
  node_type TEXT,
  node_id UUID,
  edge_type ontology_edge_type,
  direction TEXT,
  depth INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH RECURSIVE connected AS (
    -- Direct outgoing connections
    SELECT 
      e.target_node_type as node_type,
      e.target_node_id as node_id,
      e.edge_type,
      'outgoing'::TEXT as direction,
      1 as depth
    FROM ontology_edges e
    WHERE e.source_node_type = p_node_type 
      AND e.source_node_id = p_node_id
      AND e.is_active = true
    
    UNION
    
    -- Direct incoming connections
    SELECT 
      e.source_node_type,
      e.source_node_id,
      e.edge_type,
      'incoming'::TEXT,
      1
    FROM ontology_edges e
    WHERE e.target_node_type = p_node_type 
      AND e.target_node_id = p_node_id
      AND e.is_active = true
  )
  SELECT DISTINCT * FROM connected WHERE depth <= p_max_depth;
$$;

-- Get full graph for a deal
CREATE OR REPLACE FUNCTION public.get_deal_ontology_graph(p_deal_id UUID)
RETURNS TABLE (
  nodes JSONB,
  edges JSONB
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH deal_nodes AS (
    -- Target companies
    SELECT 'target_company' as type, id, name, 
           jsonb_build_object(
             'valuation', valuation, 
             'sector', sector, 
             'risk_level', risk_level,
             'status', status
           ) as properties
    FROM ontology_target_companies WHERE deal_id = p_deal_id
    
    UNION ALL
    
    -- Investors
    SELECT 'investor', id, name,
           jsonb_build_object(
             'stake', stake_percentage, 
             'type', investor_type, 
             'board_seat', has_board_seat,
             'amount', investment_amount
           )
    FROM ontology_investors WHERE deal_id = p_deal_id
    
    UNION ALL
    
    -- Founders (via target companies)
    SELECT 'founder', f.id, f.name,
           jsonb_build_object(
             'shares', f.shares_owned, 
             'role', f.role, 
             'key_person', f.is_key_person,
             'ownership', f.ownership_percentage
           )
    FROM ontology_founders f
    JOIN ontology_target_companies tc ON tc.id = f.target_company_id
    WHERE tc.deal_id = p_deal_id
    
    UNION ALL
    
    -- Risk alerts
    SELECT 'risk_alert', id, title,
           jsonb_build_object(
             'type', risk_type, 
             'severity', severity, 
             'exposure', estimated_exposure,
             'status', status
           )
    FROM ontology_risk_alerts WHERE deal_id = p_deal_id
  ),
  deal_edges AS (
    SELECT id, edge_type, source_node_type, source_node_id, 
           target_node_type, target_node_id, weight, label, properties
    FROM ontology_edges WHERE deal_id = p_deal_id AND is_active = true
  )
  SELECT 
    (SELECT jsonb_agg(jsonb_build_object(
      'type', type, 'id', id, 'name', name, 'properties', properties
    )) FROM deal_nodes) as nodes,
    (SELECT jsonb_agg(jsonb_build_object(
      'id', id, 'type', edge_type, 
      'source', jsonb_build_object('type', source_node_type, 'id', source_node_id),
      'target', jsonb_build_object('type', target_node_type, 'id', target_node_id),
      'weight', weight, 'label', label, 'properties', properties
    )) FROM deal_edges) as edges;
$$;

-- Get fund graph for treasury mode
CREATE OR REPLACE FUNCTION public.get_fund_ontology_graph(p_fund_id UUID)
RETURNS TABLE (
  nodes JSONB,
  edges JSONB
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH fund_nodes AS (
    -- Fund itself
    SELECT 'fund' as type, id, name,
           jsonb_build_object(
             'aum', aum, 
             'vintage', vintage_year, 
             'strategy', strategy,
             'status', status,
             'type', fund_type
           ) as properties
    FROM ontology_funds WHERE id = p_fund_id
    
    UNION ALL
    
    -- Limited Partners
    SELECT 'lp', id, name,
           jsonb_build_object(
             'commitment', commitment_amount, 
             'called', called_amount, 
             'funded', is_funded,
             'overdue', is_overdue,
             'type', lp_type
           )
    FROM ontology_limited_partners WHERE fund_id = p_fund_id
    
    UNION ALL
    
    -- Capital Calls
    SELECT 'capital_call', id, 'Call #' || call_number::text,
           jsonb_build_object(
             'amount', total_amount, 
             'due_date', due_date, 
             'status', status,
             'funded', funded_amount,
             'purpose', purpose
           )
    FROM ontology_capital_calls WHERE fund_id = p_fund_id
    
    UNION ALL
    
    -- Bank Accounts
    SELECT 'bank_account', id, bank_name,
           jsonb_build_object(
             'type', account_type, 
             'balance', balance, 
             'currency', currency,
             'primary', is_primary
           )
    FROM ontology_fund_bank_accounts WHERE fund_id = p_fund_id
  ),
  fund_edges AS (
    SELECT id, edge_type, source_node_type, source_node_id, 
           target_node_type, target_node_id, weight, label, properties
    FROM ontology_edges WHERE fund_id = p_fund_id AND is_active = true
  )
  SELECT 
    (SELECT jsonb_agg(jsonb_build_object(
      'type', type, 'id', id, 'name', name, 'properties', properties
    )) FROM fund_nodes) as nodes,
    (SELECT jsonb_agg(jsonb_build_object(
      'id', id, 'type', edge_type, 
      'source', jsonb_build_object('type', source_node_type, 'id', source_node_id),
      'target', jsonb_build_object('type', target_node_type, 'id', target_node_id),
      'weight', weight, 'label', label, 'properties', properties
    )) FROM fund_edges) as edges;
$$;

-- ===========================================
-- TRIGGERS FOR UPDATED_AT
-- ===========================================

CREATE TRIGGER update_ontology_target_companies_updated_at
  BEFORE UPDATE ON public.ontology_target_companies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ontology_investors_updated_at
  BEFORE UPDATE ON public.ontology_investors
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ontology_founders_updated_at
  BEFORE UPDATE ON public.ontology_founders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ontology_funds_updated_at
  BEFORE UPDATE ON public.ontology_funds
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ontology_limited_partners_updated_at
  BEFORE UPDATE ON public.ontology_limited_partners
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ontology_capital_calls_updated_at
  BEFORE UPDATE ON public.ontology_capital_calls
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ontology_capital_call_allocations_updated_at
  BEFORE UPDATE ON public.ontology_capital_call_allocations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ontology_fund_bank_accounts_updated_at
  BEFORE UPDATE ON public.ontology_fund_bank_accounts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ontology_node_positions_updated_at
  BEFORE UPDATE ON public.ontology_node_positions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
