// Policy Version Control Edge Function
// Git-like operations for financial policies

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Generate SHA-256 hash for commit
async function generateCommitHash(content: unknown): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(JSON.stringify(content) + Date.now());
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Generate diff between two policies
function generateDiff(policyA: any, policyB: any, path = ''): any[] {
  const changes: any[] = [];
  const allKeys = new Set([...Object.keys(policyA || {}), ...Object.keys(policyB || {})]);

  for (const key of allKeys) {
    const newPath = path ? `${path}.${key}` : key;
    const valueA = policyA?.[key];
    const valueB = policyB?.[key];

    if (valueA === undefined) {
      changes.push({ path: newPath, type: 'added', newValue: valueB });
    } else if (valueB === undefined) {
      changes.push({ path: newPath, type: 'removed', oldValue: valueA });
    } else if (typeof valueA === 'object' && typeof valueB === 'object' && !Array.isArray(valueA)) {
      changes.push(...generateDiff(valueA, valueB, newPath));
    } else if (JSON.stringify(valueA) !== JSON.stringify(valueB)) {
      changes.push({ path: newPath, type: 'modified', oldValue: valueA, newValue: valueB });
    }
  }

  return changes;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, ...params } = await req.json();

    switch (action) {
      // ============ Repository Operations ============
      case 'create_repository': {
        const { name, type, facilityId, dealId, description, userId } = params;

        // Create repository
        const { data: repo, error: repoError } = await supabase
          .from('policy_repositories')
          .insert({
            name,
            type,
            facility_id: facilityId,
            deal_id: dealId,
            description,
            created_by: userId,
          })
          .select()
          .single();

        if (repoError) throw repoError;

        // Create default 'main' branch
        const { error: branchError } = await supabase
          .from('policy_branches')
          .insert({
            repository_id: repo.id,
            name: 'main',
            is_protected: true,
          });

        if (branchError) throw branchError;

        return new Response(JSON.stringify({ success: true, repository: repo }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'list_repositories': {
        const { facilityId, dealId, type } = params;

        let query = supabase.from('policy_repositories').select('*');
        
        if (facilityId) query = query.eq('facility_id', facilityId);
        if (dealId) query = query.eq('deal_id', dealId);
        if (type) query = query.eq('type', type);

        const { data, error } = await query.order('created_at', { ascending: false });
        if (error) throw error;

        return new Response(JSON.stringify({ success: true, repositories: data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // ============ Commit Operations ============
      case 'commit': {
        const { repositoryId, policyContent, message, authorId, branch = 'main' } = params;

        // Get current branch head
        const { data: branchData, error: branchError } = await supabase
          .from('policy_branches')
          .select('head_commit_id')
          .eq('repository_id', repositoryId)
          .eq('name', branch)
          .single();

        if (branchError && branchError.code !== 'PGRST116') throw branchError;

        const parentHash = branchData?.head_commit_id 
          ? (await supabase.from('policy_commits').select('commit_hash').eq('id', branchData.head_commit_id).single()).data?.commit_hash
          : null;

        // Generate commit hash
        const commitHash = await generateCommitHash(policyContent);

        // Create commit
        const { data: commit, error: commitError } = await supabase
          .from('policy_commits')
          .insert({
            repository_id: repositoryId,
            commit_hash: commitHash,
            parent_hash: parentHash,
            author_id: authorId,
            message,
            policy_content: policyContent,
            policy_schema_version: '1.0',
          })
          .select()
          .single();

        if (commitError) throw commitError;

        // Update branch head
        const { error: updateError } = await supabase
          .from('policy_branches')
          .upsert({
            repository_id: repositoryId,
            name: branch,
            head_commit_id: commit.id,
          }, {
            onConflict: 'repository_id,name',
          });

        if (updateError) throw updateError;

        return new Response(JSON.stringify({ 
          success: true, 
          commit: {
            ...commit,
            shortHash: commitHash.slice(0, 8),
          }
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'get_history': {
        const { repositoryId, branch = 'main', limit = 50 } = params;

        // Get branch head
        const { data: branchData } = await supabase
          .from('policy_branches')
          .select('head_commit_id')
          .eq('repository_id', repositoryId)
          .eq('name', branch)
          .single();

        // Get commits
        const { data: commits, error } = await supabase
          .from('policy_commits')
          .select(`
            *,
            author:profiles(id, full_name, email)
          `)
          .eq('repository_id', repositoryId)
          .order('created_at', { ascending: false })
          .limit(limit);

        if (error) throw error;

        // Mark current head
        const enrichedCommits = commits.map(c => ({
          ...c,
          shortHash: c.commit_hash.slice(0, 8),
          isHead: c.id === branchData?.head_commit_id,
        }));

        return new Response(JSON.stringify({ success: true, commits: enrichedCommits }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // ============ Diff Operations ============
      case 'diff': {
        const { commitHashA, commitHashB, repositoryId } = params;

        // Get both commits
        const { data: commits, error } = await supabase
          .from('policy_commits')
          .select('*')
          .eq('repository_id', repositoryId)
          .in('commit_hash', [commitHashA, commitHashB]);

        if (error) throw error;
        if (commits.length !== 2) {
          throw new Error('One or both commits not found');
        }

        const commitA = commits.find(c => c.commit_hash === commitHashA);
        const commitB = commits.find(c => c.commit_hash === commitHashB);

        const changes = generateDiff(commitA.policy_content, commitB.policy_content);

        const summary = {
          totalChanges: changes.length,
          added: changes.filter(c => c.type === 'added').length,
          removed: changes.filter(c => c.type === 'removed').length,
          modified: changes.filter(c => c.type === 'modified').length,
        };

        return new Response(JSON.stringify({ 
          success: true, 
          diff: { commitA: commitHashA, commitB: commitHashB, changes, summary }
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // ============ Branch Operations ============
      case 'create_branch': {
        const { repositoryId, name, fromBranch = 'main' } = params;

        // Get source branch head
        const { data: sourceBranch, error: sourceError } = await supabase
          .from('policy_branches')
          .select('head_commit_id')
          .eq('repository_id', repositoryId)
          .eq('name', fromBranch)
          .single();

        if (sourceError) throw sourceError;

        // Create new branch
        const { data: newBranch, error } = await supabase
          .from('policy_branches')
          .insert({
            repository_id: repositoryId,
            name,
            head_commit_id: sourceBranch.head_commit_id,
            is_protected: false,
          })
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ success: true, branch: newBranch }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'list_branches': {
        const { repositoryId } = params;

        const { data, error } = await supabase
          .from('policy_branches')
          .select(`
            *,
            head_commit:policy_commits(id, commit_hash, message, created_at)
          `)
          .eq('repository_id', repositoryId);

        if (error) throw error;

        return new Response(JSON.stringify({ success: true, branches: data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // ============ Deployment Operations ============
      case 'deploy': {
        const { repositoryId, commitId, environment, userId } = params;

        // Mark previous deployments as superseded
        await supabase
          .from('policy_deployments')
          .update({ status: 'superseded' })
          .eq('repository_id', repositoryId)
          .eq('environment', environment)
          .eq('status', 'active');

        // Create new deployment
        const { data: deployment, error } = await supabase
          .from('policy_deployments')
          .insert({
            repository_id: repositoryId,
            commit_id: commitId,
            environment,
            deployed_by: userId,
            status: 'active',
          })
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ success: true, deployment }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'rollback': {
        const { deploymentId, targetCommitId, userId, reason } = params;

        // Get current deployment
        const { data: currentDeployment, error: fetchError } = await supabase
          .from('policy_deployments')
          .select('*')
          .eq('id', deploymentId)
          .single();

        if (fetchError) throw fetchError;

        // Mark current as rolled back
        await supabase
          .from('policy_deployments')
          .update({ status: 'rolled_back' })
          .eq('id', deploymentId);

        // Create new deployment pointing to target commit
        const { data: newDeployment, error } = await supabase
          .from('policy_deployments')
          .insert({
            repository_id: currentDeployment.repository_id,
            commit_id: targetCommitId,
            environment: currentDeployment.environment,
            deployed_by: userId,
            rollback_from_id: deploymentId,
            status: 'active',
          })
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ 
          success: true, 
          deployment: newDeployment,
          message: `Rolled back from ${deploymentId} to commit ${targetCommitId}` 
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'get_active_deployment': {
        const { repositoryId, environment = 'production' } = params;

        const { data, error } = await supabase
          .from('policy_deployments')
          .select(`
            *,
            commit:policy_commits(*)
          `)
          .eq('repository_id', repositoryId)
          .eq('environment', environment)
          .eq('status', 'active')
          .single();

        if (error && error.code !== 'PGRST116') throw error;

        return new Response(JSON.stringify({ success: true, deployment: data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // ============ Change Request Operations ============
      case 'create_change_request': {
        const { repositoryId, sourceBranch, targetBranch, title, description, userId } = params;

        const { data, error } = await supabase
          .from('policy_change_requests')
          .insert({
            repository_id: repositoryId,
            source_branch: sourceBranch,
            target_branch: targetBranch,
            title,
            description,
            created_by: userId,
            status: 'open',
          })
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ success: true, changeRequest: data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'approve_change_request': {
        const { changeRequestId, approverId, approvalType, comments } = params;

        // Create approval
        const { data: approval, error: approvalError } = await supabase
          .from('policy_approvals')
          .insert({
            change_request_id: changeRequestId,
            approver_id: approverId,
            approval_type: approvalType,
            status: 'approved',
            comments,
          })
          .select()
          .single();

        if (approvalError) throw approvalError;

        // Update change request status
        await supabase
          .from('policy_change_requests')
          .update({ 
            status: 'approved',
            reviewed_by: approverId,
          })
          .eq('id', changeRequestId);

        return new Response(JSON.stringify({ success: true, approval }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'merge_change_request': {
        const { changeRequestId, userId } = params;

        // Get change request
        const { data: cr, error: crError } = await supabase
          .from('policy_change_requests')
          .select('*')
          .eq('id', changeRequestId)
          .single();

        if (crError) throw crError;

        if (cr.status !== 'approved') {
          throw new Error('Change request must be approved before merging');
        }

        // Get source branch head commit
        const { data: sourceBranch } = await supabase
          .from('policy_branches')
          .select('head_commit_id')
          .eq('repository_id', cr.repository_id)
          .eq('name', cr.source_branch)
          .single();

        if (!sourceBranch) throw new Error('Source branch not found');

        // Update target branch to point to source head
        await supabase
          .from('policy_branches')
          .update({ head_commit_id: sourceBranch.head_commit_id })
          .eq('repository_id', cr.repository_id)
          .eq('name', cr.target_branch);

        // Mark as merged
        await supabase
          .from('policy_change_requests')
          .update({ 
            status: 'merged',
            merged_at: new Date().toISOString(),
          })
          .eq('id', changeRequestId);

        return new Response(JSON.stringify({ 
          success: true, 
          message: `Merged ${cr.source_branch} into ${cr.target_branch}` 
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (error) {
    console.error('Policy version control error:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
