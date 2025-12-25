# PIVT Demo Documentation

## Overview

PIVT is an autonomous M&A deal execution platform that catches errors, verifies identities, and executes wire transfers with cryptographic audit trails.

## Demo URLs

| URL | Description |
|-----|-------------|
| `/demo` | Demo landing page - Start here |
| `/demo/live` | Guided 5-step demo walkthrough |
| `/demo/realtime` | Real-time document processing (Magic Moment) |
| `/demo/dashboard` | Platform metrics dashboard |
| `/demo/integrations` | Integrations showcase |
| `/demo/audit` | Compliance audit trail |

## Quick Start

1. Navigate to `/demo`
2. Click "Start Demo" button
3. The system will seed the Apex Technologies Acquisition ($75M) deal
4. You'll be redirected to the real-time demo experience

## Demo Credentials

No login required. The demo uses anonymous authentication.

## Sample Data

### Apex Technologies Acquisition

- **Purchase Price:** $75,000,000
- **Escrow:** $7,500,000 (10%)
- **Recipients:** 23 shareholders
- **Phase:** Verification

### Pre-loaded Discrepancies

| Type | Severity | Description |
|------|----------|-------------|
| Name Mismatch | CRITICAL | "Michael Chen" vs "Mike Chen" in cap table vs payout schedule |
| Amount Variance | CRITICAL | $2,340,000 vs $2,034,000 for David Kim |
| Missing Recipient | HIGH | "Acme Holdings LLC" in cap table but not in payout schedule |
| Bank Mismatch | HIGH | Sarah Johnson's bank account name vs legal name |

## Key Features to Demo

### 1. Document Processing Pipeline

Upload a document and watch the autonomous pipeline:
1. **Ingest** - Document received
2. **Classify** - AI identifies document type
3. **Extract** - AI extracts structured data
4. **Validate** - Cross-document validation
5. **Complete** - Results ready

### 2. Discrepancy Detection (The "Money Shot")

Watch discrepancies appear in real-time as documents are processed:
- Critical issues pulse with red glow
- Cards slide in with animation
- Financial impact displayed prominently

### 3. Resolution Workflow

Click "Resolve" on any discrepancy to:
- See side-by-side comparison
- Select correct value
- Provide justification
- Create audit trail entry

### 4. Wire Instructions

Generate professional PDF wire instructions:
- Masked account numbers (last 4 digits)
- Verification status per recipient
- Document hash for integrity

### 5. Audit Trail

View cryptographic audit trail:
- SHA-256 hash chain
- Tamper detection
- Export to PDF/JSON

## Environment Variables

Required for full functionality:

```bash
# Supabase
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key

# For Edge Functions
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
GEMINI_API_KEY=your_gemini_api_key
```

## Deployment

### Frontend (Lovable/Vercel)

The frontend automatically deploys via Lovable's GitHub integration.

### Edge Functions

Deploy Edge Functions to Supabase:

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Deploy all functions
supabase functions deploy audit-create
supabase functions deploy audit-verify
supabase functions deploy document-ingest
supabase functions deploy document-classify
supabase functions deploy document-process
supabase functions deploy cross-validate
supabase functions deploy impact-calculate
supabase functions deploy notify-team
supabase functions deploy fraud-check
supabase functions deploy demo-seed
supabase functions deploy demo-reset
supabase functions deploy generate-wire-pdf
supabase functions deploy generate-audit-pdf
supabase functions deploy payment-initiate
supabase functions deploy payment-webhook
```

### Database Migrations

Apply migrations to Supabase:

```bash
supabase db push
```

## Known Issues

1. **Sample Documents**: The demo-seed function creates document records but actual files need to be uploaded to Supabase Storage manually.

2. **RLS Policies**: Row-Level Security policies are defined in migrations but need to be applied to Supabase.

3. **Real-time Subscriptions**: Require Supabase Realtime to be enabled on the project.

## Workarounds

### If Demo Seed Fails

1. Check Supabase connection in browser console
2. Verify environment variables are set
3. Try clicking "Reset Demo" and then "Start Demo" again

### If Real-time Updates Don't Appear

1. Check browser console for WebSocket errors
2. Verify Supabase Realtime is enabled
3. Refresh the page

## Demo Script

### For PE Firms

1. Start at `/demo` - "This is PIVT, the operating system for M&A"
2. Click Start Demo - "Let me show you a real deal"
3. Point out the 23 recipients - "Typical complexity for a $75M deal"
4. Show the discrepancies - "These are errors we caught automatically"
5. Click on critical discrepancy - "This name mismatch could delay closing by weeks"
6. Resolve one discrepancy - "One click to fix, full audit trail"
7. Generate wire instructions - "Ready for execution"

### For Law Firms

1. Focus on audit trail - "Every action is cryptographically logged"
2. Show hash chain - "Tamper-proof, court-admissible"
3. Export audit PDF - "Ready for regulatory review"
4. Emphasize compliance - "SOC 2 Type II, bank-grade security"

## Support

For issues or questions, contact the PIVT team.
