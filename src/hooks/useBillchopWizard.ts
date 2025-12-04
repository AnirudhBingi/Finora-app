/**
 * useBillchopWizard - Centralized state management for multi-step billchop creation
 * 
 * Manages all form state, step navigation, validation, and smart defaults
 */

import { useState, useCallback, useEffect } from 'react';
import { ExpenseCategory, Expense } from '../types';

export type WizardStep = 1 | 2 | 3;

export interface BillchopWizardState {
  // Current step
  currentStep: WizardStep;
  completedSteps: Set<WizardStep>;
  
  // Step 1: Amount & Title
  title: string;
  amount: string;
  description: string;
  category: ExpenseCategory;
  
  // Step 2: People
  splitType: 'friends' | 'group';
  selectedGroup: string;
  selectedPayer: string;
  selectedFriends: string[];
  splitMethod: 'equal' | 'percentage' | 'custom';
  splitAmounts: Record<string, number>;
  splitPercentages: Record<string, number>;
  
  // Step 3: Optional features
  enableReminder: boolean;
  reminderDate: Date;
  saveAsTemplate: boolean;
  templateName: string;
  
  // Receipt scanning
  receiptMode: boolean;
  imageUri: string | null;
  
  smartSuggestions: any[];
  showSuggestions: boolean;
  
  // Templates
  availableTemplates: any[];
}

export interface BillchopWizardActions {
  // Navigation
  goToStep: (step: WizardStep) => void;
  nextStep: () => boolean; // Returns true if validation passes
  previousStep: () => void;
  
  // Data updates
  updateField: <K extends keyof BillchopWizardState>(
    field: K,
    value: BillchopWizardState[K]
  ) => void;
  updateMultiple: (updates: Partial<BillchopWizardState>) => void;
  
  // Validation
  validateStep: (step: WizardStep) => { valid: boolean; errors: string[] };
  
  // Utilities
  reset: () => void;
  loadFromExpense: (expense: Expense) => void;
  
  // Smart features
  applySmartDefaults: (userId: string) => void;
  
  // Templates
  setAvailableTemplates: (templates: any[]) => void;
}

export type UseBillchopWizardReturn = [BillchopWizardState, BillchopWizardActions];

/**
 * Custom hook for billchop wizard state management
 */
