/**
 * usePersonalFinanceWizard - Centralized state management for multi-step personal finance transaction creation
 * 
 * Manages all form state, step navigation, validation, and smart defaults for both expense and income
 */

import { useState, useCallback } from 'react';
import { PersonalExpense, ExpenseCategory, IncomeCategory } from '../types';

export type WizardStep = 1 | 2 | 3;
export type TransactionType = 'income' | 'expense';

export interface PersonalFinanceWizardState {
  // Current step
  currentStep: WizardStep;
  completedSteps: Set<WizardStep>;
  
  // Transaction type
  transactionType: TransactionType;
  
  // Step 1: Amount & Basic Info
  title: string;
  amount: string;
  transactionDate: Date;
  
  // Step 2: Category & Details
  category: ExpenseCategory | IncomeCategory | string;
  description: string;
  isRecurring: boolean;
  recurringFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  recurringInterval: number;
  recurringEndDate: Date | null;
  recurringStatus: 'active' | 'paused';
  
  // Step 3: Optional features
  selectedPhoto: string | null;
  
  // Currency & location
  selectedMode: 'local' | 'home';
  currency: string;
  isHomeCountry: boolean;
  
  // AI & Smart features
  aiSuggestions: any[];
  showSuggestions: boolean;
  
  // Template features
  saveAsTemplate: boolean;
  templateName: string;
  
  // Reminder features
  enableReminder: boolean;
  reminderDate: Date;
}

export interface PersonalFinanceWizardActions {
  // Navigation
  goToStep: (step: WizardStep) => void;
  nextStep: () => boolean; // Returns true if validation passes
  previousStep: () => void;
  
  // Data updates
  updateField: <K extends keyof PersonalFinanceWizardState>(
    field: K,
    value: PersonalFinanceWizardState[K]
  ) => void;
  updateMultiple: (updates: Partial<PersonalFinanceWizardState>) => void;
  
  // Validation
  validateStep: (step: WizardStep) => { valid: boolean; errors: string[] };
  
  // Utilities
  reset: () => void;
  loadFromExpense: (expense: PersonalExpense) => void;
  
  // Smart features
  applySmartDefaults: (userId: string, type: TransactionType) => void;
}

export type UsePersonalFinanceWizardReturn = [PersonalFinanceWizardState, PersonalFinanceWizardActions];

/**
 * Custom hook for personal finance wizard state management
 */
