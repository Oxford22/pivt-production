# PIVT Architectural Moats

> "The best businesses are built on architectural decisions that compound over time. These 5 moats make PIVT defensible, not just functional."

## Overview

PIVT is built on 5 foundational architectural decisions that create compounding competitive advantages:

| Moat | Purpose | Defensibility |
|------|---------|---------------|
| **Cryptographic Proof Chain** | Immutable audit trail | Regulatory compliance, legal protection |
| **Pre-Verified Identity Network** | Instant KYC | Network effects, switching costs |
| **Event Sourcing Architecture** | Complete history | Data moat, AI training data |
| **Float Capture Infrastructure** | Hidden revenue | Margin expansion, Berkshire model |
| **Agent Authorization Protocol** | AI with authority | Future-proof automation |

---

## 1. Cryptographic Proof Chain (Merkle Tree)

### What It Is
Every action in PIVT is cryptographically hashed and linked to previous actions, creating an immutable chain of proof. This is not blockchain—it's practical cryptography for legal and regulatory compliance.

### Database Tables
- `proof_events` - Individual cryptographic events
- `proof_blocks` - Batched events with Merkle roots
- `proof_verifications` - Third-party verification records

### Key Functions
```sql
-- Add an event to the proof chain
SELECT add_proof_event(
  'document_uploaded',      -- event_type
  'document',               -- entity_type
  'document',               -- resource_type
  'doc-uuid',               -- resource_id
  'user',                   -- actor_type
  'user-uuid',              -- actor_id
  '{"filename": "cim.pdf"}' -- event_data
);

-- Verify a proof chain
SELECT verify_proof_chain('deal-uuid');
-- Returns: is_valid, total_events, verified_events, first_event, last_event, chain_hash
```

### Why It Matters
- **Legal Protection**: Every action is provable in court
- **Regulatory Compliance**: SEC, FINRA audit requirements met automatically
- **Dispute Resolution**: "Who did what when" is cryptographically certain
- **Insurance**: Lower E&O premiums with provable processes

### Competitive Advantage
Competitors would need 2+ years to build equivalent infrastructure. By then, PIVT has years of proof data that can't be replicated.

---

## 2. Pre-Verified Identity Network

### What It Is
A network of pre-verified entities (individuals, companies, funds) that can transact instantly without deal-specific KYC. Trust scores degrade over time, creating re-verification revenue.

### Database Tables
- `verified_entities` - Pre-verified individuals and companies
- `entity_relationships` - Trust propagation between entities
- `trust_score_history` - Audit trail of score changes

### Trust Score Calculation
```
Base Score: 50

Additions:
+ KYC Verified: +20
+ Enhanced Verification: +5
+ Accredited Verification: +10
+ Institutional Verification: +15
+ Active Accreditation: +10

Deductions:
- KYC Expired: -10
- Time Decay: -1 per 30 days (max -15)
- Risk Flags: -10 each
- PEP Status: -15
- Sanctions Flag: -25
- Adverse Media: -25
```

### Key Functions
```sql
-- Check if entity is KYC-ready
SELECT * FROM is_kyc_ready('entity-uuid');
-- Returns: is_ready, status, trust_score, expires_in_days, blocking_issues

-- Propagate trust through relationships
SELECT propagate_trust('source-entity-uuid', 'target-entity-uuid', 'advisor');
```

### Network Effects
- Each verified entity makes the network more valuable
- Entities verified for one deal are pre-verified for future deals
- Trust propagates through relationships (advisor → client)
- Competitors can't replicate the network without the entities

### Revenue Model
- Initial verification: $50-500 per entity
- Re-verification (annual): $25-100 per entity
- Premium verification (accredited): $200-1000
- Enterprise API access: $10k-100k/year

---

## 3. Event Sourcing Architecture

### What It Is
Instead of storing current state, PIVT stores every event that ever happened. Current state is derived by replaying events. This creates a complete, immutable history.

### Database Tables
- `deal_events` - All deal-related events
- `deal_snapshots` - Periodic state snapshots for performance
- `event_subscriptions` - Real-time event subscriptions

