# PIVT API Reference

> **Version:** 1.0.0  
> **Base URL:** `https://api.pivt.io/v1`  
> **Authentication:** Bearer token (API key)

## Overview

The PIVT API enables programmatic access to private equity deal management, document processing, and AI-powered financial analysis. Built with Stripe-style developer experience principles.

## Authentication

All API requests require authentication via API key:

```bash
curl https://api.pivt.io/v1/deals \
  -H "Authorization: Bearer sk_live_your_api_key"
```

### API Key Types

| Prefix | Environment | Description |
|--------|-------------|-------------|
| `sk_live_` | Production | Live API key for production use |
| `sk_test_` | Sandbox | Test API key for development |

### Rate Limits

| Plan | Requests/min | Documents/day |
|------|--------------|---------------|
| Starter | 60 | 100 |
| Professional | 300 | 1,000 |
| Enterprise | 1,000 | Unlimited |

---

## Deals

### Create a Deal

```http
POST /v1/deals
```

**Request Body:**

```json
{
  "name": "Acme Corp Acquisition",
  "deal_type": "ma_acquisition",
  "total_consideration": 50000000,
  "currency": "USD",
  "expected_close_date": "2024-03-15",
  "metadata": {
    "internal_id": "DEAL-2024-001"
  }
}
```

**Response:**

```json
{
  "id": "deal_abc123",
  "object": "deal",
  "name": "Acme Corp Acquisition",
  "deal_type": "ma_acquisition",
  "total_consideration": 50000000,
  "currency": "USD",
  "status": "draft",
  "expected_close_date": "2024-03-15",
  "created_at": "2024-01-15T10:30:00Z",
  "metadata": {
    "internal_id": "DEAL-2024-001"
  }
}
```

### List Deals

