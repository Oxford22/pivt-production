/**
 * ComplyAdvantage API client for AML (Anti-Money Laundering) screening
 */

import { supabase } from "@/integrations/supabase/client";

// ============ Types ============

export type MatchType = "sanction" | "pep" | "adverse-media" | "fitness-probity" | "warning";

export type AlertStatus = "open" | "reviewed" | "escalated" | "dismissed" | "confirmed";

export interface AMLMatch {
  matchId: string;
  name: string;
  matchTypes: MatchType[];
  score: number; // 0-100 confidence
  sources: string[];
  countries: string[];
  birthYears?: number[];
  lastUpdated: string;
  details?: {
    aliases?: string[];
    positions?: string[];
    sanctions?: {
      listName: string;
      listedDate: string;
      reason?: string;
    }[];
    media?: {
      title: string;
      date: string;
      url: string;
      snippet: string;
    }[];
  };
}

export interface AMLScreeningResult {
  searchId: string;
  searchTerm: string;
  totalHits: number;
  matches: AMLMatch[];
  monitoringEnabled: boolean;
  searchDate: string;
  expiresAt?: string;
}

export interface OngoingMonitoringAlert {
  alertId: string;
  searchId: string;
  alertType: "new_match" | "removed_match" | "updated_match" | "score_change";
  matchDetails: AMLMatch;
  previousMatch?: AMLMatch;
  createdAt: string;
  status: AlertStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  notes?: string;
}

export interface ScreenEntityParams {
  partyId: string;
  entityName: string;
  entityType: "person" | "company";
  birthYear?: number;
  countries?: string[];
  filters?: MatchType[];
  fuzziness?: number; // 0-1
}

// ============ API Client ============

async function callComplyAdvantageAPI<T>(
  endpoint: string,
  method: "GET" | "POST" | "PATCH" = "POST",
  body?: Record<string, unknown>
): Promise<T> {
  const { data, error } = await supabase.functions.invoke("comply-advantage", {
    body: {
      endpoint,
      method,
      payload: body,
    },
  });

  if (error) {
    throw new Error(`ComplyAdvantage API error: ${error.message}`);
  }

  if (!data.success) {
    throw new Error(data.error || "Unknown error");
  }

  return data.data as T;
}