### Event Types
```
deal_created, deal_updated, deal_status_changed, deal_closed
document_uploaded, document_classified, document_extracted
party_added, party_updated, party_removed
metric_extracted, metric_verified, metric_canonical_set
discrepancy_detected, discrepancy_resolved
approval_requested, approval_granted, approval_rejected
payment_staged, payment_executed, payment_confirmed
kyc_initiated, kyc_completed, kyc_expired
```

### Key Functions
```sql
-- Append an event
SELECT append_deal_event(
  'deal-uuid',
  'metric_extracted',
  '{"metric": "revenue", "value": 120300000}',
  'user-uuid'
);

-- Get current state by replaying events
SELECT get_deal_state('deal-uuid');

-- Time travel: get state at any point in history
SELECT get_deal_state_at('deal-uuid', '2024-06-15 14:30:00');
```

### Why It Matters
- **Complete History**: Never lose data, even "deleted" data
- **Time Travel**: See deal state at any point in history
- **Audit Trail**: Every change is recorded with who/when/why
- **AI Training**: Events are perfect training data for ML models
- **Debugging**: Replay events to understand what happened

### Data Moat
After 1 year: ~1M events across ~1000 deals
After 3 years: ~10M events, enough to train specialized AI models
After 5 years: Irreplaceable dataset of PE deal patterns

---

## 4. Float Capture Infrastructure

### What It Is
Money sits in PIVT accounts between deposit and disbursement. This "float" earns yield. At scale, float becomes a significant revenue stream—the Berkshire Hathaway model.

### Database Tables
- `float_accounts` - Accounts holding money in transit
- `float_transactions` - Every movement of money
- `float_investments` - How float is invested
- `float_metrics_daily` - Daily performance tracking
- `float_optimization_rules` - Rules for maximizing yield

### Float Value Formula
```
Float Value = Principal × Days × Yield Rate / 365

Example:
$10M sitting for 5 days at 5% APY = $6,849 earned
```

### Key Functions
```sql
-- Record a float transaction
SELECT record_float_transaction(
  'deposit',           -- transaction_type
  NULL,                -- from_account_id
  'escrow-account-id', -- to_account_id
  10000000,            -- amount ($10M)
  'deal-uuid'          -- deal_id
);

-- Invest available float
SELECT invest_float(
  'escrow-account-id',
  'money_market',
  5000000  -- $5M to invest
);

-- Get float summary
SELECT * FROM get_float_summary();
-- Returns: total_float_balance, total_invested, total_yield_earned, projected_annual_yield
```

### Optimization Rules
| Rule | Trigger | Action |
|------|---------|--------|
| Overnight Sweep | Balance > $100k | Invest in overnight fund |
| Money Market | Hold > 7 days, Balance > $1M | Invest in money market |
| Treasury | Hold > 30 days, Balance > $5M | Invest in treasuries |
| Delay Outbound ACH | Amount < $100k | Delay 24 hours |
| Accelerate Inbound | Amount > $50k | Use wire instead of ACH |

### Revenue Projection
| AUM in Float | Avg Days | Yield | Annual Revenue |
|--------------|----------|-------|----------------|
| $100M | 5 | 5% | $68,493 |
| $500M | 5 | 5% | $342,466 |
| $1B | 5 | 5% | $684,932 |
| $5B | 5 | 5% | $3,424,658 |

At $5B AUM with 5-day average float, PIVT earns $3.4M/year in pure profit with zero marginal cost.

---

## 5. Agent Authorization Protocol (Guthwine)

### What It Is
A framework for AI agents to act with explicit, bounded, cryptographically-signed authority. Agents can classify documents, verify KYC, calculate waterfalls, and even execute payments—all within defined limits.

### Database Tables
- `agent_registry` - All AI agents with cryptographic identities
- `authority_grants` - Explicit grants of authority to agents
- `agent_actions` - Every action taken by an agent
- `agent_sessions` - Active sessions for rate limiting
- `agent_audit_log` - Detailed audit trail

