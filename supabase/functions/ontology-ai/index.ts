import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface OntologyRequest {
  action: 'classify' | 'resolve' | 'discover' | 'query' | 'impact';
  dealId: string;
  data: any;
  context?: any;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, dealId, data, context } = await req.json() as OntologyRequest;
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');

    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    let systemPrompt = '';
    let userPrompt = '';

    switch (action) {
      case 'classify':
        systemPrompt = `You are an ontology engine for M&A transactions. Your role is to classify extracted data into object types and identify relationships.

Object Types:
- DEAL: Root transaction object
- PARTY: Buyer, Seller, Target, Advisor, Counsel
- RECIPIENT: Anyone receiving money (shareholder, optionholder, creditor)
- BANK_ACCOUNT: Wire destination with routing/account numbers
- DOCUMENT: Source documents (SPA, Payout Schedule, Wire Instructions)
- DATA_POINT: Atomic extracted field with page location
- WATERFALL_TIER: Distribution priority level
- DISCREPANCY: Conflicts between sources

Relationship Types:
- HAS_PARTY, HAS_RECIPIENT, HAS_DOCUMENT, HAS_DISCREPANCY
- MENTIONED_IN, EXTRACTED_FROM, REFERS_TO
- RECEIVES_VIA, DISTRIBUTES_TO, AFFILIATED_WITH
- CONFLICTS_WITH, SOURCED_FROM`;

        userPrompt = `Classify this extracted data and identify objects and relationships.

Extracted Data:
${JSON.stringify(data.extractedData, null, 2)}

Existing Objects in Deal:
${JSON.stringify(data.existingObjects || [], null, 2)}

Return JSON:
{
  "objects": [
    {
      "action": "create" | "update" | "link",
      "type": "Recipient" | "Party" | "BankAccount" | etc,
      "matchedId": "existing_id or null",
      "properties": { field: value },
      "confidence": 0-100
    }
  ],
  "relationships": [
    {
      "fromType": "object_type",
      "fromId": "id or temp_id",
      "toType": "object_type",
      "toId": "id",
      "relationshipType": "MENTIONED_IN" | etc,
      "evidence": "reason"
    }
  ],
  "potentialMatches": [
    {
      "newData": "extracted value",
      "existingObjectId": "id",
      "existingValue": "current value",
      "matchConfidence": 0-100,
      "reasoning": "why this might be the same"
    }
  ]
}`;
        break;

      case 'resolve':
        systemPrompt = `You are an entity resolution expert for M&A transactions. Your role is to determine if new data refers to an existing entity or is a new entity.

Consider:
- Name variations (middle names, suffixes, typos, abbreviations)
- Address matches
- Email domain patterns
- Context clues (same share count, payment amount)
- Common M&A patterns`;

        userPrompt = `Resolve entity identity.

New Data: "${data.newValue}"
Context: ${JSON.stringify(data.context || {})}

Potential Matches:
${data.potentialMatches?.map((m: any) => `- "${m.name}" (ID: ${m.id}, Sources: ${m.sources?.join(', ') || 'unknown'})`).join('\n')}

Return JSON:
{
  "bestMatch": "object_id or null",
  "confidence": 0-100,
  "reasoning": "explanation",
  "evidenceFor": ["supporting evidence"],
  "evidenceAgainst": ["contradicting evidence"],
  "suggestedVerification": "what to check to confirm"
}`;
        break;

      case 'discover':
        systemPrompt = `You are an M&A relationship analyst. Discover hidden connections between entities that may not be explicitly stated.

Look for:
1. Family relationships (shared last names, addresses)
2. Corporate affiliations (LLC members, trust beneficiaries)
3. Professional relationships (same counsel, same bank)
4. Potential conflicts of interest
5. Unusual patterns (circular ownership, related party transactions)`;

        userPrompt = `Analyze this deal structure and identify non-obvious relationships.

Focus Object: ${JSON.stringify(data.focusObject)}

Deal Context:
${JSON.stringify(data.dealGraph, null, 2)}

Return JSON:
{
  "discoveredRelationships": [
    {
      "fromId": "object_id",
      "toId": "object_id",
      "relationshipType": "AFFILIATED_WITH",
      "subtype": "family_member | corporate | professional",
      "confidence": 0-100,
      "evidence": "explanation"
    }
  ],
  "riskFlags": [
    {
      "type": "related_party_transaction | conflict_of_interest | unusual_pattern",
      "objectsInvolved": ["id1", "id2"],
      "description": "what was found",
      "severity": "critical | warning | info"
    }
  ],
  "suggestedInvestigations": ["what else to look into"]
}`;
        break;

      case 'query':
        systemPrompt = `You are NEWTON, an AI assistant with deep understanding of M&A deal ontology. Answer questions by traversing objects and relationships.

You can answer questions like:
- "Who are the largest shareholders?"
- "Show me everyone connected to [name]"
- "What's the total going to preferred stockholders?"
- "Which recipients are missing wire instructions?"
- "Trace the calculation for [name]'s payment"
- "What would change if we corrected the share count?"

Always cite sources (documents, pages) and show your reasoning.`;

        userPrompt = `User Question: "${data.question}"

Deal Ontology:
${JSON.stringify(data.dealGraph, null, 2)}

Return JSON:
{
  "answer": "Natural language answer with specific numbers and names",
  "supportingData": [{ "objectId": "id", "objectType": "type", "relevantFields": {} }],
  "traversalPath": ["step 1", "step 2"],
  "visualize": {
    "type": "table | graph | waterfall | list | none",
    "data": { "columns": [], "rows": [] } or { "highlightObjects": [] }
  },
  "followUpSuggestions": ["related question 1", "related question 2"]
}`;
        break;

      case 'impact':
        systemPrompt = `You are an M&A impact analyst. Calculate and explain the downstream effects of changing a value in the deal structure.

Consider:
- Direct calculation dependencies
- Pro-rata distributions
- Waterfall tier impacts
- Escrow holdback changes
- Which recipients are affected and by how much`;

        userPrompt = `Analyze the impact of this change.

Object Being Changed: ${JSON.stringify(data.object)}
Proposed Change: ${JSON.stringify(data.proposedChange)}

Deal Structure:
${JSON.stringify(data.dealGraph, null, 2)}

Return JSON:
{
  "summary": "One sentence summary of total impact",
  "impactedObjects": [
    {
      "objectId": "id",
      "objectType": "type",
      "field": "affected_field",
      "currentValue": "before",
      "newValue": "after",
      "changeAmount": 0,
      "changePercent": 0,
      "reason": "why this changed"
    }
  ],
  "totalValueChange": 0,
  "recipientsAffected": 0,
  "riskLevel": "low | medium | high | critical",
  "warnings": ["potential issues"],
  "calculationChain": ["step 1: ...", "step 2: ..."]
}`;
        break;

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    console.log(`Ontology AI: ${action} for deal ${dealId}`);

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: 'AI credits exhausted. Please add funds.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content || '';

    // Parse JSON from response
    let result;
    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, content];
      const jsonStr = jsonMatch[1]?.trim() || content.trim();
      result = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error('Failed to parse AI response:', content);
      result = { error: 'Failed to parse AI response', raw: content };
    }

    return new Response(JSON.stringify({ action, dealId, result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Ontology AI error:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
