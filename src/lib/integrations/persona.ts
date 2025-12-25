/**
 * Persona API client for KYC (Know Your Customer) and KYB (Know Your Business) verification
 */

import { supabase } from "@/integrations/supabase/client";

// ============ Types ============

export type InquiryStatus = 
  | "created" 
  | "pending" 
  | "completed" 
  | "failed" 
  | "expired"
  | "needs_review"
  | "approved"
  | "declined";

export type VerificationType = 
  | "government-id" 
  | "selfie" 
  | "database" 
  | "document"
  | "phone-number"
  | "email-address";

export type VerificationStatus = "passed" | "failed" | "pending" | "requires_retry";

export interface PersonaInquiry {
  id: string;
  status: InquiryStatus;
  referenceId: string; // Our partyId
  templateId: string;
  createdAt: string;
  completedAt?: string;
  fields?: {
    name?: {
      first: string;
      middle?: string;
      last: string;
    };
    birthdate?: string;
    address?: {
      street1: string;
      street2?: string;
      city: string;
      subdivision: string;
      postalCode: string;
      country: string;
    };
    phoneNumber?: string;
    emailAddress?: string;
    identificationNumber?: string;
  };
  verifications: {
    id: string;
    type: VerificationType;
    status: VerificationStatus;
    attributes?: Record<string, unknown>;
  }[];
  selfie?: {
    photoUrl: string;
    centerPhotoUrl?: string;
  };
}

export interface PersonaInquirySession {
  sessionToken: string;
  inquiryId: string;
  expiresAt: string;
}

export interface PersonaReport {
  id: string;
  inquiryId: string;
  reportType: "watchlist" | "adverse-media";
  status: "pending" | "ready";
  result?: {
    matchStatus: "no_match" | "potential_match" | "match";
    matches: {
      name: string;
      matchTypes: string[];
      sources: string[];
      countries: string[];
    }[];
  };
}

export interface CreateInquiryParams {
  partyId: string;
  partyType: "individual" | "business";
  templateId?: string;
  prefillData?: {
    nameFirst?: string;
    nameLast?: string;
    emailAddress?: string;
    phoneNumber?: string;
    birthdate?: string;
    addressStreet1?: string;
    addressCity?: string;
    addressSubdivision?: string;
    addressPostalCode?: string;
    addressCountryCode?: string;
  };
}

// ============ API Client ============

async function callPersonaAPI<T>(
  endpoint: string,
  method: "GET" | "POST" | "PATCH" = "GET",
  body?: Record<string, unknown>
): Promise<T> {
  const { data, error } = await supabase.functions.invoke("persona", {
    body: {
      endpoint,
      method,
      payload: body,
    },
  });

  if (error) {
    throw new Error(`Persona API error: ${error.message}`);
  }

  if (!data.success) {
    throw new Error(data.error || "Unknown error");
  }

  return data.data as T;
}

export const personaApi = {
  // Inquiries
  async createInquiry(params: CreateInquiryParams): Promise<PersonaInquiry> {
    const templateId = params.templateId || (
      params.partyType === "individual"
        ? import.meta.env.VITE_PERSONA_INDIVIDUAL_TEMPLATE
        : import.meta.env.VITE_PERSONA_BUSINESS_TEMPLATE
    );

    return callPersonaAPI<PersonaInquiry>("/inquiries", "POST", {
      data: {
        attributes: {
          "inquiry-template-id": templateId,
          "reference-id": params.partyId,
          ...(params.prefillData && {
            fields: {
              "name-first": params.prefillData.nameFirst,
              "name-last": params.prefillData.nameLast,
              "email-address": params.prefillData.emailAddress,
              "phone-number": params.prefillData.phoneNumber,
              birthdate: params.prefillData.birthdate,
              "address-street-1": params.prefillData.addressStreet1,
              "address-city": params.prefillData.addressCity,
              "address-subdivision": params.prefillData.addressSubdivision,
              "address-postal-code": params.prefillData.addressPostalCode,
              "address-country-code": params.prefillData.addressCountryCode,
            },
          }),
        },
      },
    });
  },

  async getInquiry(inquiryId: string): Promise<PersonaInquiry> {
    return callPersonaAPI<PersonaInquiry>(`/inquiries/${inquiryId}`);
  },

  async listInquiries(partyId: string): Promise<PersonaInquiry[]> {
    return callPersonaAPI<PersonaInquiry[]>(
      `/inquiries?filter[reference-id]=${partyId}`
    );
  },

  async resumeInquiry(inquiryId: string): Promise<PersonaInquirySession> {
    return callPersonaAPI<PersonaInquirySession>(
      `/inquiries/${inquiryId}/resume`,
      "POST"
    );
  },

  async approveInquiry(inquiryId: string): Promise<PersonaInquiry> {
    return callPersonaAPI<PersonaInquiry>(
      `/inquiries/${inquiryId}/approve`,
      "POST"
    );
  },

  async declineInquiry(inquiryId: string, reason?: string): Promise<PersonaInquiry> {
    return callPersonaAPI<PersonaInquiry>(
      `/inquiries/${inquiryId}/decline`,
      "POST",
      reason ? { meta: { "decline-reason": reason } } : undefined
    );
  },

  // Verification Session for embedded flow
  async createVerificationSession(params: {
    partyId: string;
    partyType: "individual" | "business";
    redirectUri?: string;
  }): Promise<{ sessionToken: string; inquiryId: string }> {
    const inquiry = await this.createInquiry({
      partyId: params.partyId,
      partyType: params.partyType,
    });

    const session = await callPersonaAPI<{ data: { attributes: { "session-token": string } } }>(
      `/inquiries/${inquiry.id}/generate-one-time-link`,
      "POST"
    );

    return {
      sessionToken: session.data.attributes["session-token"],
      inquiryId: inquiry.id,
    };
  },

  // Reports (Watchlist, Adverse Media)
  async createWatchlistReport(inquiryId: string): Promise<PersonaReport> {
    return callPersonaAPI<PersonaReport>("/reports/watchlist", "POST", {
      data: {
        attributes: {
          "inquiry-id": inquiryId,
        },
      },
    });
  },

  async getReport(reportId: string): Promise<PersonaReport> {
    return callPersonaAPI<PersonaReport>(`/reports/${reportId}`);
  },
};

// ============ Hooks ============

export function usePersona() {
  return {
    createInquiry: personaApi.createInquiry,
    getInquiry: personaApi.getInquiry,
    listInquiries: personaApi.listInquiries,
    resumeInquiry: personaApi.resumeInquiry,
    approveInquiry: personaApi.approveInquiry,
    declineInquiry: personaApi.declineInquiry,
    createVerificationSession: personaApi.createVerificationSession,
    createWatchlistReport: personaApi.createWatchlistReport,
    getReport: personaApi.getReport,
  };
}
