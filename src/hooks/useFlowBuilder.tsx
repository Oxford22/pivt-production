import { useState, useCallback } from "react";
import { FlowStep } from "@/data/agentTemplates";

export function useFlowBuilder(initialFlow: FlowStep[] = []) {
  const [flowSteps, setFlowSteps] = useState<FlowStep[]>(initialFlow);
  const [selectedStep, setSelectedStep] = useState<string | null>(null);

  const addStep = useCallback((step: FlowStep, index?: number) => {
    setFlowSteps((prev) => {
      if (index !== undefined) {
        const newSteps = [...prev];
        newSteps.splice(index + 1, 0, step);
        return newSteps;
      }
      return [...prev, step];
    });
    setSelectedStep(step.id);
  }, []);

  const updateStep = useCallback((stepId: string, updates: Partial<FlowStep>) => {
    setFlowSteps((prev) =>
      prev.map((step) =>
        step.id === stepId ? { ...step, ...updates } : step
      )
    );
  }, []);

  const removeStep = useCallback((stepId: string) => {
    setFlowSteps((prev) => prev.filter((step) => step.id !== stepId));
    if (selectedStep === stepId) {
      setSelectedStep(null);
    }
  }, [selectedStep]);

  const moveStep = useCallback((stepId: string, direction: "up" | "down") => {
    setFlowSteps((prev) => {
      const index = prev.findIndex((s) => s.id === stepId);
      if (index === -1) return prev;

      const newIndex = direction === "up" ? index - 1 : index + 1;
      if (newIndex < 0 || newIndex >= prev.length) return prev;

      const newSteps = [...prev];
      [newSteps[index], newSteps[newIndex]] = [newSteps[newIndex], newSteps[index]];
      return newSteps;
    });
  }, []);

  const clearFlow = useCallback(() => {
    setFlowSteps([]);
    setSelectedStep(null);
  }, []);

  return {
    flowSteps,
    selectedStep,
    setSelectedStep,
    addStep,
    updateStep,
    removeStep,
    moveStep,
    clearFlow,
    setFlowSteps,
  };
}
