/**
 * MCP Client for Palantir Foundry integration
 * Connects to Supabase Edge Function that bridges to MCP server
 */

import { supabase } from "@/integrations/supabase/client";

export interface MCPQuery {
  query: string;
  context?: {
    dealId?: string;
    currentView?: string;
    objectTypes?: string[];
  };
}

export interface MCPSource {
  objectType: string;
  primaryKey: string;
  displayName?: string;
}

export interface MCPResponse {
  answer: string;
  sources: MCPSource[];
  suggestedActions?: string[];
  error?: string;
}

/**
 * Query the Deal Assistant via MCP
 * Routes through Supabase Edge Function to MCP server
 */
export async function queryDealAssistant(query: MCPQuery): Promise<MCPResponse> {
  try {
    const { data, error } = await supabase.functions.invoke('mcp-query', {
      body: {
        query: query.query,
        context: query.context || {}
      }
    });

    if (error) {
      console.error('MCP query error:', error);
      return {
        answer: "I apologize, but I encountered an error processing your request. Please try again.",
        sources: [],
        error: error.message
      };
    }

    return data as MCPResponse;
  } catch (err) {
    console.error('MCP client error:', err);
    return {
      answer: "Unable to connect to the deal assistant. Please check your connection and try again.",
      sources: [],
      error: err instanceof Error ? err.message : 'Unknown error'
    };
  }
}

/**
 * Suggested queries for the Deal Assistant
 */
export const SUGGESTED_QUERIES = [
  "Show me all deals closing this quarter",
  "What's the total escrow exposure?",
  "List parties pending KYC verification",
  "Which earnouts are at risk?",
  "Summarize compliance status"
] as const;
