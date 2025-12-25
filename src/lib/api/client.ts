/**
 * PIVT SDK Client
 * 
 * The goal: A developer can integrate PIVT in an afternoon.
 * 
 * @example
 * ```typescript
 * import PIVT from '@pivt/sdk';
 * 
 * const pivt = new PIVT('sk_live_...');
 * 
 * // Create a deal in 7 lines
 * const deal = await pivt.deals.create({
 *   name: 'CloudMatrix Acquisition',
 *   total_consideration: 61_000_000_000,
 *   target_close: '2025-12-31'
 * });
 * ```
 */

import type {
  Deal, Party, Document, Payment, Blocker, Proof,
  CreateDealRequest, UpdateDealRequest, ListDealsRequest, ListDealsResponse,
  UploadDocumentRequest, ClassifyDocumentResponse,
  CreatePartyRequest, VerifyPartyRequest, VerifyPartyResponse,
  StagePaymentRequest, ExecutePaymentsRequest, ExecutePaymentsResponse,
  ListBlockersRequest, ResolveBlockerRequest,
  GenerateProofRequest, VerifyProofRequest, VerifyProofResponse,
  ExtractCapTableRequest, ExtractCapTableResponse,
  ReconcileDocumentsRequest, ReconcileDocumentsResponse,
  DetectAnomaliesRequest, DetectAnomaliesResponse,
  ScoreRiskRequest, ScoreRiskResponse,
  WebhookEndpoint, WebhookEventType,
  APIError
} from './types';

// ============================================================================
// CONFIGURATION
// ============================================================================

export interface PIVTConfig {
  apiKey: string;
  baseUrl?: string;
  timeout?: number;
  maxRetries?: number;
  sandbox?: boolean;
}

const DEFAULT_CONFIG: Partial<PIVTConfig> = {
  baseUrl: 'https://api.pivt.com/v1',
  timeout: 30000,
  maxRetries: 3,
  sandbox: false
};

// ============================================================================
// HTTP CLIENT
// ============================================================================

class HTTPClient {
  private apiKey: string;
  private baseUrl: string;
  private timeout: number;
  private maxRetries: number;

  constructor(config: PIVTConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.sandbox 
      ? 'https://api.pivt.com/v1/sandbox'
      : (config.baseUrl || DEFAULT_CONFIG.baseUrl!);
    this.timeout = config.timeout || DEFAULT_CONFIG.timeout!;
    this.maxRetries = config.maxRetries || DEFAULT_CONFIG.maxRetries!;
  }

  private async request<T>(
    method: string,
    path: string,
    data?: any,
    options?: { idempotencyKey?: string }
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      'X-PIVT-Client': 'pivt-sdk-js/1.0.0'
    };

    if (options?.idempotencyKey) {
      headers['Idempotency-Key'] = options.idempotencyKey;
    }

    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      try {
        const response = await fetch(url, {
          method,
          headers,
          body: data ? JSON.stringify(data) : undefined,
          signal: AbortSignal.timeout(this.timeout)
        });

        if (!response.ok) {
          const error = await response.json() as APIError;
          
          // Don't retry client errors (4xx)
          if (response.status >= 400 && response.status < 500) {
            throw new PIVTError(error.code, error.message, error.details, error.request_id);
          }
          
          // Retry server errors (5xx)
          throw new Error(`Server error: ${response.status}`);
        }

        return await response.json() as T;
      } catch (error) {
        lastError = error as Error;
        
        if (error instanceof PIVTError) {
          throw error;
        }
        
        // Exponential backoff
        if (attempt < this.maxRetries - 1) {
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
        }
      }
    }

    throw lastError || new Error('Request failed');
  }

  get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  post<T>(path: string, data?: any, options?: { idempotencyKey?: string }): Promise<T> {
    return this.request<T>('POST', path, data, options);
  }

  patch<T>(path: string, data?: any): Promise<T> {
    return this.request<T>('PATCH', path, data);
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>('DELETE', path);
  }
}

// ============================================================================
// ERROR CLASS
// ============================================================================

export class PIVTError extends Error {
  code: string;
  details?: Record<string, any>;
  requestId: string;

  constructor(code: string, message: string, details?: Record<string, any>, requestId?: string) {
    super(message);
    this.name = 'PIVTError';
    this.code = code;
    this.details = details;
    this.requestId = requestId || '';
  }
}

// ============================================================================
// RESOURCE CLASSES
// ============================================================================

class DealsResource {
  constructor(private http: HTTPClient) {}