### Authority Levels
| Level | Name | Description |
|-------|------|-------------|
| 1 | View | Can read data only |
| 2 | Suggest | Can make recommendations |
| 3 | Act with Approval | Can act, but requires human approval |
| 4 | Act Autonomously | Can act within value limits |
| 5 | Full Autonomy | Can act without limits (rare) |

### Default Agents
| Agent | Type | Authority | Limits |
|-------|------|-----------|--------|
| document_classifier | document_processor | Level 2 | 120 actions/min |
| kyc_verifier | kyc_verifier | Level 3 | 30 actions/min |
| waterfall_calculator | waterfall_calculator | Level 3 | 60 actions/min |
| approval_router | approval_router | Level 3 | 60 actions/min |
| payment_executor | payment_executor | Level 4 | $100k/action, $1M/day |

### Key Functions
```sql
-- Check if agent has authority
SELECT * FROM check_agent_authority(
  'agent-uuid',
  'execute_payment',
  'payment',
  'payment-uuid',
  50000  -- $50k value
);
-- Returns: has_authority, authority_grant_id, authority_level, requires_approval, denial_reason

-- Record an agent action
SELECT record_agent_action(
  'agent-uuid',
  'classify_document',
  'document',
  'doc-uuid',
  '{"classification": "cim", "confidence": 0.95}'
);

-- Grant authority to an agent
SELECT grant_agent_authority(
  'user-uuid',           -- grantor
  'agent-uuid',          -- agent
  'deal',                -- scope_type
  'deal-uuid',           -- scope_id
  3,                     -- authority_level
  ARRAY['classify_document', 'extract_data'],
  NULL,                  -- no value limit
  true                   -- requires approval
);
```

### Why It Matters
- **Future-Proof**: Ready for AI agents that don't exist yet
- **Compliance**: Every AI action is auditable and bounded
- **Trust**: Users grant explicit authority, not implicit access
- **Safety**: Rate limits, value limits, and approval requirements
- **Competitive**: First platform with production-ready AI authorization

---

## Implementation Status

| Moat | Migration | Functions | UI | Status |
|------|-----------|-----------|-----|--------|
| Proof Chain | ✅ 20241223800001 | ✅ 5 functions | ⏳ Pending | Ready |
| Identity Network | ✅ 20241223800002 | ✅ 6 functions | ⏳ Pending | Ready |
| Event Sourcing | ✅ 20241223800003 | ✅ 5 functions | ⏳ Pending | Ready |
| Float Capture | ✅ 20241223800004 | ✅ 8 functions | ⏳ Pending | Ready |
| Agent Authorization | ✅ 20241223800005 | ✅ 7 functions | ⏳ Pending | Ready |

## Deployment Checklist

1. **Apply Migrations** (in order)
   ```bash
   supabase db push
   ```

2. **Seed Default Data**
   - Metric definitions (PE taxonomy)
   - Default agents
   - Float optimization rules

3. **Configure Cron Jobs**
   - `process_escalations()` - every minute
   - `calculate_daily_float_metrics()` - daily at midnight
   - `finalize_proof_block()` - every 10 minutes

4. **Set Up Monitoring**
   - Float balance alerts
   - Agent action anomaly detection
   - Proof chain integrity checks

---

## The Compounding Effect

Year 1:
- Proof chain: 100k events
- Identity network: 1,000 verified entities
- Event history: 500 deals
- Float captured: $50k yield
- Agent actions: 1M classified documents

Year 3:
- Proof chain: 5M events (legally defensible history)
- Identity network: 10,000 entities (network effects kick in)
- Event history: 5,000 deals (AI training data)
- Float captured: $500k/year yield
- Agent actions: 10M actions (autonomous deal closing)

Year 5:
- Proof chain: 50M events (regulatory moat)
- Identity network: 50,000 entities (industry standard)
- Event history: 20,000 deals (irreplaceable dataset)
- Float captured: $3M/year yield (pure profit)
- Agent actions: 100M actions (AI handles 80% of work)

**This is how infrastructure companies become monopolies.**
