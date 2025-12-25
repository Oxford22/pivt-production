// Policy Version Control Hook
// Git-like operations for financial policies

import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type { 
  PolicyDefinition, 
  PolicyRepository, 
  PolicyCommit, 
  PolicyBranch,
  PolicyDeployment,
  PolicyChangeRequest,
  PolicyDiff,
  PolicyType,
} from '@/lib/policy-dsl/types';

interface UsePolicyVersionControlReturn {
  // State
  isLoading: boolean;
  repositories: PolicyRepository[];
  commits: PolicyCommit[];
  branches: PolicyBranch[];
  activeDeployment: PolicyDeployment | null;
  
  // Repository operations
  createRepository: (name: string, type: PolicyType, options?: { facilityId?: string; dealId?: string; description?: string }) => Promise<PolicyRepository | null>;
  listRepositories: (filters?: { facilityId?: string; dealId?: string; type?: PolicyType }) => Promise<void>;
  
  // Commit operations
  commit: (repositoryId: string, policyContent: PolicyDefinition, message: string, branch?: string) => Promise<PolicyCommit | null>;
  getHistory: (repositoryId: string, branch?: string, limit?: number) => Promise<void>;
  
  // Branch operations
  createBranch: (repositoryId: string, name: string, fromBranch?: string) => Promise<PolicyBranch | null>;
  listBranches: (repositoryId: string) => Promise<void>;
  
  // Diff operations
  diff: (repositoryId: string, commitHashA: string, commitHashB: string) => Promise<PolicyDiff | null>;
  
  // Deployment operations
  deploy: (repositoryId: string, commitId: string, environment: 'staging' | 'production') => Promise<PolicyDeployment | null>;
  rollback: (deploymentId: string, targetCommitId: string, reason?: string) => Promise<PolicyDeployment | null>;
  getActiveDeployment: (repositoryId: string, environment?: 'staging' | 'production') => Promise<void>;
  
  // Change request operations
  createChangeRequest: (repositoryId: string, sourceBranch: string, targetBranch: string, title: string, description?: string) => Promise<PolicyChangeRequest | null>;
  approveChangeRequest: (changeRequestId: string, approvalType: string, comments?: string) => Promise<void>;
  mergeChangeRequest: (changeRequestId: string) => Promise<void>;
}