  /**
   * Create a new deal
   * @example
   * const deal = await pivt.deals.create({
   *   name: 'CloudMatrix Acquisition',
   *   total_consideration: 61_000_000_000,
   *   target_close: '2025-12-31',
   *   deal_type: 'ma_acquisition'
   * });
   */
  async create(data: CreateDealRequest): Promise<Deal> {
    return this.http.post<Deal>('/deals', data);
  }

  /**
   * Get a deal by ID
   */
  async get(dealId: string): Promise<Deal> {
    return this.http.get<Deal>(`/deals/${dealId}`);
  }

  /**
   * Update a deal
   */
  async update(dealId: string, data: UpdateDealRequest): Promise<Deal> {
    return this.http.patch<Deal>(`/deals/${dealId}`, data);
  }

  /**
   * List deals with optional filters
   */
  async list(params?: ListDealsRequest): Promise<ListDealsResponse> {
    const query = params ? `?${new URLSearchParams(params as any)}` : '';
    return this.http.get<ListDealsResponse>(`/deals${query}`);
  }

  /**
   * Close a deal - executes all ready payments
   */
  async close(dealId: string): Promise<Deal> {
    return this.http.post<Deal>(`/deals/${dealId}/close`);
  }

  /**
   * Get deal summary with all related entities
   */
  async summary(dealId: string): Promise<DealSummary> {
    return this.http.get<DealSummary>(`/deals/${dealId}/summary`);
  }
}

interface DealSummary {
  deal: Deal;
  parties: Party[];
  documents: Document[];
  payments: Payment[];
  blockers: Blocker[];
  metrics: {
    total_recipients: number;
    verified_recipients: number;
    total_amount: number;
    staged_amount: number;
    executed_amount: number;
    documents_processed: number;
    blockers_open: number;
  };
}

class DocumentsResource {
  constructor(private http: HTTPClient) {}

  /**
   * Upload a document to a deal
   * @example
   * await pivt.documents.upload(deal.id, {
   *   type: 'cap_table',
   *   file: capTableBuffer
   * });
   */
  async upload(dealId: string, data: Omit<UploadDocumentRequest, 'deal_id'>): Promise<Document> {
    return this.http.post<Document>(`/deals/${dealId}/documents`, {
      ...data,
      deal_id: dealId
    });
  }

  /**
   * Get a document by ID
   */
  async get(documentId: string): Promise<Document> {
    return this.http.get<Document>(`/documents/${documentId}`);
  }

  /**
   * List documents for a deal
   */
  async list(dealId: string): Promise<Document[]> {
    return this.http.get<Document[]>(`/deals/${dealId}/documents`);
  }

  /**
   * Classify a document (trigger AI classification)
   */
  async classify(documentId: string): Promise<ClassifyDocumentResponse> {
    return this.http.post<ClassifyDocumentResponse>(`/documents/${documentId}/classify`);
  }

  /**
   * Get extracted data from a document
   */
  async getExtraction(documentId: string): Promise<Record<string, any>> {
    return this.http.get<Record<string, any>>(`/documents/${documentId}/extraction`);
  }

  /**
   * Supersede a document with a newer version
   */
  async supersede(documentId: string, newDocumentId: string): Promise<Document> {
    return this.http.post<Document>(`/documents/${documentId}/supersede`, {
      new_document_id: newDocumentId
    });
  }
}

class PartiesResource {
  constructor(private http: HTTPClient) {}

  /**
   * Create a party (recipient, buyer, seller, etc.)
   */
  async create(data: CreatePartyRequest): Promise<Party> {
    return this.http.post<Party>('/parties', data);
  }

  /**
   * Get a party by ID
   */
  async get(partyId: string): Promise<Party> {
    return this.http.get<Party>(`/parties/${partyId}`);
  }

  /**
   * List parties for a deal
   */
  async list(dealId: string): Promise<Party[]> {
    return this.http.get<Party[]>(`/deals/${dealId}/parties`);
  }

  /**
   * Start KYC verification for a party
   */
  async verify(data: VerifyPartyRequest): Promise<VerifyPartyResponse> {
    return this.http.post<VerifyPartyResponse>(`/parties/${data.party_id}/verify`, data);
  }

  /**
   * Check if a party is KYC ready (instant check against pre-verified pool)
   */
  async isKYCReady(partyId: string): Promise<{ ready: boolean; trust_score: number; issues: string[] }> {
    return this.http.get(`/parties/${partyId}/kyc-ready`);
  }
}

class PaymentsResource {
  constructor(private http: HTTPClient) {}

  /**
   * Stage a payment for execution
   */
  async stage(data: StagePaymentRequest): Promise<Payment> {
    return this.http.post<Payment>('/payments/stage', data);
  }