```http
GET /v1/deals
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `status` | string | Filter by status (draft, active, closed) |
| `deal_type` | string | Filter by deal type |
| `limit` | integer | Number of results (default: 10, max: 100) |
| `starting_after` | string | Cursor for pagination |

### Retrieve a Deal

```http
GET /v1/deals/{deal_id}
```

### Update a Deal

```http
PATCH /v1/deals/{deal_id}
```

---

## Documents

### Upload a Document

```http
POST /v1/documents
```

**Request (multipart/form-data):**

| Field | Type | Description |
|-------|------|-------------|
| `file` | file | The document file (PDF, DOCX, XLSX) |
| `deal_id` | string | Associated deal ID |
| `type` | string | Document type (optional, auto-classified if omitted) |

**Response:**

```json
{
  "id": "doc_xyz789",
  "object": "document",
  "deal_id": "deal_abc123",
  "filename": "Stock_Purchase_Agreement.pdf",
  "type": "spa",
  "classification_confidence": 0.94,
  "status": "uploaded",
  "size_bytes": 2458624,
  "created_at": "2024-01-15T10:35:00Z"
}
```

### Classify a Document

```http
POST /v1/documents/{document_id}/classify
```

**Response:**

```json
{
  "id": "doc_xyz789",
  "type": "spa",
  "confidence": 0.94,
  "alternatives": [
    {"type": "closing_statement", "confidence": 0.03},
    {"type": "cap_table", "confidence": 0.02}
  ],
  "model_version": "pivt-classifier-v1"
}
```

### Extract Data from Document

```http
POST /v1/documents/{document_id}/extract
```

**Response:**

```json
{
  "id": "extraction_def456",
  "document_id": "doc_xyz789",
  "status": "completed",
  "metrics": [
    {
      "name": "Revenue",
      "value": 45000000,
      "confidence": 0.92,
      "source_text": "Total Revenue: $45,000,000",
      "page": 3
    },
    {
      "name": "EBITDA",
      "value": 8500000,
      "confidence": 0.88,
      "source_text": "EBITDA: $8.5M",
      "page": 3
    }
  ],
  "entities": [
    {"name": "Buyer Corp", "type": "organization", "role": "buyer"},
    {"name": "Target Inc", "type": "organization", "role": "target"}
  ],
  "processing_time_ms": 2340
}
```

---

## Parties

### Add a Party to Deal

```http
POST /v1/deals/{deal_id}/parties
```

**Request Body:**

```json
{
  "name": "John Smith",
  "type": "individual",
  "role": "shareholder",
  "ownership_pct": 25.5,
  "email": "john@example.com",
  "bank_account": {
    "routing_number": "021000021",
    "account_number": "****1234"
  }
}
```

### Verify a Party (KYC)

```http
POST /v1/parties/{party_id}/verify
```

**Response:**

```json
{
  "id": "party_ghi012",
  "verification_status": "verified",
  "trust_score": 87,
  "checks": {
    "identity": "passed",
    "sanctions": "clear",
    "pep": "clear",
    "adverse_media": "clear"
  },
  "verified_at": "2024-01-15T11:00:00Z"
}
```

---

## Payments

### Stage a Payment

```http
POST /v1/deals/{deal_id}/payments
```

**Request Body:**

```json
{
  "party_id": "party_ghi012",
  "amount": 12500000,
  "currency": "USD",
  "payment_method": "wire",
  "scheduled_date": "2024-03-15"
}
```

### Execute Payments

```http
POST /v1/deals/{deal_id}/payments/execute
```

**Response:**

```json
{
  "execution_id": "exec_jkl345",
  "deal_id": "deal_abc123",
  "status": "processing",
  "payments": [
    {
      "id": "pmt_001",
      "party_id": "party_ghi012",
      "amount": 12500000,
      "status": "initiated"
    }
  ],
  "total_amount": 50000000,
  "initiated_at": "2024-03-15T09:00:00Z"
}
```

---

## AI Intelligence

### Classify Document (AI)

```http
POST /v1/ai/classify
```

**Request Body:**

```json
{
  "content": "Base64 encoded document content...",
  "filename": "document.pdf"
}
```

### Extract Financials (AI)

```http
POST /v1/ai/extract
```

**Request Body:**

```json
{
  "document_id": "doc_xyz789",
  "document_type": "spa"
}
```

### Validate Documents (AI)

```http
POST /v1/ai/validate
```

**Request Body:**

```json
{
  "deal_id": "deal_abc123",
  "document_ids": ["doc_xyz789", "doc_abc456"]
}
```

**Response:**

```json
{
  "validation_status": "completed",
  "consistency_score": 0.92,
  "discrepancies": [
    {
      "field": "purchase_price",
      "severity": "high",
      "documents": ["SPA.pdf", "Closing Statement.pdf"],
      "values": [100000000, 95000000],
      "difference_pct": 5.0,
      "recommendation": "Verify correct purchase price with counsel"
    }
  ]
}
```

### Predict Deal Outcome (AI)

```http
POST /v1/ai/predict
```

**Request Body:**

```json
{
  "deal_id": "deal_abc123"
}
```

**Response:**

```json
{
  "predictions": {
    "close_probability": 0.87,
    "estimated_close_date": "2024-03-12",
    "estimated_close_days": 12,
    "risk_score": 0.23
  },
  "risk_factors": [
    {"factor": "Document completeness", "impact": "medium", "score": 0.85},
    {"factor": "Party verification status", "impact": "high", "score": 0.92}
  ],
  "recommendations": [
    "Complete KYC verification for all parties",
    "Upload missing closing documents"
  ]
}
```

---

## Webhooks

### Create Webhook Endpoint

```http
POST /v1/webhooks
```

**Request Body:**

```json
{
  "url": "https://your-app.com/webhooks/pivt",
  "events": ["deal.created", "document.extracted", "payment.confirmed"],
  "description": "Production webhook endpoint"
}
```

**Response:**

```json
{
  "id": "whk_mno678",
  "url": "https://your-app.com/webhooks/pivt",
  "secret": "whsec_abc123...",
  "events": ["deal.created", "document.extracted", "payment.confirmed"],
  "status": "active",
  "created_at": "2024-01-15T12:00:00Z"
}
```

### Webhook Event Types

| Event | Description |
|-------|-------------|
| `deal.created` | A new deal was created |
| `deal.updated` | Deal details were updated |
| `deal.status_changed` | Deal status changed |
| `deal.closed` | Deal was successfully closed |
| `document.uploaded` | A document was uploaded |
| `document.classified` | Document type was classified |
| `document.extracted` | Data was extracted from document |
| `party.verification.passed` | KYC verification passed |
| `party.verification.failed` | KYC verification failed |
| `payment.staged` | Payment was staged |
| `payment.confirmed` | Payment was confirmed |
| `blocker.created` | A new blocker was identified |
| `blocker.resolved` | Blocker was resolved |

### Webhook Payload Format

```json
{
  "id": "evt_pqr901",
  "type": "deal.created",
  "created": "2024-01-15T10:30:00Z",
  "data": {
    "object": {
      "id": "deal_abc123",
      "name": "Acme Corp Acquisition",
      "status": "draft"
    }
  }
}
```

### Verifying Webhook Signatures

```python
import hmac
import hashlib

