// Policy Testing Hook
// Automated testing for policy definitions

import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { 
  policyTestRunner, 
  createTestSuite, 
  createTestCase 
} from '@/lib/policy-dsl/testing';
import type {
  PolicyDefinition,
  PolicyTestSuite,
  PolicyTestCase,
  PolicyTestRun,
} from '@/lib/policy-dsl/types';
import type { RegressionResult } from '@/lib/policy-dsl/testing';

interface UsePolicyTestingReturn {
  isRunning: boolean;
  lastRun: PolicyTestRun | null;
  testSuites: PolicyTestSuite[];
  
  // Test execution
  runTests: (policy: PolicyDefinition, suite: PolicyTestSuite) => Promise<PolicyTestRun | null>;
  runRegressionTests: (oldPolicy: PolicyDefinition, newPolicy: PolicyDefinition, suite: PolicyTestSuite) => Promise<RegressionResult | null>;
  runEdgeCaseTests: (policy: PolicyDefinition) => Promise<PolicyTestRun | null>;
  
  // Suite management
  createSuite: (name: string, repositoryId: string, testCases: PolicyTestCase[]) => Promise<PolicyTestSuite | null>;
  loadSuites: (repositoryId: string) => Promise<void>;
  saveSuite: (suite: PolicyTestSuite) => Promise<void>;
  
  // Test case helpers
  generateTestCase: (name: string, inputs: Record<string, unknown>, assertions: Array<{ field: string; operator: string; value: unknown }>) => PolicyTestCase;
}