  /**
   * Get a payment by ID
   */
  async get(paymentId: string): Promise<Payment> {
    return this.http.get<Payment>(`/payments/${paymentId}`);
  }

  /**
   * List payments for a deal
   */
  async list(dealId: string): Promise<Payment[]> {
    return this.http.get<Payment[]>(`/deals/${dealId}/payments`);
  }

  /**
   * Execute ready payments
   * @example
   * const execution = await pivt.payments.executeReady(deal.id, {
   *   require_confirmation: true
   * });
   */
  async executeReady(dealId: string, options?: { require_confirmation?: boolean }): Promise<ExecutePaymentsResponse> {
    return this.http.post<ExecutePaymentsResponse>(`/deals/${dealId}/payments/execute`, options);
  }

  /**
   * Execute specific payments
   */
  async execute(data: ExecutePaymentsRequest): Promise<ExecutePaymentsResponse> {
    return this.http.post<ExecutePaymentsResponse>('/payments/execute', data);
  }

  /**
   * Cancel a staged payment
   */
  async cancel(paymentId: string): Promise<Payment> {
    return this.http.post<Payment>(`/payments/${paymentId}/cancel`);
  }
}

class BlockersResource {
  constructor(private http: HTTPClient) {}

  /**
   * List blockers for a deal
   * @example
   * const blockers = await pivt.blockers.list(deal.id);
   */
  async list(dealId: string, params?: Omit<ListBlockersRequest, 'deal_id'>): Promise<Blocker[]> {
    const query = params ? `?${new URLSearchParams(params as any)}` : '';
    return this.http.get<Blocker[]>(`/deals/${dealId}/blockers${query}`);
  }

  /**
   * Get a blocker by ID
   */
  async get(blockerId: string): Promise<Blocker> {
    return this.http.get<Blocker>(`/blockers/${blockerId}`);
  }

  /**
   * Resolve a blocker
   */
  async resolve(data: ResolveBlockerRequest): Promise<Blocker> {
    return this.http.post<Blocker>(`/blockers/${data.blocker_id}/resolve`, data);
  }

  /**
   * Dismiss a blocker (mark as not applicable)
   */
  async dismiss(blockerId: string, reason: string): Promise<Blocker> {
    return this.http.post<Blocker>(`/blockers/${blockerId}/dismiss`, { reason });
  }
}

class ProofsResource {
  constructor(private http: HTTPClient) {}

  /**
   * Generate a cryptographic proof for an entity
   * @example
   * const proof = await pivt.proof.generate(payment.id);
   */
  async generate(data: GenerateProofRequest): Promise<Proof> {
    return this.http.post<Proof>('/proofs/generate', data);
  }

  /**
   * Verify a proof
   */
  async verify(data: VerifyProofRequest): Promise<VerifyProofResponse> {
    return this.http.post<VerifyProofResponse>('/proofs/verify', data);
  }

  /**
   * Get proof by hash
   */
  async get(proofHash: string): Promise<Proof> {
    return this.http.get<Proof>(`/proofs/${proofHash}`);
  }

  /**
   * List proofs for an entity
   */
  async list(entityType: string, entityId: string): Promise<Proof[]> {
    return this.http.get<Proof[]>(`/proofs?entity_type=${entityType}&entity_id=${entityId}`);
  }
}

class IntelligenceResource {
  constructor(private http: HTTPClient) {}

  /**
   * Extract cap table from a document
   */
  async extractCapTable(data: ExtractCapTableRequest): Promise<ExtractCapTableResponse> {
    return this.http.post<ExtractCapTableResponse>('/intelligence/extract-cap-table', data);
  }

  /**
   * Classify a document
   */
  async classifyDocument(document: Buffer | string): Promise<ClassifyDocumentResponse> {
    return this.http.post<ClassifyDocumentResponse>('/intelligence/classify', { document });
  }

  /**
   * Reconcile multiple documents for discrepancies
   */
  async reconcile(data: ReconcileDocumentsRequest): Promise<ReconcileDocumentsResponse> {
    return this.http.post<ReconcileDocumentsResponse>('/intelligence/reconcile', data);
  }

  /**
   * Detect anomalies in a deal
   */
  async detectAnomalies(data: DetectAnomaliesRequest): Promise<DetectAnomaliesResponse> {
    return this.http.post<DetectAnomaliesResponse>('/intelligence/detect-anomalies', data);
  }

  /**
   * Screen a party against sanctions lists
   */
  async screenSanctions(partyId: string): Promise<{ clear: boolean; matches: any[] }> {
    return this.http.post(`/intelligence/screen-sanctions`, { party_id: partyId });
  }