export const complyAdvantageApi = {
  // Screening
  async screenEntity(params: ScreenEntityParams): Promise<AMLScreeningResult> {
    const filters = params.filters || ["sanction", "pep", "adverse-media"];
    
    return callComplyAdvantageAPI<AMLScreeningResult>("/searches", "POST", {
      search_term: params.entityName,
      client_ref: params.partyId,
      search_profile: params.entityType === "person" ? "default" : "company",
      fuzziness: params.fuzziness ?? 0.6,
      filters: {
        types: filters,
        ...(params.birthYear && { birth_year: params.birthYear }),
        ...(params.countries?.length && { countries: params.countries }),
      },
    });
  },

  async getScreeningResult(searchId: string): Promise<AMLScreeningResult> {
    return callComplyAdvantageAPI<AMLScreeningResult>(`/searches/${searchId}`, "GET");
  },

  async listScreenings(partyId: string): Promise<AMLScreeningResult[]> {
    return callComplyAdvantageAPI<AMLScreeningResult[]>(
      `/searches?client_ref=${partyId}`,
      "GET"
    );
  },

  // Ongoing Monitoring
  async enableMonitoring(searchId: string): Promise<{ monitoringId: string }> {
    return callComplyAdvantageAPI<{ monitoringId: string }>(
      `/searches/${searchId}/monitors`,
      "POST"
    );
  },

  async disableMonitoring(searchId: string): Promise<void> {
    await callComplyAdvantageAPI(`/searches/${searchId}/monitors`, "PATCH", {
      is_monitored: false,
    });
  },

  // Alerts
  async getAlerts(params?: {
    partyId?: string;
    status?: AlertStatus;
    limit?: number;
  }): Promise<OngoingMonitoringAlert[]> {
    const queryParams = new URLSearchParams();
    if (params?.partyId) queryParams.set("client_ref", params.partyId);
    if (params?.status) queryParams.set("status", params.status);
    if (params?.limit) queryParams.set("limit", params.limit.toString());
    
    const query = queryParams.toString() ? `?${queryParams.toString()}` : "";
    return callComplyAdvantageAPI<OngoingMonitoringAlert[]>(`/monitor_alerts${query}`, "GET");
  },

  async updateAlertStatus(
    alertId: string,
    status: AlertStatus,
    notes?: string
  ): Promise<OngoingMonitoringAlert> {
    return callComplyAdvantageAPI<OngoingMonitoringAlert>(
      `/monitor_alerts/${alertId}`,
      "PATCH",
      {
        status,
        ...(notes && { notes }),
      }
    );
  },

  // Batch Screening
  async batchScreen(
    entities: ScreenEntityParams[]
  ): Promise<{ batchId: string; count: number }> {
    const searches = entities.map((e) => ({
      search_term: e.entityName,
      client_ref: e.partyId,
      search_profile: e.entityType === "person" ? "default" : "company",
      fuzziness: e.fuzziness ?? 0.6,
      filters: {
        types: e.filters || ["sanction", "pep", "adverse-media"],
        ...(e.birthYear && { birth_year: e.birthYear }),
        ...(e.countries?.length && { countries: e.countries }),
      },
    }));

    return callComplyAdvantageAPI<{ batchId: string; count: number }>(
      "/searches/batch",
      "POST",
      { searches }
    );
  },

  async getBatchResults(batchId: string): Promise<{
    status: "pending" | "processing" | "completed";
    results: AMLScreeningResult[];
  }> {
    return callComplyAdvantageAPI(`/searches/batch/${batchId}`, "GET");
  },

  // Risk Assessment
  async calculateRiskScore(partyId: string): Promise<{
    overallScore: number; // 0-100
    factors: {
      factor: string;
      score: number;
      weight: number;
      details?: string;
    }[];
    riskLevel: "low" | "medium" | "high" | "critical";
    recommendation: string;
  }> {
    const [screenings, alerts] = await Promise.all([
      this.listScreenings(partyId),
      this.getAlerts({ partyId }),
    ]);

    // Calculate risk based on matches and alerts
    let score = 0;
    const factors: { factor: string; score: number; weight: number; details?: string }[] = [];

    // Latest screening
    const latestScreening = screenings[0];
    if (latestScreening) {
      // Sanctions matches are critical
      const sanctionMatches = latestScreening.matches.filter((m) =>
        m.matchTypes.includes("sanction")
      );
      if (sanctionMatches.length > 0) {
        const sanctionScore = Math.min(100, sanctionMatches.length * 40);
        factors.push({
          factor: "Sanctions Matches",
          score: sanctionScore,
          weight: 0.4,
          details: `${sanctionMatches.length} sanction list matches`,
        });
        score += sanctionScore * 0.4;
      }

      // PEP matches are high risk
      const pepMatches = latestScreening.matches.filter((m) =>
        m.matchTypes.includes("pep")
      );
      if (pepMatches.length > 0) {
        const pepScore = Math.min(80, pepMatches.length * 25);
        factors.push({
          factor: "PEP Matches",
          score: pepScore,
          weight: 0.3,
          details: `${pepMatches.length} politically exposed person matches`,
        });
        score += pepScore * 0.3;
      }

      // Adverse media
      const mediaMatches = latestScreening.matches.filter((m) =>
        m.matchTypes.includes("adverse-media")
      );
      if (mediaMatches.length > 0) {
        const mediaScore = Math.min(60, mediaMatches.length * 15);
        factors.push({
          factor: "Adverse Media",
          score: mediaScore,
          weight: 0.2,
          details: `${mediaMatches.length} adverse media mentions`,
        });
        score += mediaScore * 0.2;
      }
    }

    // Open alerts
    const openAlerts = alerts.filter((a) => a.status === "open");
    if (openAlerts.length > 0) {
      factors.push({
        factor: "Unreviewed Alerts",
        score: Math.min(50, openAlerts.length * 15),
        weight: 0.1,
        details: `${openAlerts.length} alerts pending review`,
      });
      score += Math.min(50, openAlerts.length * 15) * 0.1;
    }

    // Determine risk level
    let riskLevel: "low" | "medium" | "high" | "critical";
    let recommendation: string;

    if (score >= 70) {
      riskLevel = "critical";
      recommendation = "Immediate review required. Do not proceed with transaction until resolved.";
    } else if (score >= 50) {
      riskLevel = "high";
      recommendation = "Enhanced due diligence required. Escalate to compliance officer.";
    } else if (score >= 25) {
      riskLevel = "medium";
      recommendation = "Standard due diligence sufficient. Monitor for changes.";
    } else {
      riskLevel = "low";
      recommendation = "No significant concerns identified. Proceed with standard process.";
    }

    return {
      overallScore: Math.round(score),
      factors,
      riskLevel,
      recommendation,
    };
  },
};

// ============ Hooks ============

export function useComplyAdvantage() {
  return {
    screenEntity: complyAdvantageApi.screenEntity,
    getScreeningResult: complyAdvantageApi.getScreeningResult,
    listScreenings: complyAdvantageApi.listScreenings,
    enableMonitoring: complyAdvantageApi.enableMonitoring,
    disableMonitoring: complyAdvantageApi.disableMonitoring,
    getAlerts: complyAdvantageApi.getAlerts,
    updateAlertStatus: complyAdvantageApi.updateAlertStatus,
    batchScreen: complyAdvantageApi.batchScreen,
    getBatchResults: complyAdvantageApi.getBatchResults,
    calculateRiskScore: complyAdvantageApi.calculateRiskScore,
  };
}
