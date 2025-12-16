import { useCallback, useState } from "react";

import type { Reminder, ReminderFrequency, ReminderType } from "../utils/reminderService";

export type ReminderWizardStep = 1 | 2 | 3;

export interface ReminderWizardState {
  currentStep: ReminderWizardStep;
  completedSteps: Set<ReminderWizardStep>;
  reminderType: ReminderType;
  title: string;
  description: string;
  amount: string;
  currency: string;
  merchant: string;
  dueDate: Date;
  frequency: ReminderFrequency;
  customIntervalDays?: string;
  reminderDays: number[];
  autopayEnabled: boolean;
  isActive: boolean;
  notes: string;
  selectedMode: "local" | "home";
  isHomeCountry: boolean;
  linkedBudgetId?: string;
  linkedBudgetName?: string;
  saveAsTemplate: boolean;
  templateName: string;
}

export interface ReminderWizardActions {
  goToStep: (step: ReminderWizardStep) => void;
  nextStep: () => boolean;
  previousStep: () => void;
  updateField: <K extends keyof ReminderWizardState>(field: K, value: ReminderWizardState[K]) => void;
  updateMultiple: (updates: Partial<ReminderWizardState>) => void;
  toggleReminderDay: (day: number) => void;
  reset: (mode: "local" | "home") => void;
  loadFromReminder: (reminder: Reminder) => void;
}

const REMINDER_DAY_DEFAULTS = [7, 3, 1];

function buildDefaultState(mode: "local" | "home"): ReminderWizardState {
  const isHomeCountry = mode === "home";
  return {
    currentStep: 1,
    completedSteps: new Set(),
    reminderType: "bill",
    title: "",
    description: "",
    amount: "",
    currency: isHomeCountry ? "INR" : "USD",
    merchant: "",
    dueDate: new Date(),
    frequency: "monthly",
    reminderDays: [...REMINDER_DAY_DEFAULTS],
    autopayEnabled: false,
    isActive: true,
    notes: "",
    selectedMode: mode,
    isHomeCountry,
    linkedBudgetId: undefined,
    linkedBudgetName: undefined,
    saveAsTemplate: false,
    templateName: "",
  };
}

export function useReminderWizard(
  initialStep: ReminderWizardStep = 1,
  initialMode: "local" | "home" = "local"
): [ReminderWizardState, ReminderWizardActions] {
  const [state, setState] = useState<ReminderWizardState>(() => {
    const base = buildDefaultState(initialMode);
    base.currentStep = initialStep;
    return base;
  });

  const goToStep = useCallback((step: ReminderWizardStep) => {
    setState((prev) => ({ ...prev, currentStep: step }));
  }, []);

  const validateStep = useCallback(
    (step: ReminderWizardStep): string[] => {
      const errors: string[] = [];
      if (step === 1) {
        if (!state.title.trim()) {
          errors.push("title");
        }
        if (state.amount) {
          const parsed = parseFloat(state.amount);
          if (!Number.isFinite(parsed) || parsed < 0) {
            errors.push("amount");
          }
        }
      }
      if (step === 2) {
        if (!state.dueDate) {
          errors.push("dueDate");
        }
        if (state.frequency === "custom") {
          const parsed = state.customIntervalDays ? parseInt(state.customIntervalDays, 10) : NaN;
          if (!Number.isFinite(parsed) || parsed <= 0) {
            errors.push("customIntervalDays");
          }
        }
        if (!state.reminderDays.length) {
          errors.push("reminderDays");
        }
      }
      return errors;
    },
    [state]
  );

  const nextStep = useCallback(() => {
    const issues = validateStep(state.currentStep);
    if (issues.length) {
      return false;
    }
    setState((prev) => ({
      ...prev,
      completedSteps: new Set([...prev.completedSteps, prev.currentStep]),
      currentStep: Math.min(3, prev.currentStep + 1) as ReminderWizardStep,
    }));
    return true;
  }, [state.currentStep, validateStep]);

  const previousStep = useCallback(() => {
    setState((prev) => ({
      ...prev,
      currentStep: Math.max(1, prev.currentStep - 1) as ReminderWizardStep,
    }));
  }, []);

  const updateField = useCallback(<K extends keyof ReminderWizardState>(
    field: K,
    value: ReminderWizardState[K]
  ) => {
    setState((prev) => ({ ...prev, [field]: value }));
  }, []);

  const updateMultiple = useCallback((updates: Partial<ReminderWizardState>) => {
    setState((prev) => ({ ...prev, ...updates }));
  }, []);

  const toggleReminderDay = useCallback((day: number) => {
    setState((prev) => {
      const exists = prev.reminderDays.includes(day);
      const updated = exists ? prev.reminderDays.filter((d) => d !== day) : [...prev.reminderDays, day];
      updated.sort((a, b) => b - a);
      return { ...prev, reminderDays: updated };
    });
  }, []);

  const reset = useCallback((mode: "local" | "home") => {
    const defaults = buildDefaultState(mode);
    defaults.currentStep = 1;
    setState(defaults);
  }, []);

  const loadFromReminder = useCallback((reminder: Reminder) => {
    setState({
      currentStep: 1,
      completedSteps: new Set([1, 2, 3]),
      reminderType: reminder.reminderType,
      title: reminder.title,
      description: reminder.description ?? "",
      amount: reminder.amount !== undefined ? String(reminder.amount) : "",
      currency: reminder.currency ?? (reminder.mode === "home" ? "INR" : "USD"),
      merchant: reminder.merchant ?? "",
      dueDate: reminder.nextDueDate ?? reminder.dueDate,
      frequency: reminder.frequency,
      customIntervalDays: reminder.customIntervalDays
        ? String(reminder.customIntervalDays)
        : undefined,
      reminderDays:
        Array.isArray(reminder.reminderDays) && reminder.reminderDays.length
          ? [...reminder.reminderDays]
          : [...REMINDER_DAY_DEFAULTS],
      autopayEnabled: Boolean(reminder.autopayEnabled),
      isActive: reminder.isActive,
      notes: reminder.notes ?? "",
      selectedMode: reminder.mode,
      isHomeCountry: reminder.mode === "home",
      linkedBudgetId: reminder.linkedBudgetId,
      linkedBudgetName: reminder.linkedBudgetName,
      saveAsTemplate: false,
      templateName: "",
    });
  }, []);

  return [
    state,
    {
      goToStep,
      nextStep,
      previousStep,
      updateField,
      updateMultiple,
      toggleReminderDay,
      reset,
      loadFromReminder,
    },
  ];
}


