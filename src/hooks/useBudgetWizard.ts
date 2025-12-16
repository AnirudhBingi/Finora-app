/**
 * useBudgetWizard - State management hook for Budget Creation Wizard
 * 
 * Manages a 3-step wizard for creating budgets:
 * - Step 1: Budget Amount & Period
 * - Step 2: Category & Details
 * - Step 3: Review & Confirm
 */

import { useState, useCallback } from 'react';
import { ExpenseCategory } from '../types';

export interface BudgetWizardState {
  currentStep: 1 | 2 | 3;
  completedSteps: Set<1 | 2 | 3>;
  
  // Step 1: Amount & Period
  limit: string;
  period: 'daily' | 'weekly' | 'monthly';
  currency: string;
  
  // Step 2: Category & Details
  category: ExpenseCategory;
  alertThreshold: string;
  notes: string;
  
  // Additional
  isHomeCountry: boolean;
  selectedTemplate?: string;
}

export interface BudgetWizardActions {
  // Navigation
  goToStep: (step: 1 | 2 | 3) => void;
  nextStep: () => boolean;
  previousStep: () => void;
  
  // Data updates
  updateField: <K extends keyof BudgetWizardState>(field: K, value: BudgetWizardState[K]) => void;
  updateMultiple: (updates: Partial<BudgetWizardState>) => void;
  
  // Validation
  validateStep: (step: 1 | 2 | 3) => { isValid: boolean; errors: string[] };
  
  // Reset
  reset: () => void;
  
  // Template
  loadFromTemplate: (template: {
    limit: number;
    period: 'daily' | 'weekly' | 'monthly';
    category: ExpenseCategory;
    alertThreshold?: number;
  }) => void;
}

const initialState: BudgetWizardState = {
  currentStep: 1,
  completedSteps: new Set(),
  limit: '',
  period: 'monthly',
  currency: 'USD',
  category: 'food',
  alertThreshold: '80',
  notes: '',
  isHomeCountry: false,
};

export function useBudgetWizard(
  initialStep: 1 | 2 | 3 = 1,
  selectedMode: 'local' | 'home' = 'local'
): [BudgetWizardState, BudgetWizardActions] {
  const [state, setState] = useState<BudgetWizardState>({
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
        if (!state.limit || parseFloat(state.limit) <= 0) {
          errors.push('Please enter a valid budget amount');
        }
        if (!state.period) {
          errors.push('Please select a budget period');
        }
        break;

      case 2:
        if (!state.category) {
          errors.push('Please select a category');
        }
        if (!state.alertThreshold || parseFloat(state.alertThreshold) < 0 || parseFloat(state.alertThreshold) > 100) {
          errors.push('Alert threshold must be between 0 and 100');
        }
        break;

      case 3:
        // Final validation - ensure all required fields are filled
        if (!state.limit || parseFloat(state.limit) <= 0) {
          errors.push('Invalid budget amount');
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
  const updateField = useCallback(<K extends keyof BudgetWizardState>(
    field: K,
    value: BudgetWizardState[K]
  ) => {
    setState(prev => ({ ...prev, [field]: value }));
  }, []);

  const updateMultiple = useCallback((updates: Partial<BudgetWizardState>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  // Template loading
  const loadFromTemplate = useCallback((template: {
    limit: number;
    period: 'daily' | 'weekly' | 'monthly';
    category: ExpenseCategory;
    alertThreshold?: number;
  }) => {
    setState(prev => ({
      ...prev,
      limit: template.limit.toString(),
      period: template.period,
      category: template.category,
      alertThreshold: (template.alertThreshold || 80).toString(),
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

  const actions: BudgetWizardActions = {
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