def verify_webhook(payload, signature, secret):
    timestamp, sig = signature.split(',')
    timestamp = timestamp.split('=')[1]
    sig = sig.split('=')[1]
    
    signed_payload = f"{timestamp}.{payload}"
    expected_sig = hmac.new(
        secret.encode(),
        signed_payload.encode(),
        hashlib.sha256
    ).hexdigest()
    
    return hmac.compare_digest(sig, expected_sig)
```

---

## Sandbox

### Generate Test Deal

```http
POST /v1/sandbox/deals
```

**Request Body:**

```json
{
  "scenario": "simple_acquisition"
}
```

**Available Scenarios:**

| Scenario | Description |
|----------|-------------|
| `simple_acquisition` | 2-party acquisition with 5 shareholders |
| `pe_buyout` | PE buyout with preferred return waterfall |
| `multi_tranche_closing` | Multi-tranche closing with escrow |
| `100_recipient_deal` | Large cap table with 100 recipients |
| `kyc_failure` | Deal with KYC verification failure |
| `discrepancy_detection` | Deal with document discrepancies |

### Reset Sandbox Data

```http
POST /v1/sandbox/reset
```

### Test Payment Methods

| Card Number | Behavior |
|-------------|----------|
| `4242424242424242` | Always succeeds |
| `4000000000000002` | Card declined |
| `4000000000009995` | Insufficient funds |

---

## Status Page

### Get System Status

```http
GET /v1/status
```

**Response:**

```json
{
  "status": "operational",
  "components": {
    "api": {"status": "operational", "latency_ms": 45},
    "database": {"status": "operational", "latency_ms": 12},
    "ai_services": {"status": "operational", "latency_ms": 150},
    "document_processing": {"status": "operational", "latency_ms": 2500}
  },
  "uptime_30d": 99.98,
  "updated_at": "2024-01-15T12:00:00Z"
}
```

---

## Errors

### Error Response Format

```json
{
  "error": {
    "type": "invalid_request_error",
    "code": "missing_required_field",
    "message": "The 'name' field is required",
    "param": "name",
    "doc_url": "https://docs.pivt.io/errors/missing_required_field"
  }
}
```

### Error Types

| Type | Description |
|------|-------------|
| `invalid_request_error` | Invalid parameters or missing fields |
| `authentication_error` | Invalid or missing API key |
| `rate_limit_error` | Too many requests |
| `api_error` | Internal server error |
| `validation_error` | Business logic validation failed |

### HTTP Status Codes

| Code | Description |
|------|-------------|
| `200` | Success |
| `201` | Created |
| `400` | Bad Request |
| `401` | Unauthorized |
| `403` | Forbidden |
| `404` | Not Found |
| `429` | Rate Limited |
| `500` | Internal Error |

---

## SDKs

### TypeScript/JavaScript

```bash
npm install @pivt/sdk
```

```typescript
import { Pivt } from '@pivt/sdk';

const pivt = new Pivt('sk_live_your_api_key');

// Create a deal
const deal = await pivt.deals.create({
  name: 'Acme Corp Acquisition',
  deal_type: 'ma_acquisition',
  total_consideration: 50000000
});

// Upload a document
const document = await pivt.documents.upload({
  deal_id: deal.id,
  file: fs.createReadStream('spa.pdf')
});

// Extract data
const extraction = await pivt.documents.extract(document.id);
```

### Python

```bash
pip install pivt
```

```python
import pivt

client = pivt.Client('sk_live_your_api_key')

# Create a deal
deal = client.deals.create(
    name='Acme Corp Acquisition',
    deal_type='ma_acquisition',
    total_consideration=50000000
)

# Upload a document
with open('spa.pdf', 'rb') as f:
    document = client.documents.upload(
        deal_id=deal.id,
        file=f
    )

# Extract data
extraction = client.documents.extract(document.id)
```

---

## Changelog

### v1.0.0 (2024-01-15)

- Initial API release
- Deal management endpoints
- Document upload and AI classification
- Financial data extraction
- Party management and KYC verification
- Payment staging and execution
- Webhook system
- Sandbox environment

---

## Support

- **Documentation:** https://docs.pivt.io
- **Status Page:** https://status.pivt.io
- **Email:** api-support@pivt.io
- **Discord:** https://discord.gg/pivt
