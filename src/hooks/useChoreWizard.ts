import { useCallback, useState } from 'react';

export type ChoreWizardStep = 1 | 2 | 3;

export interface ChoreWizardState {
  currentStep: ChoreWizardStep;
  completedSteps: Set<ChoreWizardStep>;

  // Step 1 - Basics
  title: string;
  groupId: string;
  category: string;
  points: number;
  dueDate?: Date;

  // Step 2 - People & Schedule
  assignmentMode: 'single' | 'rotate' | 'grab';
  assignees: string[]; // user ids
  rotationPool: string[]; // user ids
  recurrence: {
    type: 'none' | 'daily' | 'weekly' | 'monthly' | 'custom';
    interval?: number;
    weekdays?: number[]; // 0-6
  };
  reminders: {
    enabled: boolean;
    when: 'on_due' | 'day_before' | 'custom';
    minutesBefore?: number;
  };

  // Optional
  description?: string;
  photo?: string; // Photo URL for task reference
  saveAsTemplate: boolean;
}

export interface ChoreWizardActions {
  nextStep: () => boolean;
  previousStep: () => void;
  goToStep: (step: ChoreWizardStep) => void;
  updateField: <K extends keyof ChoreWizardState>(key: K, value: ChoreWizardState[K]) => void;
  updateMany: (patch: Partial<ChoreWizardState>) => void;
  validateStep: (step: ChoreWizardStep) => { valid: boolean; errors: string[] };
  reset: () => void;
}

export function useChoreWizard(initial?: Partial<ChoreWizardState>): [ChoreWizardState, ChoreWizardActions] {
  const [state, setState] = useState<ChoreWizardState>({
    currentStep: 1,
    completedSteps: new Set(),
    title: '',
    groupId: '',
    category: 'general',
    points: 10,
    dueDate: undefined,
    assignmentMode: 'single',
    assignees: [],
    rotationPool: [],
    recurrence: { type: 'none' },
    reminders: { enabled: false, when: 'on_due' },
    description: '',
    saveAsTemplate: false,
    ...initial,
  });

  const validateStep = useCallback((step: ChoreWizardStep) => {
    const errors: string[] = [];
    if (step === 1) {
      if (!state.title.trim()) errors.push('Enter a title');
      // ✅ FIX: Make groupId optional - allow individual assignment without group
      // Group is only required for rotate/grab modes, not for single individual assignment
      if (!state.groupId && state.assignmentMode !== 'single') {
        errors.push('Select a group (required for group chores)');
      }
    }
    if (step === 2) {
      if (state.assignmentMode === 'single' && state.assignees.length === 0) errors.push('Select an assignee');
      if (state.assignmentMode === 'rotate' && state.rotationPool.length < 2) errors.push('Pick at least 2 people to rotate');
      // ✅ FIX: For rotate and grab modes, groupId is required
      if ((state.assignmentMode === 'rotate' || state.assignmentMode === 'grab') && !state.groupId) {
        errors.push('Select a group for rotation/grab tasks');
      }
    }
    return { valid: errors.length === 0, errors };
  }, [state]);

  const incrementStep = (step: ChoreWizardStep): ChoreWizardStep =>
    step === 3 ? 3 : ((step + 1) as ChoreWizardStep);

  const decrementStep = (step: ChoreWizardStep): ChoreWizardStep =>
    step === 1 ? 1 : ((step - 1) as ChoreWizardStep);

  const nextStep = useCallback(() => {
    const { valid } = validateStep(state.currentStep);
    if (!valid) return false;
    setState(prev => ({
      ...prev,
      completedSteps: new Set([...prev.completedSteps, prev.currentStep]),
      currentStep: incrementStep(prev.currentStep),
    }));
    return true;
  }, [state.currentStep, validateStep]);

  const previousStep = useCallback(
    () => setState(prev => ({ ...prev, currentStep: decrementStep(prev.currentStep) })),
    []
  );
  const goToStep = useCallback((s: ChoreWizardStep) => setState(prev => ({ ...prev, currentStep: s })), []);
  const updateField = useCallback(<K extends keyof ChoreWizardState>(key: K, value: ChoreWizardState[K]) => setState(prev => ({ ...prev, [key]: value })), []);
  const updateMany = useCallback((patch: Partial<ChoreWizardState>) => setState(prev => ({ ...prev, ...patch })), []);
  const reset = useCallback(() => setState(s => ({ ...s, currentStep: 1, completedSteps: new Set() })), []);

  return [state, { nextStep, previousStep, goToStep, updateField, updateMany, validateStep, reset }];
}


