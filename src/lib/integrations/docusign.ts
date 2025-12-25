/**
 * DocuSign API client for M&A document signing workflows
 */

import { supabase } from "@/integrations/supabase/client";

// ============ Types ============

export type DocumentType = 
  | "nda" 
  | "loi" 
  | "spa" 
  | "escrow_agreement" 
  | "closing_certificate"
  | "amendment"
  | "consent";

export type EnvelopeStatus = 
  | "created" 
  | "sent" 
  | "delivered" 
  | "completed" 
  | "declined" 
  | "voided";

export interface DocuSignEnvelope {
  envelopeId: string;
  status: EnvelopeStatus;
  emailSubject: string;
  documents: {
    documentId: string;
    name: string;
    order: number;
  }[];
  recipients: {
    signers: {
      email: string;
      name: string;
      recipientId: string;
      routingOrder: number;
      status: "created" | "sent" | "delivered" | "completed" | "declined";
      signedDateTime?: string;
    }[];
    carbonCopies?: {
      email: string;
      name: string;
      recipientId: string;
    }[];
  };
  createdDateTime: string;
  sentDateTime?: string;
  completedDateTime?: string;
  metadata?: {
    dealId?: string;
    documentType?: DocumentType;
  };
}

export interface DocuSignTemplate {
  templateId: string;
  name: string;
  description?: string;
  documentType: DocumentType;
  roles: {
    roleId: string;
    roleName: string;
    required: boolean;
  }[];
}

export interface CreateEnvelopeParams {
  dealId: string;
  documentType: DocumentType;
  templateId: string;
  signers: {
    email: string;
    name: string;
    roleName: string;
    routingOrder?: number;
  }[];
  carbonCopies?: {
    email: string;
    name: string;
  }[];
  prefillData?: Record<string, string>;
  emailSubject?: string;
  emailBody?: string;
}

export interface EmbeddedSigningSession {
  url: string;
  expiresAt: string;
}

// ============ API Client ============

async function callDocuSignAPI<T>(
  endpoint: string,
  method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
  body?: Record<string, unknown>
): Promise<T> {
  const { data, error } = await supabase.functions.invoke("docusign", {
    body: {
      endpoint,
      method,
      payload: body,
    },
  });

  if (error) {
    throw new Error(`DocuSign API error: ${error.message}`);
  }

  if (!data.success) {
    throw new Error(data.error || "Unknown error");
  }

  return data.data as T;
}

export const docuSignApi = {
  // Envelopes
  async createEnvelope(params: CreateEnvelopeParams): Promise<DocuSignEnvelope> {
    return callDocuSignAPI<DocuSignEnvelope>("/envelopes", "POST", {
      templateId: params.templateId,
      templateRoles: params.signers.map((signer, index) => ({
        email: signer.email,
        name: signer.name,
        roleName: signer.roleName,
        routingOrder: signer.routingOrder || index + 1,
      })),
      status: "sent",
      emailSubject: params.emailSubject || `Please sign: ${params.documentType.toUpperCase()}`,
      emailBlurb: params.emailBody,
      customFields: {
        textCustomFields: [
          { name: "dealId", value: params.dealId },
          { name: "documentType", value: params.documentType },
        ],
      },
    });
  },

  async getEnvelope(envelopeId: string): Promise<DocuSignEnvelope> {
    return callDocuSignAPI<DocuSignEnvelope>(`/envelopes/${envelopeId}`);
  },

  async listEnvelopes(dealId?: string): Promise<DocuSignEnvelope[]> {
    const query = dealId ? `?custom_field=dealId:${dealId}` : "";
    return callDocuSignAPI<DocuSignEnvelope[]>(`/envelopes${query}`);
  },

  async voidEnvelope(envelopeId: string, voidedReason: string): Promise<void> {
    await callDocuSignAPI(`/envelopes/${envelopeId}`, "PUT", {
      status: "voided",
      voidedReason,
    });
  },

  // Embedded Signing
  async getEmbeddedSigningUrl(
    envelopeId: string,
    email: string,
    returnUrl: string
  ): Promise<EmbeddedSigningSession> {
    // First get the recipient ID
    const envelope = await this.getEnvelope(envelopeId);
    const signer = envelope.recipients.signers.find((s) => s.email === email);
    
    if (!signer) {
      throw new Error("Signer not found in envelope");
    }

    return callDocuSignAPI<EmbeddedSigningSession>(
      `/envelopes/${envelopeId}/views/recipient`,
      "POST",
      {
        email: signer.email,
        userName: signer.name,
        recipientId: signer.recipientId,
        returnUrl,
        authenticationMethod: "none",
      }
    );
  },

  // Documents
  async downloadDocument(
    envelopeId: string,
    documentId: string
  ): Promise<Blob> {
    const { data, error } = await supabase.functions.invoke("docusign", {
      body: {
        endpoint: `/envelopes/${envelopeId}/documents/${documentId}`,
        method: "GET",
        responseType: "blob",
      },
    });

    if (error) {
      throw new Error(`DocuSign download error: ${error.message}`);
    }

    return data as Blob;
  },

  async downloadCombinedDocument(envelopeId: string): Promise<Blob> {
    return this.downloadDocument(envelopeId, "combined");
  },

  async downloadCertificate(envelopeId: string): Promise<Blob> {
    return this.downloadDocument(envelopeId, "certificate");
  },

  // Templates
  async listTemplates(): Promise<DocuSignTemplate[]> {
    return callDocuSignAPI<DocuSignTemplate[]>("/templates");
  },

  async getTemplate(templateId: string): Promise<DocuSignTemplate> {
    return callDocuSignAPI<DocuSignTemplate>(`/templates/${templateId}`);
  },

  // Reminders
  async sendReminder(envelopeId: string): Promise<void> {
    await callDocuSignAPI(`/envelopes/${envelopeId}/notification`, "PUT", {
      useAccountDefaults: false,
      reminders: {
        reminderEnabled: true,
        reminderDelay: 0,
        reminderFrequency: 1,
      },
    });
  },
};

// ============ Hooks ============

export function useDocuSign() {
  return {
    createEnvelope: docuSignApi.createEnvelope,
    getEnvelope: docuSignApi.getEnvelope,
    listEnvelopes: docuSignApi.listEnvelopes,
    voidEnvelope: docuSignApi.voidEnvelope,
    getEmbeddedSigningUrl: docuSignApi.getEmbeddedSigningUrl,
    downloadDocument: docuSignApi.downloadDocument,
    downloadCombinedDocument: docuSignApi.downloadCombinedDocument,
    downloadCertificate: docuSignApi.downloadCertificate,
    listTemplates: docuSignApi.listTemplates,
    getTemplate: docuSignApi.getTemplate,
    sendReminder: docuSignApi.sendReminder,
  };
}