  /**
   * Score risk for an entity
   */
  async scoreRisk(data: ScoreRiskRequest): Promise<ScoreRiskResponse> {
    return this.http.post<ScoreRiskResponse>('/intelligence/score-risk', data);
  }

  /**
   * Match entities across documents and databases
   */
  async matchEntities(name: string, dealId?: string): Promise<{ matches: Party[]; confidence: number }> {
    return this.http.post('/intelligence/match-entities', { name, deal_id: dealId });
  }

  /**
   * Analyze network relationships
   */
  async analyzeNetwork(dealId: string): Promise<{ nodes: any[]; edges: any[]; insights: string[] }> {
    return this.http.get(`/intelligence/network/${dealId}`);
  }
}

class WebhooksResource {
  constructor(private http: HTTPClient) {}

  /**
   * Create a webhook endpoint
   */
  async create(url: string, events: WebhookEventType[]): Promise<WebhookEndpoint> {
    return this.http.post<WebhookEndpoint>('/webhooks', { url, events });
  }

  /**
   * List webhook endpoints
   */
  async list(): Promise<WebhookEndpoint[]> {
    return this.http.get<WebhookEndpoint[]>('/webhooks');
  }

  /**
   * Get a webhook endpoint
   */
  async get(webhookId: string): Promise<WebhookEndpoint> {
    return this.http.get<WebhookEndpoint>(`/webhooks/${webhookId}`);
  }

  /**
   * Update a webhook endpoint
   */
  async update(webhookId: string, data: { url?: string; events?: WebhookEventType[]; status?: 'active' | 'disabled' }): Promise<WebhookEndpoint> {
    return this.http.patch<WebhookEndpoint>(`/webhooks/${webhookId}`, data);
  }

  /**
   * Delete a webhook endpoint
   */
  async delete(webhookId: string): Promise<void> {
    return this.http.delete(`/webhooks/${webhookId}`);
  }

  /**
   * Verify a webhook signature
   */
  verifySignature(payload: string, signature: string, secret: string): boolean {
    // HMAC-SHA256 verification
    const crypto = require('crypto');
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(`sha256=${expectedSignature}`)
    );
  }
}

// ============================================================================
// MAIN CLIENT
// ============================================================================

/**
 * PIVT SDK Client
 * 
 * @example
 * ```typescript
 * import PIVT from '@pivt/sdk';
 * 
 * // Production
 * const pivt = new PIVT('sk_live_...');
 * 
 * // Sandbox (test mode)
 * const pivtTest = new PIVT('sk_test_...', { sandbox: true });
 * 
 * // Create a deal
 * const deal = await pivt.deals.create({
 *   name: 'CloudMatrix Acquisition',
 *   total_consideration: 61_000_000_000,
 *   target_close: '2025-12-31',
 *   deal_type: 'ma_acquisition'
 * });
 * 
 * // Upload documents
 * await pivt.documents.upload(deal.id, {
 *   type: 'cap_table',
 *   file: capTableBuffer
 * });
 * 
 * // Check blockers
 * const blockers = await pivt.blockers.list(deal.id);
 * 
 * // Execute ready payments
 * const execution = await pivt.payments.executeReady(deal.id, {
 *   require_confirmation: true
 * });
 * 
 * // Get proof
 * const proof = await pivt.proof.generate({
 *   entity_type: 'payment',
 *   entity_id: execution.executed[0].payment_id
 * });
 * ```
 */
export class PIVT {
  private http: HTTPClient;

  /** Deal operations */
  deals: DealsResource;
  
  /** Document operations */
  documents: DocumentsResource;
  
  /** Party operations */
  parties: PartiesResource;
  
  /** Payment operations */
  payments: PaymentsResource;
  
  /** Blocker operations */
  blockers: BlockersResource;
  
  /** Proof operations */
  proof: ProofsResource;
  
  /** AI Intelligence operations */
  intelligence: IntelligenceResource;
  
  /** Webhook operations */
  webhooks: WebhooksResource;

  constructor(apiKey: string, config?: Partial<PIVTConfig>) {
    const fullConfig: PIVTConfig = {
      apiKey,
      ...DEFAULT_CONFIG,
      ...config
    };

    this.http = new HTTPClient(fullConfig);

    this.deals = new DealsResource(this.http);
    this.documents = new DocumentsResource(this.http);
    this.parties = new PartiesResource(this.http);
    this.payments = new PaymentsResource(this.http);
    this.blockers = new BlockersResource(this.http);
    this.proof = new ProofsResource(this.http);
    this.intelligence = new IntelligenceResource(this.http);
    this.webhooks = new WebhooksResource(this.http);
  }
}

// Default export
export default PIVT;