export function usePersonalFinanceWizard(
  initialStep: WizardStep = 1,
  initialType: TransactionType = 'expense',
  selectedMode: 'local' | 'home' = 'local'
): UsePersonalFinanceWizardReturn {
  const [state, setState] = useState<PersonalFinanceWizardState>({
    // Step tracking
    currentStep: initialStep,
    completedSteps: new Set(),
    
    // Transaction type
    transactionType: initialType,
    
    // Step 1
    title: '',
    amount: '',
    transactionDate: new Date(),
    
    // Step 2
    category: initialType === 'income' ? 'salary' : 'food',
    description: '',
    isRecurring: false,
    recurringFrequency: 'monthly',
    recurringInterval: 1,
    recurringEndDate: null,
    recurringStatus: 'active',
    
    // Step 3
    selectedPhoto: null,
    
    // Currency
    selectedMode,
    currency: selectedMode === 'local' ? 'USD' : 'INR',
    isHomeCountry: selectedMode === 'home',
    
    // AI
    aiSuggestions: [],
    showSuggestions: false,
    
    // Templates
    saveAsTemplate: false,
    templateName: '',
    
    // Reminders
    enableReminder: false,
    reminderDate: new Date(),
  });

  // Navigation actions
  const goToStep = useCallback((step: WizardStep) => {
    setState(prev => ({ ...prev, currentStep: step }));
  }, []);

  const validateStep = useCallback((step: WizardStep): { valid: boolean; errors: string[] } => {
    const errors: string[] = [];

    switch (step) {
      case 1:
        // Amount & Basic Info validation
        if (!state.title.trim()) {
          errors.push('Please enter a title');
        }
        if (!state.amount || parseFloat(state.amount) <= 0) {
          errors.push('Please enter a valid amount');
        }
        break;

      case 2:
        // Category validation
        if (!state.category) {
          errors.push('Please select a category');
        }
        
        // Recurring validation
        if (state.isRecurring) {
          if (state.recurringInterval < 1) {
            errors.push('Recurring interval must be at least 1');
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
  const updateField = useCallback(<K extends keyof PersonalFinanceWizardState>(
    field: K,
    value: PersonalFinanceWizardState[K]
  ) => {
    setState(prev => ({ ...prev, [field]: value }));
  }, []);

  const updateMultiple = useCallback((updates: Partial<PersonalFinanceWizardState>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  // Utility actions
  const reset = useCallback(() => {
    setState({
      currentStep: 1,
      completedSteps: new Set(),
      transactionType: initialType,
      title: '',
      amount: '',
      transactionDate: new Date(),
      category: initialType === 'income' ? 'salary' : 'food',
      description: '',
      isRecurring: false,
      recurringFrequency: 'monthly',
      recurringInterval: 1,
      recurringEndDate: null,
      recurringStatus: 'active',
      selectedPhoto: null,
      selectedMode,
      currency: selectedMode === 'local' ? 'USD' : 'INR',
      isHomeCountry: selectedMode === 'home',
      aiSuggestions: [],
      showSuggestions: false,
      saveAsTemplate: false,
      templateName: '',
      enableReminder: false,
      reminderDate: new Date(),
    });
  }, [initialType, selectedMode]);

  const loadFromExpense = useCallback((expense: PersonalExpense) => {
    setState(prev => ({
      ...prev,
      transactionType: expense.type,
      title: expense.title,
      amount: expense.amount.toString(),
      transactionDate: new Date(expense.date),
      category: expense.category,
      description: expense.description || '',
      isRecurring: expense.isRecurring || false,
      recurringFrequency: expense.recurringPattern?.frequency || 'monthly',
      recurringInterval: expense.recurringPattern?.interval || 1,
      recurringEndDate: expense.recurringPattern?.endDate ? new Date(expense.recurringPattern.endDate) : null,
      recurringStatus: (expense.recurringStatus === 'active' || expense.recurringStatus === 'paused') 
        ? expense.recurringStatus 
        : 'active',
      selectedMode: expense.isHomeCountry ? 'home' : 'local',
      currency: expense.currency,
      isHomeCountry: expense.isHomeCountry,
      // Mark all steps as completed when editing
      completedSteps: new Set([1, 2, 3]),
    }));
  }, []);

  const applySmartDefaults = useCallback((userId: string, type: TransactionType) => {
    setState(prev => ({
      ...prev,
      transactionType: type,
      category: type === 'income' ? 'salary' : 'food',
    }));
  }, []);

  const actions: PersonalFinanceWizardActions = {
    goToStep,
    nextStep,
    previousStep,
    updateField,
    updateMultiple,
    validateStep,
    reset,
    loadFromExpense,
    applySmartDefaults,
  };

  return [state, actions];
}

/**
 * Helper hook for step-specific features
 */
export function useWizardHelpers(state: PersonalFinanceWizardState) {
  // Calculate recurring pattern description
  const getRecurringDescription = useCallback((): string => {
    if (!state.isRecurring) return 'One-time transaction';
    
    const interval = state.recurringInterval > 1 ? `${state.recurringInterval} ` : '';
    const frequency = state.recurringFrequency;
    const frequencyText = state.recurringInterval > 1 
      ? `${frequency.slice(0, -2)}ies` // weeks -> weeklies, months -> monthlies
      : frequency.slice(0, -2) + 'ly'; // weekly, monthly, yearly
    
    return `Every ${interval}${frequencyText}`;
  }, [state.isRecurring, state.recurringInterval, state.recurringFrequency]);

  // Check if step can be advanced
  const canAdvanceFrom = useCallback((step: WizardStep): boolean => {
    switch (step) {
      case 1:
        return !!(state.title.trim() && state.amount && parseFloat(state.amount) > 0);
      case 2:
        return !!state.category;
      case 3:
        return true; // Step 3 is always valid (review only)
      default:
        return false;
    }
  }, [state]);

  return {
    getRecurringDescription,
    canAdvanceFrom,
  };
}

