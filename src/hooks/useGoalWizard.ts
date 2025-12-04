/**
 * useGoalWizard - State management hook for Goal Creation Wizard
 * 
 * Manages a 3-step wizard for creating financial goals:
 * - Step 1: Goal Amount & Timeline
 * - Step 2: Category & Priority
 * - Step 3: Review & Confirm
 */

import { useState, useCallback } from 'react';

export interface GoalWizardState {
  currentStep: 1 | 2 | 3;
  completedSteps: Set<1 | 2 | 3>;
  
  // Step 1: Amount & Timeline
  title: string;
  targetAmount: string;
  targetMonths: string;
  currency: string;
  
  // Step 2: Category & Priority
  category: string;
  priority: 'low' | 'medium' | 'high';
  description: string;
  
  // Additional
  isHomeCountry: boolean;
  selectedTemplate?: string;
}

export interface GoalWizardActions {
  // Navigation
  goToStep: (step: 1 | 2 | 3) => void;
  nextStep: () => boolean;
  previousStep: () => void;
  
  // Data updates
  updateField: <K extends keyof GoalWizardState>(field: K, value: GoalWizardState[K]) => void;
  updateMultiple: (updates: Partial<GoalWizardState>) => void;
  
  // Validation
  validateStep: (step: 1 | 2 | 3) => { isValid: boolean; errors: string[] };
  
  // Reset
  reset: () => void;
  
  // Template
  loadFromTemplate: (template: {
    title: string;
    targetAmount: number;
    months: number;
    category: string;
    priority: 'low' | 'medium' | 'high';
    description?: string;
  }) => void;
}

const initialState: GoalWizardState = {
  currentStep: 1,
  completedSteps: new Set(),
  title: '',
  targetAmount: '',
  targetMonths: '12',
  currency: 'USD',
  category: 'savings',
  priority: 'medium',
  description: '',
  isHomeCountry: false,
};

export function useGoalWizard(
  initialStep: 1 | 2 | 3 = 1,
  selectedMode: 'local' | 'home' = 'local'
): [GoalWizardState, GoalWizardActions] {
  const [state, setState] = useState<GoalWizardState>({
    ...initialState,
    currentStep: initialStep,
    isHomeCountry: selectedMode === 'home',
    currency: selectedMode === 'home' ? 'INR' : 'USD',
  });

  // Navigation
  const goToStep = useCallback((step: 1 | 2 | 3) => {
    setState(prev => ({ ...prev, currentStep: step }));
  }, []);

  const validateStep = useCallback((step: 1 | 2 | 3): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];

    switch (step) {
      case 1:
        if (!state.title.trim()) {
          errors.push('Please enter a goal title');
        }
        if (!state.targetAmount || parseFloat(state.targetAmount) <= 0) {
          errors.push('Please enter a valid target amount');
        }
        if (!state.targetMonths || parseInt(state.targetMonths) <= 0) {
          errors.push('Please enter a valid number of months');
        }
        break;

      case 2:
        if (!state.category) {
          errors.push('Please select a category');
        }
        if (!state.priority) {
          errors.push('Please select a priority level');
        }
        break;

      case 3:
        // Final validation - ensure all required fields are filled
        if (!state.title.trim()) {
          errors.push('Goal title is required');
        }
        if (!state.targetAmount || parseFloat(state.targetAmount) <= 0) {
          errors.push('Invalid target amount');
        }
        if (!state.category) {
          errors.push('Category is required');
        }
        break;

      default:
        break;
    }

    return { isValid: errors.length === 0, errors };
  }, [state]);

  const nextStep = useCallback((): boolean => {
    const validation = validateStep(state.currentStep);
    
    if (!validation.isValid) {
      return false;
    }

    setState(prev => {
      const newCompletedSteps = new Set(prev.completedSteps);
      newCompletedSteps.add(prev.currentStep);

      const nextStep = Math.min(prev.currentStep + 1, 3) as 1 | 2 | 3;

      return {
        ...prev,
        currentStep: nextStep,
        completedSteps: newCompletedSteps,
      };
    });

    return true;
  }, [state.currentStep, validateStep]);

  const previousStep = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentStep: Math.max(prev.currentStep - 1, 1) as 1 | 2 | 3,
    }));
  }, []);

  // Data updates
  const updateField = useCallback(<K extends keyof GoalWizardState>(
    field: K,
    value: GoalWizardState[K]
  ) => {
    setState(prev => ({ ...prev, [field]: value }));
  }, []);

  const updateMultiple = useCallback((updates: Partial<GoalWizardState>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  // Template loading
  const loadFromTemplate = useCallback((template: {
    title: string;
    targetAmount: number;
    months: number;
    category: string;
    priority: 'low' | 'medium' | 'high';
    description?: string;
  }) => {
    setState(prev => ({
      ...prev,
      title: template.title,
      targetAmount: template.targetAmount.toString(),
      targetMonths: template.months.toString(),
      category: template.category,
      priority: template.priority,
      description: template.description || '',
      selectedTemplate: template.category,
    }));
  }, []);

  // Reset
  const reset = useCallback(() => {
    setState({
      ...initialState,
      isHomeCountry: state.isHomeCountry,
      currency: state.currency,
    });
  }, [state.isHomeCountry, state.currency]);

  const actions: GoalWizardActions = {
    goToStep,
    nextStep,
    previousStep,
    updateField,
    updateMultiple,
    validateStep,
    reset,
    loadFromTemplate,
  };

  return [state, actions];
}