export function usePolicyTesting(): UsePolicyTestingReturn {
  const [isRunning, setIsRunning] = useState(false);
  const [lastRun, setLastRun] = useState<PolicyTestRun | null>(null);
  const [testSuites, setTestSuites] = useState<PolicyTestSuite[]>([]);

  const runTests = useCallback(async (
    policy: PolicyDefinition,
    suite: PolicyTestSuite
  ): Promise<PolicyTestRun | null> => {
    setIsRunning(true);
    try {
      const result = await policyTestRunner.runTests(policy, suite);
      setLastRun(result);

      // Save run to database
      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from('policy_test_runs').insert({
        suite_id: suite.id,
        commit_id: policy.id,
        status: result.status,
        passed_count: result.passedCount,
        failed_count: result.failedCount,
        results: result.results as any,
        run_by: user?.id,
        duration_ms: result.durationMs,
      });

      if (result.status === 'passed') {
        toast({
          title: 'All Tests Passed',
          description: `${result.passedCount}/${result.passedCount + result.failedCount} tests passed`,
        });
      } else {
        toast({
          title: 'Tests Failed',
          description: `${result.failedCount} test(s) failed`,
          variant: 'destructive',
        });
      }

      return result;
    } catch (error) {
      console.error('Run tests error:', error);
      toast({
        title: 'Test Error',
        description: error instanceof Error ? error.message : 'Failed to run tests',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsRunning(false);
    }
  }, []);

  const runRegressionTests = useCallback(async (
    oldPolicy: PolicyDefinition,
    newPolicy: PolicyDefinition,
    suite: PolicyTestSuite
  ): Promise<RegressionResult | null> => {
    setIsRunning(true);
    try {
      const result = await policyTestRunner.runRegressionTests(oldPolicy, newPolicy, suite);

      if (result.hasRegressions) {
        toast({
          title: 'Regressions Detected',
          description: `${result.regressions.length} regression(s) found`,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'No Regressions',
          description: `${result.improvements.length} improvement(s), ${result.unchanged} unchanged`,
        });
      }

      return result;
    } catch (error) {
      console.error('Regression tests error:', error);
      toast({
        title: 'Test Error',
        description: 'Failed to run regression tests',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsRunning(false);
    }
  }, []);

  const runEdgeCaseTests = useCallback(async (
    policy: PolicyDefinition
  ): Promise<PolicyTestRun | null> => {
    setIsRunning(true);
    try {
      // Generate edge cases
      const edgeCases = policyTestRunner.generateEdgeCases(policy);
      
      // Create temporary suite
      const tempSuite: PolicyTestSuite = {
        id: `edge_${Date.now()}`,
        repositoryId: policy.id,
        name: 'Edge Case Tests',
        testCases: edgeCases,
        createdBy: 'system',
        createdAt: new Date().toISOString(),
      };

      const result = await policyTestRunner.runTests(policy, tempSuite);
      setLastRun(result);

      toast({
        title: 'Edge Cases Complete',
        description: `${result.passedCount} passed, ${result.failedCount} failed`,
        variant: result.status === 'passed' ? 'default' : 'destructive',
      });

      return result;
    } catch (error) {
      console.error('Edge case tests error:', error);
      toast({
        title: 'Test Error',
        description: 'Failed to run edge case tests',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsRunning(false);
    }
  }, []);

  const createSuite = useCallback(async (
    name: string,
    repositoryId: string,
    testCases: PolicyTestCase[]
  ): Promise<PolicyTestSuite | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data, error } = await supabase
        .from('policy_test_suites')
        .insert({
          repository_id: repositoryId,
          name,
          test_cases: testCases as any,
          created_by: user?.id,
        })
        .select()
        .single();

      if (error) throw error;

      const suite: PolicyTestSuite = {
        id: data.id,
        repositoryId: data.repository_id,
        name: data.name,
        testCases: data.test_cases as unknown as PolicyTestCase[],
        createdBy: data.created_by,
        createdAt: data.created_at,
      };

      setTestSuites(prev => [...prev, suite]);
      
      toast({
        title: 'Test Suite Created',
        description: `Created "${name}" with ${testCases.length} test cases`,
      });

      return suite;
    } catch (error) {
      console.error('Create suite error:', error);
      toast({
        title: 'Error',
        description: 'Failed to create test suite',
        variant: 'destructive',
      });
      return null;
    }
  }, []);

  const loadSuites = useCallback(async (repositoryId: string): Promise<void> => {
    try {
      const { data, error } = await supabase
        .from('policy_test_suites')
        .select('*')
        .eq('repository_id', repositoryId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const suites: PolicyTestSuite[] = data.map(d => ({
        id: d.id,
        repositoryId: d.repository_id,
        name: d.name,
        description: d.description || undefined,
        testCases: d.test_cases as unknown as PolicyTestCase[],
        createdBy: d.created_by,
        createdAt: d.created_at,
      }));

      setTestSuites(suites);
    } catch (error) {
      console.error('Load suites error:', error);
    }
  }, []);

  const saveSuite = useCallback(async (suite: PolicyTestSuite): Promise<void> => {
    try {
      const { error } = await supabase
        .from('policy_test_suites')
        .update({
          name: suite.name,
          description: suite.description,
          test_cases: suite.testCases as any,
          updated_at: new Date().toISOString(),
        })
        .eq('id', suite.id);

      if (error) throw error;

      toast({
        title: 'Suite Saved',
        description: `Updated "${suite.name}"`,
      });
    } catch (error) {
      console.error('Save suite error:', error);
      toast({
        title: 'Error',
        description: 'Failed to save test suite',
        variant: 'destructive',
      });
    }
  }, []);

  const generateTestCase = useCallback((
    name: string,
    inputs: Record<string, unknown>,
    assertions: Array<{ field: string; operator: string; value: unknown }>
  ): PolicyTestCase => {
    return createTestCase(
      name,
      inputs,
      assertions.map(a => ({
        field: a.field,
        operator: a.operator as any,
        value: a.value,
      }))
    );
  }, []);

  return {
    isRunning,
    lastRun,
    testSuites,
    runTests,
    runRegressionTests,
    runEdgeCaseTests,
    createSuite,
    loadSuites,
    saveSuite,
    generateTestCase,
  };
}
