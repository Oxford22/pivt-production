import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Credentials {
  accessToken?: string;
  refreshToken?: string;
  apiKey?: string;
  secretKey?: string;
}

interface CredentialMetadata {
  provider: string;
  credentialType: string;
  environment: string;
  status: string;
  lastSync: string | null;
  expiresAt: string | null;
}

interface StoredCredential {
  id: string;
  integration_id: string;
  provider: string;
  credential_type: string;
  environment: string;
  status: string;
  last_sync_at: string | null;
  expires_at: string | null;
  created_at: string;
}

export function useCredentialVault() {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const callVault = useCallback(async (action: string, params: Record<string, unknown>) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      throw new Error("Not authenticated");
    }

    const response = await supabase.functions.invoke("credential-vault", {
      body: { action, ...params },
    });

    if (response.error) {
      throw new Error(response.error.message);
    }

    return response.data;
  }, []);

  const storeCredentials = useCallback(async (
    integrationId: string,
    provider: string,
    credentialType: "oauth" | "api_key",
    credentials: Credentials,
    options?: {
      environment?: "sandbox" | "production";
      scopes?: string[];
      webhookUrl?: string;
    }
  ) => {
    setIsLoading(true);
    try {
      const result = await callVault("store", {
        integrationId,
        provider,
        credentialType,
        credentials,
        ...options,
      });

      toast({
        title: "Credentials stored",
        description: `${provider} credentials have been securely encrypted and stored.`,
      });

      return result;
    } catch (error) {
      toast({
        title: "Failed to store credentials",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [callVault, toast]);

  const retrieveCredentials = useCallback(async (
    integrationId: string
  ): Promise<{ credentials: Credentials; metadata: CredentialMetadata }> => {
    setIsLoading(true);
    try {
      const result = await callVault("retrieve", { integrationId });
      return result;
    } catch (error) {
      toast({
        title: "Failed to retrieve credentials",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [callVault, toast]);

  const refreshTokens = useCallback(async (
    integrationId: string,
    newAccessToken: string,
    newRefreshToken?: string,
    expiresAt?: string
  ) => {
    setIsLoading(true);
    try {
      const result = await callVault("refresh", {
        integrationId,
        newAccessToken,
        newRefreshToken,
        expiresAt,
      });
      return result;
    } catch (error) {
      toast({
        title: "Failed to refresh tokens",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [callVault, toast]);

  const revokeCredentials = useCallback(async (integrationId: string) => {
    setIsLoading(true);
    try {
      const result = await callVault("revoke", { integrationId });

      toast({
        title: "Credentials revoked",
        description: "Credentials have been securely deleted.",
      });

      return result;
    } catch (error) {
      toast({
        title: "Failed to revoke credentials",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [callVault, toast]);

  const listCredentials = useCallback(async (): Promise<StoredCredential[]> => {
    setIsLoading(true);
    try {
      const result = await callVault("list", {});
      return result.credentials;
    } catch (error) {
      toast({
        title: "Failed to list credentials",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [callVault, toast]);

  const rotateCredentials = useCallback(async (
    integrationId: string,
    newApiKey?: string,
    newSecretKey?: string
  ) => {
    setIsLoading(true);
    try {
      const result = await callVault("rotate", {
        integrationId,
        newApiKey,
        newSecretKey,
      });

      toast({
        title: "Credentials rotated",
        description: "New credentials have been securely stored.",
      });

      return result;
    } catch (error) {
      toast({
        title: "Failed to rotate credentials",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [callVault, toast]);

  return {
    isLoading,
    storeCredentials,
    retrieveCredentials,
    refreshTokens,
    revokeCredentials,
    listCredentials,
    rotateCredentials,
  };
}