export function usePolicyVersionControl(): UsePolicyVersionControlReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [repositories, setRepositories] = useState<PolicyRepository[]>([]);
  const [commits, setCommits] = useState<PolicyCommit[]>([]);
  const [branches, setBranches] = useState<PolicyBranch[]>([]);
  const [activeDeployment, setActiveDeployment] = useState<PolicyDeployment | null>(null);

  const getUserId = async (): Promise<string> => {
    const { data: { user } } = await supabase.auth.getUser();
    return user?.id || 'anonymous';
  };

  // ============ Repository Operations ============

  const createRepository = useCallback(async (
    name: string,
    type: PolicyType,
    options?: { facilityId?: string; dealId?: string; description?: string }
  ): Promise<PolicyRepository | null> => {
    setIsLoading(true);
    try {
      const userId = await getUserId();
      
      const { data, error } = await supabase.functions.invoke('policy-version-control', {
        body: {
          action: 'create_repository',
          name,
          type,
          facilityId: options?.facilityId,
          dealId: options?.dealId,
          description: options?.description,
          userId,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      toast({
        title: 'Repository Created',
        description: `Policy repository "${name}" created successfully`,
      });

      return data.repository;
    } catch (error) {
      console.error('Create repository error:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to create repository',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const listRepositories = useCallback(async (
    filters?: { facilityId?: string; dealId?: string; type?: PolicyType }
  ): Promise<void> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('policy-version-control', {
        body: {
          action: 'list_repositories',
          ...filters,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      setRepositories(data.repositories);
    } catch (error) {
      console.error('List repositories error:', error);
      toast({
        title: 'Error',
        description: 'Failed to load repositories',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ============ Commit Operations ============

  const commit = useCallback(async (
    repositoryId: string,
    policyContent: PolicyDefinition,
    message: string,
    branch = 'main'
  ): Promise<PolicyCommit | null> => {
    setIsLoading(true);
    try {
      const userId = await getUserId();

      const { data, error } = await supabase.functions.invoke('policy-version-control', {
        body: {
          action: 'commit',
          repositoryId,
          policyContent,
          message,
          authorId: userId,
          branch,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      toast({
        title: 'Committed',
        description: `[${data.commit.shortHash}] ${message}`,
      });

      return data.commit;
    } catch (error) {
      console.error('Commit error:', error);
      toast({
        title: 'Commit Failed',
        description: error instanceof Error ? error.message : 'Failed to commit changes',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getHistory = useCallback(async (
    repositoryId: string,
    branch = 'main',
    limit = 50
  ): Promise<void> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('policy-version-control', {
        body: {
          action: 'get_history',
          repositoryId,
          branch,
          limit,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      setCommits(data.commits);
    } catch (error) {
      console.error('Get history error:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ============ Branch Operations ============

  const createBranch = useCallback(async (
    repositoryId: string,
    name: string,
    fromBranch = 'main'
  ): Promise<PolicyBranch | null> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('policy-version-control', {
        body: {
          action: 'create_branch',
          repositoryId,
          name,
          fromBranch,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      toast({
        title: 'Branch Created',
        description: `Created branch "${name}" from ${fromBranch}`,
      });

      return data.branch;
    } catch (error) {
      console.error('Create branch error:', error);
      toast({
        title: 'Error',
        description: 'Failed to create branch',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const listBranches = useCallback(async (repositoryId: string): Promise<void> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('policy-version-control', {
        body: {
          action: 'list_branches',
          repositoryId,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      setBranches(data.branches);
    } catch (error) {
      console.error('List branches error:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ============ Diff Operations ============

  const diff = useCallback(async (
    repositoryId: string,
    commitHashA: string,
    commitHashB: string
  ): Promise<PolicyDiff | null> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('policy-version-control', {
        body: {
          action: 'diff',
          repositoryId,
          commitHashA,
          commitHashB,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      return data.diff;
    } catch (error) {
      console.error('Diff error:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate diff',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ============ Deployment Operations ============

  const deploy = useCallback(async (
    repositoryId: string,
    commitId: string,
    environment: 'staging' | 'production'
  ): Promise<PolicyDeployment | null> => {
    setIsLoading(true);
    try {
      const userId = await getUserId();

      const { data, error } = await supabase.functions.invoke('policy-version-control', {
        body: {
          action: 'deploy',
          repositoryId,
          commitId,
          environment,
          userId,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      toast({
        title: 'Deployed',
        description: `Policy deployed to ${environment}`,
      });

      setActiveDeployment(data.deployment);
      return data.deployment;
    } catch (error) {
      console.error('Deploy error:', error);
      toast({
        title: 'Deployment Failed',
        description: error instanceof Error ? error.message : 'Failed to deploy',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const rollback = useCallback(async (
    deploymentId: string,
    targetCommitId: string,
    reason?: string
  ): Promise<PolicyDeployment | null> => {
    setIsLoading(true);
    try {
      const userId = await getUserId();

      const { data, error } = await supabase.functions.invoke('policy-version-control', {
        body: {
          action: 'rollback',
          deploymentId,
          targetCommitId,
          userId,
          reason,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      toast({
        title: 'Rolled Back',
        description: data.message,
      });

      setActiveDeployment(data.deployment);
      return data.deployment;
    } catch (error) {
      console.error('Rollback error:', error);
      toast({
        title: 'Rollback Failed',
        description: error instanceof Error ? error.message : 'Failed to rollback',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getActiveDeployment = useCallback(async (
    repositoryId: string,
    environment: 'staging' | 'production' = 'production'
  ): Promise<void> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('policy-version-control', {
        body: {
          action: 'get_active_deployment',
          repositoryId,
          environment,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      setActiveDeployment(data.deployment);
    } catch (error) {
      console.error('Get deployment error:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ============ Change Request Operations ============

  const createChangeRequest = useCallback(async (
    repositoryId: string,
    sourceBranch: string,
    targetBranch: string,
    title: string,
    description?: string
  ): Promise<PolicyChangeRequest | null> => {
    setIsLoading(true);
    try {
      const userId = await getUserId();

      const { data, error } = await supabase.functions.invoke('policy-version-control', {
        body: {
          action: 'create_change_request',
          repositoryId,
          sourceBranch,
          targetBranch,
          title,
          description,
          userId,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      toast({
        title: 'Change Request Created',
        description: `PR: ${title}`,
      });

      return data.changeRequest;
    } catch (error) {
      console.error('Create CR error:', error);
      toast({
        title: 'Error',
        description: 'Failed to create change request',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const approveChangeRequest = useCallback(async (
    changeRequestId: string,
    approvalType: string,
    comments?: string
  ): Promise<void> => {
    setIsLoading(true);
    try {
      const userId = await getUserId();

      const { data, error } = await supabase.functions.invoke('policy-version-control', {
        body: {
          action: 'approve_change_request',
          changeRequestId,
          approverId: userId,
          approvalType,
          comments,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      toast({
        title: 'Approved',
        description: 'Change request approved',
      });
    } catch (error) {
      console.error('Approve CR error:', error);
      toast({
        title: 'Error',
        description: 'Failed to approve change request',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const mergeChangeRequest = useCallback(async (changeRequestId: string): Promise<void> => {
    setIsLoading(true);
    try {
      const userId = await getUserId();

      const { data, error } = await supabase.functions.invoke('policy-version-control', {
        body: {
          action: 'merge_change_request',
          changeRequestId,
          userId,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      toast({
        title: 'Merged',
        description: data.message,
      });
    } catch (error) {
      console.error('Merge CR error:', error);
      toast({
        title: 'Merge Failed',
        description: error instanceof Error ? error.message : 'Failed to merge',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    repositories,
    commits,
    branches,
    activeDeployment,
    createRepository,
    listRepositories,
    commit,
    getHistory,
    createBranch,
    listBranches,
    diff,
    deploy,
    rollback,
    getActiveDeployment,
    createChangeRequest,
    approveChangeRequest,
    mergeChangeRequest,
  };
}