export function useBillchopWizard(initialStep: WizardStep = 1): UseBillchopWizardReturn {
  const [state, setState] = useState<BillchopWizardState>({
    // Step tracking
    currentStep: initialStep,
    completedSteps: new Set(),
    
    // Step 1
    title: '',
    amount: '',
    description: '',
    category: 'other',
    
    // Step 2
    splitType: 'friends',
    selectedGroup: '',
    selectedPayer: '',
    selectedFriends: [],
    splitMethod: 'equal',
    splitAmounts: {},
    splitPercentages: {},
    
    // Step 3
    enableReminder: false,
    reminderDate: (() => {
      const date = new Date();
      date.setDate(date.getDate() + 3);
      return date;
    })(),
    saveAsTemplate: false,
    templateName: '',
    
    // Receipt
    receiptMode: false,
    imageUri: null,
    
    // Smart features
    smartSuggestions: [],
    showSuggestions: false,
    
    // Templates
    availableTemplates: [],
  });

  // Navigation actions
  const goToStep = useCallback((step: WizardStep) => {
    setState(prev => ({ ...prev, currentStep: step }));
  }, []);

  const validateStep = useCallback((step: WizardStep): { valid: boolean; errors: string[] } => {
    const errors: string[] = [];

    switch (step) {
      case 1:
        // Amount & Title validation
        if (!state.title.trim()) {
          errors.push('Please enter a title');
        }
        if (!state.amount || parseFloat(state.amount) <= 0) {
          errors.push('Please enter a valid amount');
        }
        break;

      case 2:
        // People validation
        if (state.selectedFriends.length === 0) {
          errors.push('Please select at least one person');
        }
        if (!state.selectedPayer) {
          errors.push('Please select who paid');
        }
        
        // Split method specific validation
        if (state.splitMethod === 'custom') {
          const total = Object.values(state.splitAmounts).reduce((sum, amt) => sum + amt, 0);
          const expectedTotal = parseFloat(state.amount) || 0;
          if (Math.abs(total - expectedTotal) > 0.01) {
            errors.push('Custom amounts must equal total amount');
          }
        } else if (state.splitMethod === 'percentage') {
          const total = Object.values(state.splitPercentages).reduce((sum, pct) => sum + pct, 0);
          if (Math.abs(total - 100) > 0.01) {
            errors.push('Percentages must add up to 100%');
          }
        }
        break;

      case 3:
        // Step 3 has no required fields (review only)
        break;
    }

    return { valid: errors.length === 0, errors };
  }, [state]);

  const nextStep = useCallback((): boolean => {
    const validation = validateStep(state.currentStep);
    
    if (!validation.valid) {
      // Don't advance if validation fails
      return false;
    }

    // Mark current step as completed
    setState(prev => ({
      ...prev,
      completedSteps: new Set([...prev.completedSteps, prev.currentStep]),
      currentStep: Math.min(3, prev.currentStep + 1) as WizardStep,
    }));

    return true;
  }, [state.currentStep, validateStep]);

  const previousStep = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentStep: Math.max(1, prev.currentStep - 1) as WizardStep,
    }));
  }, []);

  // Data update actions
  const updateField = useCallback(<K extends keyof BillchopWizardState>(
    field: K,
    value: BillchopWizardState[K]
  ) => {
    setState(prev => ({ ...prev, [field]: value }));
  }, []);

  const updateMultiple = useCallback((updates: Partial<BillchopWizardState>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  // Utility actions
  const reset = useCallback(() => {
    setState({
      currentStep: 1,
      completedSteps: new Set(),
      title: '',
      amount: '',
      description: '',
      category: 'other',
      splitType: 'friends',
      selectedGroup: '',
      selectedPayer: '',
      selectedFriends: [],
      splitMethod: 'equal',
      splitAmounts: {},
      splitPercentages: {},
      enableReminder: false,
      reminderDate: (() => {
        const date = new Date();
        date.setDate(date.getDate() + 3);
        return date;
      })(),
      saveAsTemplate: false,
      templateName: '',
      receiptMode: false,
      imageUri: null,
      smartSuggestions: [],
      showSuggestions: false,
      availableTemplates: [],
    });
  }, []);

  const loadFromExpense = useCallback((expense: Expense) => {
    setState(prev => ({
      ...prev,
      title: expense.title,
      amount: expense.amount.toString(),
      description: expense.description || '',
      category: expense.category as ExpenseCategory,
      selectedPayer: expense.paidBy,
      selectedFriends: expense.splitBetween,
      splitMethod: expense.splitMethod || 'equal',
      splitAmounts: expense.splitAmounts || {},
      splitPercentages: expense.splitPercentages || {},
      selectedGroup: expense.groupId || '',
      splitType: expense.groupId ? 'group' : 'friends',
      // Mark all steps as completed when editing
      completedSteps: new Set([1, 2, 3]),
    }));
  }, []);

  const applySmartDefaults = useCallback((userId: string) => {
    setState(prev => ({
      ...prev,
      selectedPayer: userId,
      selectedFriends: prev.selectedFriends.includes(userId) 
        ? prev.selectedFriends 
        : [userId, ...prev.selectedFriends],
    }));
  }, []);

  const setAvailableTemplates = useCallback((templates: any[]) => {
    setState(prev => ({
      ...prev,
      availableTemplates: templates,
    }));
  }, []);

  const actions: BillchopWizardActions = {
    goToStep,
    nextStep,
    previousStep,
    updateField,
    updateMultiple,
    validateStep,
    reset,
    loadFromExpense,
    applySmartDefaults,
    setAvailableTemplates,
  };

  return [state, actions];
}

/**
 * Helper hook for step-specific features
 */
export function useWizardHelpers(state: BillchopWizardState) {
  // Calculate split amounts for preview
  const calculateSplitAmounts = useCallback(() => {
    const totalAmount = parseFloat(state.amount) || 0;
    const splitters = state.selectedFriends;
    
    if (splitters.length === 0) return {};
    
    switch (state.splitMethod) {
      case 'equal':
        const equalAmount = totalAmount / splitters.length;
        return splitters.reduce((acc, id) => {
          acc[id] = equalAmount;
          return acc;
        }, {} as Record<string, number>);
      
      case 'percentage':
        return splitters.reduce((acc, id) => {
          const percentage = state.splitPercentages[id] || (100 / splitters.length);
          acc[id] = (totalAmount * percentage) / 100;
          return acc;
        }, {} as Record<string, number>);
      
      case 'custom':
        return state.splitAmounts;
      
      default:
        return {};
    }
  }, [state.amount, state.selectedFriends, state.splitMethod, state.splitAmounts, state.splitPercentages]);

  // Check if step can be advanced
  const canAdvanceFrom = useCallback((step: WizardStep): boolean => {
    switch (step) {
      case 1:
        return !!(state.title.trim() && state.amount && parseFloat(state.amount) > 0);
      case 2:
        return state.selectedFriends.length > 0 && !!state.selectedPayer;
      case 3:
        return true; // Step 3 is always valid (review only)
      default:
        return false;
    }
  }, [state]);

  return {
    calculateSplitAmounts,
    canAdvanceFrom,
  };
}

