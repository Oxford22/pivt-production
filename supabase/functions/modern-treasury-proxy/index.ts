import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const MODERN_TREASURY_API_KEY = Deno.env.get("MODERN_TREASURY_API_KEY");
    const MODERN_TREASURY_ORG_ID = Deno.env.get("MODERN_TREASURY_ORG_ID");
    const MODERN_TREASURY_BASE_URL = Deno.env.get("MODERN_TREASURY_BASE_URL") || "https://app.moderntreasury.com/api";

    // Check if Modern Treasury is configured
    if (!MODERN_TREASURY_API_KEY || !MODERN_TREASURY_ORG_ID) {
      console.log("Modern Treasury not configured, returning mock response");
      
      const { endpoint, method, body } = await req.json();
      
      // Return mock responses for development/demo
      return new Response(
        JSON.stringify(getMockResponse(endpoint, method, body)),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { endpoint, method = "GET", body } = await req.json();

    console.log(`Modern Treasury API call: ${method} ${endpoint}`);

    // Build authorization header (Basic auth with org_id:api_key)
    const authString = btoa(`${MODERN_TREASURY_ORG_ID}:${MODERN_TREASURY_API_KEY}`);

    const response = await fetch(`${MODERN_TREASURY_BASE_URL}${endpoint}`, {
      method,
      headers: {
        "Authorization": `Basic ${authString}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Modern Treasury API error:", data);
      return new Response(
        JSON.stringify({ error: data.message || "Modern Treasury API error" }),
        { 
          status: response.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    return new Response(
      JSON.stringify(data),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in modern-treasury-proxy:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  }
});

// Mock responses for development when Modern Treasury is not configured
function getMockResponse(endpoint: string, method: string, body?: Record<string, unknown>) {
  const now = new Date().toISOString();
  
  // Create counterparty
  if (endpoint === "/counterparties" && method === "POST") {
    const accounts = body?.accounts as Array<Record<string, unknown>> | undefined;
    return {
      id: `cpty_${crypto.randomUUID().slice(0, 8)}`,
      name: body?.name || "Demo Counterparty",
      email: body?.email,
      accountDetails: accounts?.map((acct) => ({
        id: `acct_${crypto.randomUUID().slice(0, 8)}`,
        accountType: acct.account_type || "checking",
        routingNumber: acct.routing_number || "121000358",
        accountNumber: acct.account_number || "****1234",
        routingNumberType: acct.routing_number_type || "aba",
        bankName: acct.name,
      })) || [],
      metadata: body?.metadata,
      createdAt: now,
      updatedAt: now,
    };
  }

  // List counterparties
  if (endpoint.startsWith("/counterparties") && method === "GET" && !endpoint.includes("/cpty_")) {
    return [
      {
        id: "cpty_demo001",
        name: "Acme Corp",
        email: "payments@acme.com",
        accountDetails: [{
          id: "acct_demo001",
          accountType: "checking",
          routingNumber: "121000358",
          accountNumber: "****5678",
          routingNumberType: "aba",
          bankName: "Chase",
        }],
        createdAt: now,
        updatedAt: now,
      },
    ];
  }

  // Create payment order
  if (endpoint === "/payment_orders" && method === "POST") {
    return {
      id: `po_${crypto.randomUUID().slice(0, 8)}`,
      type: body?.type || "ach",
      subtype: body?.subtype,
      amount: body?.amount || 0,
      currency: body?.currency || "USD",
      direction: body?.direction || "credit",
      status: "pending",
      counterpartyId: body?.counterparty_id,
      originatingAccountId: body?.originating_account_id,
      description: body?.description,
      metadata: body?.metadata,
      createdAt: now,
    };
  }

  // List payment orders
  if (endpoint.startsWith("/payment_orders") && method === "GET" && !endpoint.includes("/po_")) {
    return [
      {
        id: "po_demo001",
        type: "wire",
        amount: 1500000,
        currency: "USD",
        direction: "credit",
        status: "completed",
        counterpartyId: "cpty_demo001",
        originatingAccountId: "acct_origin001",
        description: "Acquisition proceeds - Tier 4",
        createdAt: now,
        effectiveDate: now.split("T")[0],
      },
      {
        id: "po_demo002",
        type: "ach",
        subtype: "same_day",
        amount: 250000,
        currency: "USD",
        direction: "credit",
        status: "processing",
        counterpartyId: "cpty_demo002",
        originatingAccountId: "acct_origin001",
        description: "Escrow release",
        createdAt: now,
      },
    ];
  }

  // Ledger account
  if (endpoint === "/ledger_accounts" && method === "POST") {
    return {
      id: `la_${crypto.randomUUID().slice(0, 8)}`,
      name: body?.name || "Escrow Account",
      description: body?.description,
      normalBalance: body?.normal_balance || "credit",
      currency: body?.currency || "USD",
      balances: {
        pendingBalance: { amount: 0, credits: 0, debits: 0 },
        postedBalance: { amount: 0, credits: 0, debits: 0 },
        availableBalance: { amount: 0, credits: 0, debits: 0 },
      },
      ledgerId: body?.ledger_id,
      metadata: body?.metadata,
      createdAt: now,
    };
  }

  // Ledger transaction
  if (endpoint === "/ledger_transactions" && method === "POST") {
    const ledgerEntries = body?.ledger_entries as Array<Record<string, unknown>> | undefined;
    return {
      id: `lt_${crypto.randomUUID().slice(0, 8)}`,
      description: body?.description,
      status: body?.status || "posted",
      metadata: body?.metadata,
      ledgerEntries: ledgerEntries?.map((entry) => ({
        id: `le_${crypto.randomUUID().slice(0, 8)}`,
        amount: entry.amount,
        direction: entry.direction,
        ledgerAccountId: entry.ledger_account_id,
        status: "posted",
      })) || [],
      effectiveDate: body?.effective_date || now.split("T")[0],
      createdAt: now,
    };
  }

  // Default: return empty object
  return {};
}