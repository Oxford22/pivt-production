import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface MCPQuery {
  query: string;
  context?: {
    dealId?: string;
    currentView?: string;
    objectTypes?: string[];
  };
}

interface MCPResponse {
  answer: string;
  sources: { objectType: string; primaryKey: string; displayName?: string }[];
  suggestedActions?: string[];
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { query, context } = await req.json() as MCPQuery;
    
    console.log('MCP Query received:', { query, context });

    const mcpServiceUrl = Deno.env.get("MCP_SERVICE_URL");
    const foundryToken = Deno.env.get("PALANTIR_FOUNDRY_TOKEN");

    // If MCP service is configured, route to it
    if (mcpServiceUrl && foundryToken) {
      try {
        const mcpResponse = await fetch(mcpServiceUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${foundryToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            tool: 'search_foundry_ontology',
            arguments: {
              query,
              objectTypes: context?.objectTypes || ['Deal', 'Party', 'EscrowCondition', 'Earnout', 'ComplianceCheck'],
              dealId: context?.dealId
            }
          })
        });

        if (mcpResponse.ok) {
          const data = await mcpResponse.json();
          return new Response(JSON.stringify(data), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }
      } catch (mcpError) {
        console.error('MCP service error:', mcpError);
      }
    }

    // Fallback: Provide intelligent mock responses based on query patterns
    const response = generateMockResponse(query, context);
    
    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('MCP query error:', error);
    return new Response(
      JSON.stringify({ 
        answer: 'I apologize, but I encountered an error processing your request.',
        sources: [],
        error: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

function generateMockResponse(query: string, context?: MCPQuery['context']): MCPResponse {
  const lowerQuery = query.toLowerCase();

  // Pattern matching for common queries
  if (lowerQuery.includes('closing') && lowerQuery.includes('quarter')) {
    return {
      answer: `**Deals Closing This Quarter**\n\nI found 3 deals scheduled to close in Q4 2024:\n\n1. **Acme Corp Acquisition** - Expected close: Dec 15, 2024\n   - Deal value: $45.2M\n   - Status: Definitive Agreement signed\n\n2. **TechStart Merger** - Expected close: Nov 30, 2024\n   - Deal value: $12.8M\n   - Status: Due Diligence complete\n\n3. **Global Services Divestiture** - Expected close: Dec 28, 2024\n   - Deal value: $78.5M\n   - Status: Regulatory approval pending`,
      sources: [
        { objectType: 'Deal', primaryKey: 'deal-001', displayName: 'Acme Corp Acquisition' },
        { objectType: 'Deal', primaryKey: 'deal-002', displayName: 'TechStart Merger' },
        { objectType: 'Deal', primaryKey: 'deal-003', displayName: 'Global Services Divestiture' }
      ],
      suggestedActions: [
        'Show compliance status for these deals',
        'What are the escrow conditions?',
        'List pending KYC verifications'
      ]
    };
  }

  if (lowerQuery.includes('escrow') && lowerQuery.includes('exposure')) {
    return {
      answer: `**Total Escrow Exposure Summary**\n\nCurrent escrow exposure across all active deals:\n\n| Category | Amount |\n|----------|--------|\n| Indemnification | $8.2M |\n| Working Capital Adj. | $3.1M |\n| Tax Holdback | $2.4M |\n| Earnout Reserve | $5.8M |\n| **Total** | **$19.5M** |\n\n⚠️ 2 escrow conditions are approaching expiration within 30 days.`,
      sources: [
        { objectType: 'EscrowCondition', primaryKey: 'esc-001' },
        { objectType: 'EscrowCondition', primaryKey: 'esc-002' },
        { objectType: 'EscrowCondition', primaryKey: 'esc-003' }
      ],
      suggestedActions: [
        'Show expiring escrow conditions',
        'Which deals have the highest exposure?',
        'Review release conditions'
      ]
    };
  }

  if (lowerQuery.includes('kyc') || lowerQuery.includes('verification')) {
    return {
      answer: `**Parties Pending KYC Verification**\n\nFound 5 parties requiring attention:\n\n🔴 **Critical (Blocking Close)**\n- Horizon Capital Partners - Missing beneficial ownership docs\n- Summit Investments LLC - ID verification expired\n\n🟡 **In Progress**\n- Pacific Holdings Inc - Under review (est. 2 days)\n- Eastern Ventures - Documents submitted, pending approval\n\n🟢 **Nearly Complete**\n- Atlas Financial Group - Final review stage`,
      sources: [
        { objectType: 'Party', primaryKey: 'party-001', displayName: 'Horizon Capital Partners' },
        { objectType: 'Party', primaryKey: 'party-002', displayName: 'Summit Investments LLC' },
        { objectType: 'Party', primaryKey: 'party-003', displayName: 'Pacific Holdings Inc' }
      ],
      suggestedActions: [
        'Send reminder to pending parties',
        'Show KYC requirements by deal',
        'Export verification status report'
      ]
    };
  }

  if (lowerQuery.includes('earnout') && lowerQuery.includes('risk')) {
    return {
      answer: `**Earnouts at Risk**\n\nAnalyzed 8 active earnouts. 2 require attention:\n\n🔴 **High Risk**\n- **Acme Corp Revenue Target**\n  - Target: $25M | Current: $18.2M (72.8%)\n  - Days remaining: 45\n  - Shortfall risk: $1.8M payout\n\n🟡 **Moderate Risk**\n- **TechStart Customer Milestone**\n  - Target: 500 customers | Current: 412 (82.4%)\n  - Days remaining: 60\n  - On-track probability: 65%`,
      sources: [
        { objectType: 'Earnout', primaryKey: 'earn-001', displayName: 'Acme Revenue Target' },
        { objectType: 'Earnout', primaryKey: 'earn-002', displayName: 'TechStart Customer Milestone' }
      ],
      suggestedActions: [
        'View earnout calculation details',
        'Show historical performance trends',
        'Notify stakeholders of risk status'
      ]
    };
  }

  if (lowerQuery.includes('compliance') || lowerQuery.includes('regulatory')) {
    return {
      answer: `**Compliance Status Overview**\n\n**Regulatory Filings**\n- HSR Filing: ✅ Approved (Oct 15)\n- CFIUS Review: 🔄 Under review (45 days remaining)\n- State Approvals: ✅ 3/3 Complete\n\n**Screening Status**\n- Sanctions Screening: ✅ All parties clear\n- AML Review: ✅ No flags\n- PEP Screening: ⚠️ 1 party requires enhanced due diligence\n\n**Documents**\n- All required disclosures filed\n- 2 amendments pending submission`,
      sources: [
        { objectType: 'ComplianceCheck', primaryKey: 'comp-001' },
        { objectType: 'ComplianceCheck', primaryKey: 'comp-002' }
      ],
      suggestedActions: [
        'View CFIUS timeline',
        'Show PEP party details',
        'Generate compliance report'
      ]
    };
  }

  // Default response
  return {
    answer: `I understand you're asking about: "${query}"\n\nI can help you with:\n- **Deal Status** - Closing timelines, valuations, and milestones\n- **Party Information** - KYC status, beneficial owners, contacts\n- **Escrow Conditions** - Amounts, triggers, and release schedules\n- **Earnouts** - Progress tracking and risk assessment\n- **Compliance** - Regulatory filings and screening status\n\nCould you please provide more specific details about what you'd like to know?`,
    sources: [],
    suggestedActions: [
      'Show me all deals closing this quarter',
      'What is the total escrow exposure?',
      'List parties pending KYC verification'
    ]
  };
}
