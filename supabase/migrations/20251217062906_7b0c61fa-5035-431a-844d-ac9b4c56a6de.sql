-- Policy Repository (like a Git repo)
CREATE TABLE policy_repositories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('covenant', 'borrowing_base', 'waterfall', 'ineligibility')),
  facility_id uuid,
  deal_id uuid REFERENCES deals(id),
  description text,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Policy Commits (immutable snapshots)
CREATE TABLE policy_commits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id uuid REFERENCES policy_repositories(id) ON DELETE CASCADE,
  commit_hash text NOT NULL UNIQUE,
  parent_hash text,
  author_id uuid REFERENCES profiles(id),
  message text NOT NULL,
  policy_content jsonb NOT NULL,
  policy_schema_version text NOT NULL DEFAULT '1.0',
  created_at timestamptz DEFAULT now(),
  signature text
);

-- Policy Branches
CREATE TABLE policy_branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id uuid REFERENCES policy_repositories(id) ON DELETE CASCADE,
  name text NOT NULL,
  head_commit_id uuid REFERENCES policy_commits(id),
  is_protected boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  UNIQUE(repository_id, name)
);

-- Policy Deployments (which version is active)
CREATE TABLE policy_deployments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id uuid REFERENCES policy_repositories(id) ON DELETE CASCADE,
  commit_id uuid REFERENCES policy_commits(id),
  environment text NOT NULL CHECK (environment IN ('staging', 'production')),
  deployed_by uuid REFERENCES profiles(id),
  deployed_at timestamptz DEFAULT now(),
  rollback_from_id uuid REFERENCES policy_deployments(id),
  status text DEFAULT 'active' CHECK (status IN ('active', 'rolled_back', 'superseded'))
);

-- Policy Change Requests (Pull Requests)
CREATE TABLE policy_change_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id uuid REFERENCES policy_repositories(id) ON DELETE CASCADE,
  source_branch text NOT NULL,
  target_branch text NOT NULL,
  title text NOT NULL,
  description text,
  status text DEFAULT 'open' CHECK (status IN ('open', 'approved', 'rejected', 'merged')),
  created_by uuid REFERENCES profiles(id),
  reviewed_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  merged_at timestamptz
);

-- Policy Approvals
CREATE TABLE policy_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  change_request_id uuid REFERENCES policy_change_requests(id) ON DELETE CASCADE,
  approver_id uuid REFERENCES profiles(id),
  approval_type text CHECK (approval_type IN ('legal', 'credit', 'compliance', 'executive')),
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  comments text,
  created_at timestamptz DEFAULT now()
);

-- Policy Test Suites
CREATE TABLE policy_test_suites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id uuid REFERENCES policy_repositories(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  test_cases jsonb NOT NULL DEFAULT '[]',
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Policy Test Runs
CREATE TABLE policy_test_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  suite_id uuid REFERENCES policy_test_suites(id) ON DELETE CASCADE,
  commit_id uuid REFERENCES policy_commits(id),
  status text DEFAULT 'running' CHECK (status IN ('running', 'passed', 'failed')),
  passed_count integer DEFAULT 0,
  failed_count integer DEFAULT 0,
  results jsonb,
  run_by uuid REFERENCES profiles(id),
  run_at timestamptz DEFAULT now(),
  duration_ms integer
);

-- Enable RLS
ALTER TABLE policy_repositories ENABLE ROW LEVEL SECURITY;
ALTER TABLE policy_commits ENABLE ROW LEVEL SECURITY;
ALTER TABLE policy_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE policy_deployments ENABLE ROW LEVEL SECURITY;
ALTER TABLE policy_change_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE policy_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE policy_test_suites ENABLE ROW LEVEL SECURITY;
ALTER TABLE policy_test_runs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for authenticated users
CREATE POLICY "Users can view policy repositories" ON policy_repositories FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create policy repositories" ON policy_repositories FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Users can update own policy repositories" ON policy_repositories FOR UPDATE TO authenticated USING (auth.uid() = created_by);

CREATE POLICY "Users can view policy commits" ON policy_commits FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create policy commits" ON policy_commits FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can view policy branches" ON policy_branches FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can manage policy branches" ON policy_branches FOR ALL TO authenticated USING (true);

CREATE POLICY "Users can view policy deployments" ON policy_deployments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create policy deployments" ON policy_deployments FOR INSERT TO authenticated WITH CHECK (auth.uid() = deployed_by);

CREATE POLICY "Users can view policy change requests" ON policy_change_requests FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create policy change requests" ON policy_change_requests FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Users can update policy change requests" ON policy_change_requests FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Users can view policy approvals" ON policy_approvals FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create policy approvals" ON policy_approvals FOR INSERT TO authenticated WITH CHECK (auth.uid() = approver_id);
CREATE POLICY "Users can update own policy approvals" ON policy_approvals FOR UPDATE TO authenticated USING (auth.uid() = approver_id);

CREATE POLICY "Users can view policy test suites" ON policy_test_suites FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can manage policy test suites" ON policy_test_suites FOR ALL TO authenticated USING (true);

CREATE POLICY "Users can view policy test runs" ON policy_test_runs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create policy test runs" ON policy_test_runs FOR INSERT TO authenticated WITH CHECK (auth.uid() = run_by);

-- Create indexes
CREATE INDEX idx_policy_commits_repository ON policy_commits(repository_id);
CREATE INDEX idx_policy_commits_hash ON policy_commits(commit_hash);
CREATE INDEX idx_policy_branches_repository ON policy_branches(repository_id);
CREATE INDEX idx_policy_deployments_repository ON policy_deployments(repository_id);
CREATE INDEX idx_policy_deployments_status ON policy_deployments(status);
CREATE INDEX idx_policy_change_requests_repository ON policy_change_requests(repository_id);
CREATE INDEX idx_policy_test_runs_suite ON policy_test_runs(suite_id);