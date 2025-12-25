import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { documentId } = await req.json();

    if (!documentId) {
      return new Response(
        JSON.stringify({ error: "Document ID is required" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Re-validating document: ${documentId}`);

    // Simulate validation processing time
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Simulate validation logic (80% success rate for re-validation)
    const validationPassed = Math.random() < 0.8;

    if (validationPassed) {
      console.log(`Document ${documentId} passed re-validation`);
      
      return new Response(
        JSON.stringify({
          success: true,
          message: "Document re-validated successfully",
          documentId: documentId,
          validationScore: 95 + Math.floor(Math.random() * 5),
          timestamp: new Date().toISOString()
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    } else {
      // Document still has issues
      const failureReasons = [
        "Signature still not clearly visible",
        "Date format needs correction",
        "Missing required field information",
        "Account number still unclear",
        "Document quality too low - please re-upload"
      ];
      
      const randomReason = failureReasons[Math.floor(Math.random() * failureReasons.length)];
      
      console.log(`Document ${documentId} failed re-validation: ${randomReason}`);
      
      return new Response(
        JSON.stringify({
          success: false,
          message: "Document still has validation issues",
          documentId: documentId,
          reason: randomReason,
          timestamp: new Date().toISOString()
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }
  } catch (error) {
    console.error("Re-validation error:", error);
    
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Unknown error occurred" 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
