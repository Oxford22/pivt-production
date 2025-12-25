import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Encryption key derived from Supabase service role key (in production, use a dedicated key)
const ENCRYPTION_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.slice(0, 32) || "";

async function deriveKey(password: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: encoder.encode("pivt-credential-vault-salt"),
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encrypt(plaintext: string): Promise<string> {
  const key = await deriveKey(ENCRYPTION_KEY);
  const encoder = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(plaintext)
  );
  
  // Combine IV and ciphertext
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(encrypted), iv.length);
  
  // Base64 encode
  return btoa(String.fromCharCode(...combined));
}

async function decrypt(ciphertext: string): Promise<string> {
  const key = await deriveKey(ENCRYPTION_KEY);
  
  // Base64 decode
  const combined = Uint8Array.from(atob(ciphertext), c => c.charCodeAt(0));
  
  // Extract IV and ciphertext
  const iv = combined.slice(0, 12);
  const encrypted = combined.slice(12);
  
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    encrypted
  );
  
  return new TextDecoder().decode(decrypted);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Missing authorization header");
    }

    // Verify user
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", "")
    );
    if (authError || !user) {
      throw new Error("Unauthorized");
    }

    const { action, ...params } = await req.json();

    switch (action) {
      case "store": {
        const { integrationId, provider, credentialType, credentials, environment, scopes, webhookUrl } = params;
        
        // Encrypt sensitive fields
        const encryptedData: Record<string, string | null> = {
          access_token: null,
          refresh_token: null,
          api_key_encrypted: null,
          secret_key_encrypted: null,
        };
        
        if (credentials.accessToken) {
          encryptedData.access_token = await encrypt(credentials.accessToken);
        }
        if (credentials.refreshToken) {
          encryptedData.refresh_token = await encrypt(credentials.refreshToken);
        }
        if (credentials.apiKey) {
          encryptedData.api_key_encrypted = await encrypt(credentials.apiKey);
        }
        if (credentials.secretKey) {
          encryptedData.secret_key_encrypted = await encrypt(credentials.secretKey);
        }

        const { data, error } = await supabase
          .from("integration_credentials")
          .upsert({
            user_id: user.id,
            integration_id: integrationId,
            provider,
            credential_type: credentialType,
            ...encryptedData,
            environment: environment || "sandbox",
            scopes: scopes || [],
            webhook_url: webhookUrl,
            status: "connected",
            updated_at: new Date().toISOString(),
          }, {
            onConflict: "user_id,integration_id",
          })
          .select()
          .single();

        if (error) throw error;

        // Log audit event
        await supabase.from("audit_log").insert({
          user_id: user.id,
          action_type: "credential_stored",
          action_description: `Stored ${credentialType} credentials for ${provider}`,
          entity_type: "integration_credentials",
          entity_id: data.id,
          metadata: { provider, credentialType, environment },
        });

        return new Response(
          JSON.stringify({ success: true, id: data.id }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "retrieve": {
        const { integrationId } = params;

        const { data, error } = await supabase
          .from("integration_credentials")
          .select("*")
          .eq("user_id", user.id)
          .eq("integration_id", integrationId)
          .single();

        if (error) throw error;
        if (!data) {
          return new Response(
            JSON.stringify({ success: false, error: "Credentials not found" }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 404 }
          );
        }

        // Decrypt sensitive fields
        const decryptedCredentials: Record<string, string | null> = {};
        
        if (data.access_token) {
          decryptedCredentials.accessToken = await decrypt(data.access_token);
        }
        if (data.refresh_token) {
          decryptedCredentials.refreshToken = await decrypt(data.refresh_token);
        }
        if (data.api_key_encrypted) {
          decryptedCredentials.apiKey = await decrypt(data.api_key_encrypted);
        }
        if (data.secret_key_encrypted) {
          decryptedCredentials.secretKey = await decrypt(data.secret_key_encrypted);
        }

        // Log audit event
        await supabase.from("audit_log").insert({
          user_id: user.id,
          action_type: "credential_retrieved",
          action_description: `Retrieved credentials for ${data.provider}`,
          entity_type: "integration_credentials",
          entity_id: data.id,
          metadata: { provider: data.provider, credentialType: data.credential_type },
        });

        return new Response(
          JSON.stringify({
            success: true,
            credentials: decryptedCredentials,
            metadata: {
              provider: data.provider,
              credentialType: data.credential_type,
              environment: data.environment,
              status: data.status,
              lastSync: data.last_sync_at,
              expiresAt: data.expires_at,
            },
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "refresh": {
        const { integrationId, newAccessToken, newRefreshToken, expiresAt } = params;

        const encryptedTokens: Record<string, string> = {};
        if (newAccessToken) {
          encryptedTokens.access_token = await encrypt(newAccessToken);
        }
        if (newRefreshToken) {
          encryptedTokens.refresh_token = await encrypt(newRefreshToken);
        }

        const { data, error } = await supabase
          .from("integration_credentials")
          .update({
            ...encryptedTokens,
            expires_at: expiresAt,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", user.id)
          .eq("integration_id", integrationId)
          .select()
          .single();

        if (error) throw error;

        return new Response(
          JSON.stringify({ success: true, id: data.id }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "revoke": {
        const { integrationId } = params;

        const { data: existing } = await supabase
          .from("integration_credentials")
          .select("id, provider")
          .eq("user_id", user.id)
          .eq("integration_id", integrationId)
          .single();

        const { error } = await supabase
          .from("integration_credentials")
          .delete()
          .eq("user_id", user.id)
          .eq("integration_id", integrationId);

        if (error) throw error;

        // Log audit event
        if (existing) {
          await supabase.from("audit_log").insert({
            user_id: user.id,
            action_type: "credential_revoked",
            action_description: `Revoked credentials for ${existing.provider}`,
            entity_type: "integration_credentials",
            entity_id: existing.id,
            metadata: { provider: existing.provider },
          });
        }

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "list": {
        const { data, error } = await supabase
          .from("integration_credentials")
          .select("id, integration_id, provider, credential_type, environment, status, last_sync_at, expires_at, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;

        return new Response(
          JSON.stringify({ success: true, credentials: data }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "rotate": {
        const { integrationId, newApiKey, newSecretKey } = params;

        const encryptedKeys: Record<string, string> = {};
        if (newApiKey) {
          encryptedKeys.api_key_encrypted = await encrypt(newApiKey);
        }
        if (newSecretKey) {
          encryptedKeys.secret_key_encrypted = await encrypt(newSecretKey);
        }

        const { data, error } = await supabase
          .from("integration_credentials")
          .update({
            ...encryptedKeys,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", user.id)
          .eq("integration_id", integrationId)
          .select()
          .single();

        if (error) throw error;

        // Log audit event
        await supabase.from("audit_log").insert({
          user_id: user.id,
          action_type: "credential_rotated",
          action_description: `Rotated credentials for ${data.provider}`,
          entity_type: "integration_credentials",
          entity_id: data.id,
          metadata: { provider: data.provider },
        });

        return new Response(
          JSON.stringify({ success: true, id: data.id }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: "Unknown action" }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
        );
    }
  } catch (error) {
    console.error("Credential vault error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
