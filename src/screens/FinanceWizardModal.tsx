import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "../context/ThemeContext";
import { ProgressIndicator } from "../components/billchop/ProgressIndicator";
import { SuccessAnimation } from "../components/SuccessAnimation";
import { useUIStore } from "../state/useUIStore";
import {
  usePersonalFinanceWizard,
  type PersonalFinanceWizardActions,
  type PersonalFinanceWizardState,
  type TransactionType,
  type WizardStep,
} from "../hooks/usePersonalFinanceWizard";
import {
  useBudgetWizard,
  type BudgetWizardActions,
  type BudgetWizardState,
} from "../hooks/useBudgetWizard";
import {
  useGoalWizard,
  type GoalWizardActions,
  type GoalWizardState,
} from "../hooks/useGoalWizard";
import {
  useReminderWizard,
  type ReminderWizardActions,
  type ReminderWizardState,
} from "../hooks/useReminderWizard";

import { PFStep1_AmountAndBasicInfo } from "../components/personalfinance/PFStep1_AmountAndBasicInfo";
import { PFStep2_CategoryAndDetails } from "../components/personalfinance/PFStep2_CategoryAndDetails";
import { PFStep3_ReviewAndConfirm } from "../components/personalfinance/PFStep3_ReviewAndConfirm";

import { BudgetStep1_AmountAndPeriod } from "../components/budget/BudgetStep1_AmountAndPeriod";
import { BudgetStep2_CategoryAndDetails } from "../components/budget/BudgetStep2_CategoryAndDetails";
import { BudgetStep3_ReviewAndConfirm } from "../components/budget/BudgetStep3_ReviewAndConfirm";

import { GoalStep1_AmountAndTimeline } from "../components/goal/GoalStep1_AmountAndTimeline";
import { GoalStep2_CategoryAndPriority } from "../components/goal/GoalStep2_CategoryAndPriority";
import { GoalStep3_ReviewAndConfirm } from "../components/goal/GoalStep3_ReviewAndConfirm";

import { ReminderStep1_BasicDetails } from "../components/reminder/ReminderStep1_BasicDetails";
import { ReminderStep2_Schedule } from "../components/reminder/ReminderStep2_Schedule";
import { ReminderStep3_Review } from "../components/reminder/ReminderStep3_Review";

import { usePersonalFinanceStore } from "../state/stores/usePersonalFinanceStore";
import { useEnhancedCurrencyService } from "../hooks/useEnhancedCurrencyService";
import {
  getCurrentUserId,
  requireCurrentUserId,
} from "../utils/authUtils";
import type {
  Budget,
  ExpenseCategory,
  FinancialGoal,
  PersonalExpense,
} from "../types";
import { loadReminderService } from "../utils/lazyServices";
import type {
  Reminder,
  ReminderMode,
  ReminderFrequency,
} from "../utils/reminderService";

type FlowType = "transaction" | "budget" | "goal" | "reminder";

type TransactionTemplatePrefill = Partial<
  Pick<
    PersonalFinanceWizardState,
    "title" | "amount" | "category" | "description" | "transactionType"
  >
>;

type BudgetTemplatePrefill = Partial<{
  limit: number;
  period: BudgetWizardState["period"];
  category: ExpenseCategory;
  alertThreshold: number;
  notes: string;
}>;

type GoalTemplatePrefill = Partial<{
  title: string;
  description: string;
  targetAmount: number;
  months: number;
  category: string;
  priority: GoalWizardState["priority"];
}>;

type ReminderTemplatePrefill = Partial<{
  title: string;
  description: string;
  amount: number;
  merchant: string;
  reminderType: ReminderWizardState["reminderType"];
  frequency: ReminderWizardState["frequency"];
  reminderDays: number[];
  autopayEnabled: boolean;
  linkedBudgetId?: string;
  linkedBudgetName?: string;
}>;

const computeInitialNextDueDate = (
  start: Date,
  frequency: "daily" | "weekly" | "monthly" | "yearly",
  interval: number,
) => {
  if (!start || !(start instanceof Date) || Number.isNaN(start.getTime())) {
    return undefined;
  }
  const safeInterval = Math.max(1, interval || 1);
  const next = new Date(start.getTime());
  switch (frequency) {
    case "daily":
      next.setDate(next.getDate() + safeInterval);
      break;
    case "weekly":
      next.setDate(next.getDate() + safeInterval * 7);
      break;
    case "yearly":
      next.setFullYear(next.getFullYear() + safeInterval);
      break;
    case "monthly":
    default:
      next.setMonth(next.getMonth() + safeInterval);
      break;
  }
  return next;
};

export type FinanceWizardConfig =
  | {
      flow: "transaction";
      mode: "create";
      template?: TransactionTemplatePrefill;
      initialType?: TransactionType;
    }
  | {
      flow: "transaction";
      mode: "edit";
      entity: PersonalExpense;
    }
  | {
      flow: "budget";
      mode: "create";
      template?: BudgetTemplatePrefill;
    }
  | {
      flow: "budget";
      mode: "edit";
      entity: Budget;
    }
  | {
      flow: "goal";
      mode: "create";
      template?: GoalTemplatePrefill;
    }
  | {
      flow: "goal";
      mode: "edit";
      entity: FinancialGoal;
    }
  | {
      flow: "reminder";
      mode: "create";
      template?: ReminderTemplatePrefill;
      selectedMode?: ReminderWizardState["selectedMode"];
    }
  | {
      flow: "reminder";
      mode: "edit";
      entity: Reminder;
    };

interface FinanceWizardModalProps {
  visible: boolean;
  onClose: () => void;
  config: FinanceWizardConfig;
  /**
   * Preferred mode for creation flows. Editing flows automatically infer mode from the entity.
   */
  selectedMode?: "local" | "home";
  /**
   * Optional callback invoked after a successful submit.
   */
  onCompleted?: (result: {
    flow: FlowType;
    isEdit: boolean;
    entityId?: string;
  }) => void;
}

interface SuccessMeta {
  message: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
}

interface StepRenderProps<S, A> {
  state: S;
  actions: A;
  onNext: () => void;
  onBack: () => void;
  onGoToStep: (step: WizardStep) => void;
  isSaving: boolean;
  isEditing: boolean;
}

interface SubmitArgs<S, A, Entity> {
  state: S;
  actions: A;
  selectedMode: "local" | "home";
  isEdit: boolean;
  entity?: Entity;
}

interface FlowDefinition<S, A, Entity, Template> {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  totalSteps: number;
  stepLabels: string[];
  useWizard: (
    initialStep: WizardStep,
    mode: "local" | "home",
    initialType?: TransactionType
  ) => [S, A];
  renderStep: (
    index: number,
    props: StepRenderProps<S, A>,
    context: {
      selectedMode: "local" | "home";
      budgets?: Budget[];
      currencySymbol?: string;
    }
  ) => React.ReactNode;
  validateBeforeSubmit?: (state: S) => string | null;
  submit: (args: SubmitArgs<S, A, Entity>) => Promise<{ id?: string } | void>;
  successMeta: (args: SubmitArgs<S, A, Entity>) => SuccessMeta;
  applyTemplate?: (actions: A, template: Template) => void;
  initializeFromEntity?: (actions: A, entity: Entity) => void;
}

type FlowInstance<S, A> = {
  state: S;
  actions: A;
};

function calculateNextReminderDueDate(
  current: Date,
  frequency: ReminderFrequency,
  customIntervalDays?: number
): Date {
  if (frequency === "one_time") {
    return current;
  }
  const next = new Date(current);
  switch (frequency) {
    case "weekly":
      next.setDate(next.getDate() + 7);
      break;
    case "biweekly":
      next.setDate(next.getDate() + 14);
      break;
    case "monthly":
      next.setMonth(next.getMonth() + 1);
      break;
    case "quarterly":
      next.setMonth(next.getMonth() + 3);
      break;
    case "half_yearly":
      next.setMonth(next.getMonth() + 6);
      break;
    case "yearly":
      next.setFullYear(next.getFullYear() + 1);
      break;
    case "custom":
      next.setDate(next.getDate() + (customIntervalDays ?? 30));
      break;
    default:
      break;
  }
  return next;
}

export function FinanceWizardModal({
  visible,
  onClose,
  config,
  selectedMode = "local",
  onCompleted,
}: FinanceWizardModalProps) {
  const { colors } = useTheme();
  const { top, bottom } = useSafeAreaInsets();

  const showBanner = useUIStore((state) => state.showBanner);

  const addPersonalExpense = usePersonalFinanceStore(
    (state) => state.addPersonalExpense
  );
  const updatePersonalExpense = usePersonalFinanceStore(
    (state) => state.updatePersonalExpense
  );
  const addBudget = usePersonalFinanceStore((state) => state.addBudget);
  const updateBudget = usePersonalFinanceStore((state) => state.updateBudget);
  const addGoal = usePersonalFinanceStore((state) => state.addGoal);
  const updateGoal = usePersonalFinanceStore((state) => state.updateGoal);
  const budgets = usePersonalFinanceStore((state) => state.budgets);

  const [activeFlow, setActiveFlow] = useState<FlowType>(config.flow);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMeta, setSuccessMeta] = useState<SuccessMeta | null>(null);
  const currentUserId = getCurrentUserId();
  const enhancedCurrencyService = useEnhancedCurrencyService();

  const flowRegistry = useMemo(() => {
    const transactionDefinition: FlowDefinition<
      PersonalFinanceWizardState,
      PersonalFinanceWizardActions,
      PersonalExpense,
      TransactionTemplatePrefill
    > = {
      label: "Transaction",
      icon: "swap-vertical",
      totalSteps: 3,
      stepLabels: ["Amount & Info", "Category & Details", "Review & Confirm"],
      useWizard: (initialStep, mode, initialType) =>
        usePersonalFinanceWizard(initialStep, initialType ?? "expense", mode),
      renderStep: (index, props, context) => {
        const { state, actions, onNext, onBack, onGoToStep, isSaving } = props;
        switch (index) {
          case 0:
            return (
              <PFStep1_AmountAndBasicInfo
                state={state}
                onUpdateField={(field, value) =>
                  actions.updateField(field, value)
                }
                onNext={onNext}
              />
            );
          case 1:
            return (
              <PFStep2_CategoryAndDetails
                state={state}
                onUpdateField={(field, value) =>
                  actions.updateField(field, value)
                }
                onBack={onBack}
                onNext={onNext}
              />
            );
          case 2:
            return (
              <PFStep3_ReviewAndConfirm
                state={state}
                onUpdateField={(field, value) =>
                  actions.updateField(field, value)
                }
                onCreate={onNext}
                onBack={onBack}
                onEditStep={(step) => onGoToStep(step as WizardStep)}
                isSaving={isSaving}
                isEditing={config.mode === "edit"}
              />
            );
          default:
            return null;
        }
      },
      validateBeforeSubmit: (state) => {
        if (!state.amount || parseFloat(state.amount) <= 0) {
          return "Please enter a valid amount.";
        }
        if (!state.title.trim()) {
          return "Please add a title.";
        }
        if (!state.category) {
          return "Please choose a category.";
        }
        return null;
      },
      submit: async ({ state, isEdit, entity }) => {
        const userId = requireCurrentUserId();
        const amount = parseFloat(state.amount);

        if (!Number.isFinite(amount) || amount <= 0) {
          throw new Error("Please enter a valid amount.");
        }

        let lockedExchangeRate: number | undefined;
        if (state.currency !== "USD" && enhancedCurrencyService) {
          try {
            lockedExchangeRate = await enhancedCurrencyService.getExchangeRate(
              state.currency,
              "USD"
            );
          } catch (error) {
            console.warn(
              "[FinanceWizard] Failed to lock exchange rate, proceeding without it.",
              error
            );
          }
        }

        const transactionDate =
          state.transactionDate instanceof Date ? state.transactionDate : new Date(state.transactionDate);

        let isRecurringEntry = state.isRecurring;
        let recurringPattern: PersonalExpense["recurringPattern"] | undefined;

        if (state.isRecurring) {
          const nextDueCandidate = computeInitialNextDueDate(
            transactionDate,
            state.recurringFrequency,
            state.recurringInterval,
          );
          const withinEndWindow =
            !state.recurringEndDate ||
            (nextDueCandidate instanceof Date && nextDueCandidate <= state.recurringEndDate);

          if (nextDueCandidate && withinEndWindow) {
            recurringPattern = {
              frequency: state.recurringFrequency,
              interval: state.recurringInterval,
              startDate: transactionDate,
              anchorDate: transactionDate,
              nextDueDate: nextDueCandidate,
              ...(state.recurringEndDate && { endDate: state.recurringEndDate }),
            };
          } else {
            isRecurringEntry = false;
          }
        }

        const baseData: PersonalExpense = {
          id:
            isEdit && entity
              ? entity.id
              : Date.now().toString(),
          title: state.title.trim(),
          amount,
          currency: state.currency,
          category: state.category as any,
          type: state.transactionType,
          date: transactionDate,
          description: state.description.trim(),
          isHomeCountry: state.isHomeCountry,
          userId,
          createdAt: isEdit && entity ? entity.createdAt : new Date(),
          lockedExchangeRate,
          isRecurring: isRecurringEntry,
          recurringPattern,
          recurringStatus: isRecurringEntry ? state.recurringStatus : undefined,
        };

        if (isEdit && entity) {
          await updatePersonalExpense(entity.id, baseData);
          return { id: entity.id };
        }

        await addPersonalExpense(baseData);
        
        // ✅ Create reminder if requested
        if (state.enableReminder && userId) {
          try {
            const { loadReminderService } = await import('../utils/reminderService');
            const reminderService = await loadReminderService();
            
            // Determine reminder mode based on currency mode
            const reminderMode: 'local' | 'home' = state.isHomeCountry ? 'home' : 'local';
            
            // Map category to reminder type
            const categoryToReminderType = (category: string): 'bill' | 'emi' | 'loan' | 'subscription' | 'insurance' | 'savings' | 'other' => {
              const categoryMap: Record<string, 'bill' | 'emi' | 'loan' | 'subscription' | 'insurance' | 'savings' | 'other'> = {
                utilities: 'bill',
                rent: 'bill',
                subscriptions: 'subscription',
                insurance: 'insurance',
                savings: 'savings',
              };
              return categoryMap[category] || 'other';
            };
            
            // Create reminder linked to this expense
            const reminderId = await reminderService.createReminder(
              userId,
              reminderMode,
              {
                title: baseData.title,
                reminderType: categoryToReminderType(baseData.category as string),
                description: baseData.description || undefined,
                amount: baseData.amount,
                currency: baseData.currency,
                dueDate: state.reminderDate,
                frequency: 'one_time',
                reminderDays: [],
                autoRemind: true,
                urgency: 'normal',
                notes: `Linked to ${baseData.type === 'expense' ? 'expense' : 'income'}: ${baseData.title}`,
              }
            );
            
            if (!reminderId) {
              console.warn('Failed to create reminder, but expense was saved');
            }
          } catch (error) {
            console.error('Failed to create reminder:', error);
            // Don't block expense creation if reminder creation fails
          }
        }
        
        // ✅ Save as template if requested
        if (state.saveAsTemplate && userId) {
          try {
            const { templatesService } = await import('../services/facade/templatesService');
            const templateName = state.templateName || state.title;
            
            // Convert recurring pattern to string format
            let recurringPattern: string | undefined;
            if (state.isRecurring) {
              recurringPattern = `${state.recurringFrequency}_${state.recurringInterval}`;
            }
            
            await templatesService.createTemplate({
              type: 'personal_finance',
              userId: userId,
              name: templateName,
              category: state.category as string,
              description: state.description.trim() || undefined,
              amount: amount,
              currency: state.currency,
              transactionType: state.transactionType,
              isRecurring: state.isRecurring,
              recurringPattern: recurringPattern,
            });
          } catch (error) {
            console.error('Failed to save expense template:', error);
            // Don't block expense creation if template save fails
          }
        }
        
        return { id: baseData.id };
      },
      successMeta: ({ state, isEdit }) => {
        const amount = parseFloat(state.amount) || 0;
        const currencySymbol = state.currency === "USD" ? "$" : "₹";
        const isExpense = state.transactionType === "expense";
        return {
          message: isEdit
            ? "Transaction updated"
            : isExpense
            ? "Expense logged!"
            : "Income recorded!",
          subtitle: `${currencySymbol}${amount.toFixed(2)} • ${
            state.title
          }`,
          icon: isExpense ? "trending-down" : "trending-up",
          iconColor: isExpense ? "#F87171" : "#34D399",
        };
      },
      applyTemplate: (actions, template) => {
        if (!template) return;
        if (template.title) {
          actions.updateField("title", template.title);
        }
        if (template.amount) {
          actions.updateField("amount", template.amount.toString());
        }
        if (template.category) {
          actions.updateField("category", template.category);
        }
        if (template.description) {
          actions.updateField("description", template.description);
        }
        if (template.transactionType) {
          actions.updateField("transactionType", template.transactionType);
        }
      },
      initializeFromEntity: (actions, entity) => {
        actions.loadFromExpense(entity);
        actions.goToStep(3);
      },
    };

    const budgetDefinition: FlowDefinition<
      BudgetWizardState,
      BudgetWizardActions,
      Budget,
      BudgetTemplatePrefill
    > = {
      label: "Budget",
      icon: "pie-chart",
      totalSteps: 3,
      stepLabels: ["Amount & Period", "Category & Alerts", "Review & Confirm"],
      useWizard: (initialStep, mode) => useBudgetWizard(initialStep, mode),
      renderStep: (index, props) => {
        const { state, actions, onNext, onBack, onGoToStep, isSaving } = props;
        switch (index) {
          case 0:
            return (
              <BudgetStep1_AmountAndPeriod
                state={state}
                onUpdateField={(field, value) =>
                  actions.updateField(field, value)
                }
                onNext={onNext}
              />
            );
          case 1:
            return (
              <BudgetStep2_CategoryAndDetails
                state={state}
                onUpdateField={(field, value) =>
                  actions.updateField(field, value)
                }
                onBack={onBack}
                onNext={onNext}
              />
            );
          case 2:
            return (
              <BudgetStep3_ReviewAndConfirm
                state={state}
                onCreate={onNext}
                onBack={onBack}
                onEditStep={(step) => onGoToStep(step as WizardStep)}
                isSaving={isSaving}
              />
            );
          default:
            return null;
        }
      },
      validateBeforeSubmit: (state) => {
        const limit = parseFloat(state.limit);
        if (!Number.isFinite(limit) || limit <= 0) {
          return "Please enter a valid budget limit.";
        }
        if (!state.category) {
          return "Please choose a budget category.";
        }
        return null;
      },
      submit: async ({ state, isEdit, entity }) => {
        const userId = requireCurrentUserId();
        const limit = parseFloat(state.limit);
        const alertThreshold = parseFloat(state.alertThreshold) || 80;

        if (!Number.isFinite(limit) || limit <= 0) {
          throw new Error("Please enter a valid budget limit.");
        }

        const payload: Budget = {
          id:
            isEdit && entity
              ? entity.id
              : Date.now().toString(),
          category: state.category,
          limit,
          spent: isEdit && entity ? entity.spent : 0,
          currency: state.currency,
          period: state.period,
          isHomeCountry: state.isHomeCountry,
          userId,
          createdAt: isEdit && entity ? entity.createdAt : new Date(),
          alertThreshold,
          isActive: isEdit && entity ? entity.isActive : true,
        };

        if (isEdit && entity) {
          await updateBudget(entity.id, payload);
          return { id: entity.id };
        }

        await addBudget(payload);
        return { id: payload.id };
      },
      successMeta: ({ state, isEdit }) => {
        const limit = parseFloat(state.limit) || 0;
        const currencySymbol = state.isHomeCountry ? "₹" : "$";
        return {
          message: isEdit ? "Budget updated" : "Budget created",
          subtitle: `${currencySymbol}${limit.toFixed(2)} • ${
            state.period === "daily"
              ? "Daily"
              : state.period === "weekly"
              ? "Weekly"
              : "Monthly"
          } budget`,
          icon: "pie-chart",
          iconColor: "#6366F1",
        };
      },
      applyTemplate: (actions, template) => {
        if (!template) return;
        if (typeof template.limit === "number") {
          actions.updateField("limit", template.limit.toString());
        }
        if (template.period) {
          actions.updateField("period", template.period);
        }
        if (template.category) {
          actions.updateField("category", template.category);
        }
        if (typeof template.alertThreshold === "number") {
          actions.updateField(
            "alertThreshold",
            template.alertThreshold.toString()
          );
        }
        if (template.notes !== undefined) {
          actions.updateField("notes", template.notes);
        }
      },
      initializeFromEntity: (actions, entity) => {
        actions.updateMultiple({
          currentStep: 3,
          completedSteps: new Set([1, 2, 3]),
          limit: entity.limit.toString(),
          period: entity.period,
          category: entity.category as ExpenseCategory,
          alertThreshold: entity.alertThreshold.toString(),
          isHomeCountry: entity.isHomeCountry,
          currency: entity.currency,
        });
        actions.goToStep(3);
      },
    };

    const goalDefinition: FlowDefinition<
      GoalWizardState,
      GoalWizardActions,
      FinancialGoal,
      GoalTemplatePrefill
    > = {
      label: "Goal",
      icon: "flag",
      totalSteps: 3,
      stepLabels: ["Goal Basics", "Category & Priority", "Review & Confirm"],
      useWizard: (initialStep, mode) => useGoalWizard(initialStep, mode),
      renderStep: (index, props) => {
        const { state, actions, onNext, onBack, onGoToStep, isSaving } = props;
        switch (index) {
          case 0:
            return (
              <GoalStep1_AmountAndTimeline
                state={state}
                onUpdateField={(field, value) =>
                  actions.updateField(field, value)
                }
                onNext={onNext}
              />
            );
          case 1:
            return (
              <GoalStep2_CategoryAndPriority
                state={state}
                onUpdateField={(field, value) =>
                  actions.updateField(field, value)
                }
                onBack={onBack}
                onNext={onNext}
              />
            );
          case 2:
            return (
              <GoalStep3_ReviewAndConfirm
                state={state}
                onCreate={onNext}
                onBack={onBack}
                onEditStep={(step) => onGoToStep(step as WizardStep)}
                isSaving={isSaving}
              />
            );
          default:
            return null;
        }
      },
      validateBeforeSubmit: (state) => {
        const targetAmount = parseFloat(state.targetAmount);
        const targetMonths = parseInt(state.targetMonths, 10);
        if (!state.title.trim()) {
          return "Please enter a goal title.";
        }
        if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
          return "Please enter a valid target amount.";
        }
        if (!Number.isFinite(targetMonths) || targetMonths <= 0) {
          return "Please enter a valid timeframe (in months).";
        }
        return null;
      },
      submit: async ({ state, isEdit, entity }) => {
        const userId = requireCurrentUserId();
        const targetAmount = parseFloat(state.targetAmount);
        const targetMonths = parseInt(state.targetMonths, 10);

        if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
          throw new Error("Please enter a valid target amount.");
        }
        if (!Number.isFinite(targetMonths) || targetMonths <= 0) {
          throw new Error("Please enter a valid timeframe (in months).");
        }

        const now = new Date();
        const targetDate = new Date(now);
        targetDate.setMonth(now.getMonth() + targetMonths);

        const payload: FinancialGoal = {
          id:
            isEdit && entity
              ? entity.id
              : Date.now().toString(),
          title: state.title.trim(),
          description: state.description.trim(),
          targetAmount,
          currentAmount: isEdit && entity ? entity.currentAmount : 0,
          category: state.category,
          currency: state.currency,
          targetDate,
          isHomeCountry: state.isHomeCountry,
          userId,
          createdAt: isEdit && entity ? entity.createdAt : new Date(),
          updatedAt: new Date(),
          isCompleted: isEdit && entity ? entity.isCompleted : false,
          isActive: isEdit && entity ? entity.isActive : true,
          priority: state.priority,
          progress: isEdit && entity ? entity.progress : 0,
          status: isEdit && entity ? entity.status : "active",
        };

        if (isEdit && entity) {
          await updateGoal(entity.id, payload);
          return { id: entity.id };
        }

        await addGoal(payload);
        return { id: payload.id };
      },
      successMeta: ({ state, isEdit }) => {
        const targetAmount = parseFloat(state.targetAmount) || 0;
        const currencySymbol = state.isHomeCountry ? "₹" : "$";
        return {
          message: isEdit ? "Goal updated" : "Goal created",
          subtitle: `${currencySymbol}${targetAmount.toFixed(2)} • ${
            state.priority.charAt(0).toUpperCase() +
            state.priority.slice(1)
          } priority`,
          icon: "flag",
          iconColor: "#F59E0B",
        };
      },
      applyTemplate: (actions, template) => {
        if (!template) return;
        if (template.title) {
          actions.updateField("title", template.title);
        }
        if (template.description) {
          actions.updateField("description", template.description);
        }
        if (typeof template.targetAmount === "number") {
          actions.updateField("targetAmount", template.targetAmount.toString());
        }
        if (typeof template.months === "number") {
          actions.updateField("targetMonths", template.months.toString());
        }
        if (template.category) {
          actions.updateField("category", template.category);
        }
        if (template.priority) {
          actions.updateField("priority", template.priority);
        }
      },
      initializeFromEntity: (actions, entity) => {
        const monthsDifference = Math.max(
          1,
          Math.ceil(
            (entity.targetDate.getTime() - Date.now()) /
              (30 * 24 * 60 * 60 * 1000)
          )
        );
        actions.updateMultiple({
          currentStep: 3,
          completedSteps: new Set([1, 2, 3]),
          title: entity.title,
          description: entity.description ?? "",
          targetAmount: entity.targetAmount.toString(),
          targetMonths: monthsDifference.toString(),
          currency: entity.currency,
          category: entity.category,
          priority: entity.priority,
          isHomeCountry: !!entity.isHomeCountry,
        });
        actions.goToStep(3);
      },
    };

    const reminderDefinition: FlowDefinition<
      ReminderWizardState,
      ReminderWizardActions,
      Reminder,
      ReminderTemplatePrefill
    > = {
      label: "Reminder",
      icon: "alarm",
      totalSteps: 3,
      stepLabels: ["Basics", "Schedule", "Review"],
      useWizard: (initialStep, mode) => useReminderWizard(initialStep, mode),
      renderStep: (index, props, context) => {
        const { state, actions, onNext, onBack, onGoToStep, isSaving } = props;
        const currencySymbol =
          context.currencySymbol ??
          (state.currency === "USD" ? "$" : "₹");
        const budgetsForReminder = context.budgets ?? [];
        switch (index) {
          case 0:
            return (
              <ReminderStep1_BasicDetails
                state={state}
                actions={actions}
                onNext={onNext}
                currencySymbol={currencySymbol}
              />
            );
          case 1:
            return (
              <ReminderStep2_Schedule
                state={state}
                actions={actions}
                onNext={onNext}
                onBack={onBack}
              />
            );
          case 2:
            return (
              <ReminderStep3_Review
                state={state}
                actions={actions}
                onSubmit={onNext}
                onBack={onBack}
                isSaving={isSaving}
                budgets={budgetsForReminder}
                currencySymbol={currencySymbol}
                onEditStep={(step) => onGoToStep(step as WizardStep)}
              />
            );
          default:
            return null;
        }
      },
      validateBeforeSubmit: (state) => {
        if (!state.title.trim()) {
          return "Please add a reminder title.";
        }
        if (!state.dueDate) {
          return "Select a due date.";
        }
        if (state.frequency === "custom") {
          const custom = state.customIntervalDays
            ? parseInt(state.customIntervalDays, 10)
            : NaN;
          if (!Number.isFinite(custom) || custom <= 0) {
            return "Enter a valid custom interval.";
          }
        }
        if (!state.reminderDays.length) {
          return "Pick at least one reminder offset.";
        }
        if (state.amount) {
          const parsedAmount = parseFloat(state.amount);
          if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
            return "Enter a valid amount.";
          }
        }
        return null;
      },
      submit: async ({ state, isEdit, entity, selectedMode }) => {
        const userId = requireCurrentUserId();
        const reminderMode: ReminderMode = selectedMode;
        const amount =
          state.amount && state.amount.length
            ? parseFloat(state.amount)
            : undefined;
        if (state.amount && (amount === undefined || amount < 0 || Number.isNaN(amount))) {
          throw new Error("Enter a valid reminder amount.");
        }
        const customInterval =
          state.frequency === "custom" && state.customIntervalDays
            ? parseInt(state.customIntervalDays, 10)
            : undefined;
        const basePayload = {
          title: state.title.trim(),
          reminderType: state.reminderType,
          description: state.description.trim() || undefined,
          amount,
          currency: state.currency,
          merchant: state.merchant.trim() || undefined,
          dueDate: state.dueDate,
          frequency: state.frequency,
          customIntervalDays: customInterval,
          reminderDays: [...state.reminderDays],
          autopayEnabled: state.autopayEnabled,
          isActive: state.isActive,
          notes: state.notes.trim() || undefined,
          linkedBudgetId: state.linkedBudgetId,
          linkedBudgetName: state.linkedBudgetName,
        };

        if (isEdit && entity) {
          const nextDueDate = calculateNextReminderDueDate(
            state.frequency === "one_time"
              ? state.dueDate
              : entity.nextDueDate ?? state.dueDate,
            state.frequency,
            customInterval
          );
          const reminderService = await loadReminderService();
          await reminderService.updateReminder(entity.id, {
            ...basePayload,
            nextDueDate,
            mode: reminderMode,
          });
          return { id: entity.id };
        }

        const reminderService = await loadReminderService();
        const reminderId = await reminderService.createReminder(
          userId,
          reminderMode,
          basePayload
        );

        if (!reminderId) {
          throw new Error("Unable to save reminder right now. Please retry.");
        }

        // ✅ Save as template if requested
        if (state.saveAsTemplate && userId) {
          try {
            const { templatesService } = await import('../services/facade/templatesService');
            const templateName = state.templateName || state.title;
            
            await templatesService.createTemplate({
              type: 'reminder',
              userId: userId,
              name: templateName,
              description: state.description.trim() || undefined,
              reminderType: state.reminderType,
              amount: amount,
              currency: state.currency,
              merchant: state.merchant.trim() || undefined,
              frequency: state.frequency,
              customIntervalDays: customInterval,
              reminderDays: [...state.reminderDays],
              autopayEnabled: state.autopayEnabled,
              linkedBudgetId: state.linkedBudgetId,
            });
          } catch (error) {
            console.error('Failed to save reminder template:', error);
            // Don't block reminder creation if template save fails
          }
        }

        return { id: reminderId };
      },
      successMeta: ({ state, isEdit }) => {
        const dueDateLabel = state.dueDate.toLocaleDateString();
        return {
          message: isEdit ? "Reminder updated" : "Reminder created",
          subtitle: `${state.title} • ${dueDateLabel}`,
          icon: "alarm",
          iconColor: "#60A5FA",
        };
      },
      applyTemplate: (actions, template) => {
        if (!template) return;
        if (template.title) {
          actions.updateField("title", template.title);
        }
        if (template.description) {
          actions.updateField("description", template.description);
        }
        if (typeof template.amount === "number") {
          actions.updateField("amount", template.amount.toString());
        }
        if (template.merchant) {
          actions.updateField("merchant", template.merchant);
        }
        if (template.reminderType) {
          actions.updateField("reminderType", template.reminderType);
        }
        if (template.frequency) {
          actions.updateField("frequency", template.frequency);
        }
        if (Array.isArray(template.reminderDays) && template.reminderDays.length) {
          actions.updateMultiple({ reminderDays: [...template.reminderDays] });
        }
        if (typeof template.autopayEnabled === "boolean") {
          actions.updateField("autopayEnabled", template.autopayEnabled);
        }
        if (template.linkedBudgetId) {
          actions.updateMultiple({
            linkedBudgetId: template.linkedBudgetId,
            linkedBudgetName: template.linkedBudgetName,
          });
        }
      },
      initializeFromEntity: (actions, entity) => {
        actions.loadFromReminder(entity);
        actions.goToStep(3);
      },
    };

    return {
      transaction: transactionDefinition,
      budget: budgetDefinition,
      goal: goalDefinition,
      reminder: reminderDefinition,
    } as const;
  }, [
    addBudget,
    addGoal,
    addPersonalExpense,
    updateBudget,
    updateGoal,
    updatePersonalExpense,
    config.mode,
  ]);

  const resolveModeForFlow = useCallback(
    (flow: FlowType): "local" | "home" => {
      if (config.mode === "edit" && config.flow === flow) {
        const entity: any = config.entity;
        if (entity) {
          if (typeof entity.isHomeCountry === "boolean") {
            return entity.isHomeCountry ? "home" : "local";
          }
          if (typeof entity.mode === "string") {
            if (entity.mode === "home" || entity.mode === "local") {
              return entity.mode;
            }
          }
        }
      } else if (config.mode === "create" && config.flow === flow) {
        if ("selectedMode" in config && config.selectedMode) {
          return config.selectedMode;
        }
      }
      return selectedMode;
    },
    [config, selectedMode]
  );

  const transactionInitialType: TransactionType =
    config.flow === "transaction" && config.mode === "create"
      ? config.initialType ?? "expense"
      : "expense";

  const [transactionState, transactionActions] = usePersonalFinanceWizard(
    1,
    transactionInitialType,
    resolveModeForFlow("transaction")
  );
  const [budgetState, budgetActions] = useBudgetWizard(
    1,
    resolveModeForFlow("budget")
  );
  const [goalState, goalActions] = useGoalWizard(
    1,
    resolveModeForFlow("goal")
  );
  const [reminderState, reminderActions] = useReminderWizard(
    1,
    resolveModeForFlow("reminder")
  );

  const flowInstances: Record<
    FlowType,
    FlowInstance<any, any>
  > = {
    transaction: { state: transactionState, actions: transactionActions },
    budget: { state: budgetState, actions: budgetActions },
    goal: { state: goalState, actions: goalActions },
    reminder: { state: reminderState, actions: reminderActions },
  };

  const activeDefinition = flowRegistry[
    activeFlow
  ] as FlowDefinition<any, any, any, any>;
  const { state, actions } = flowInstances[activeFlow];

  const templateAppliedRef = useRef<Record<FlowType, boolean>>({
    transaction: false,
    budget: false,
    goal: false,
    reminder: false,
  });
  const initializedRef = useRef<Record<FlowType, boolean>>({
    transaction: false,
    budget: false,
    goal: false,
    reminder: false,
  });

  useEffect(() => {
    if (visible) {
      setActiveFlow(config.flow);
    }
  }, [visible, config.flow]);

  const previousConfigRef = useRef<FinanceWizardConfig | null>(null);
  useEffect(() => {
    const previous = previousConfigRef.current;
    const flowChanged = !previous || previous.flow !== config.flow;
    const modeChanged = !previous || previous.mode !== config.mode;

    let templateChanged = false;
    if (config.mode === "create") {
      const prevTemplate =
        previous && previous.mode === "create" ? previous.template ?? {} : {};
      const currentTemplate = config.template ?? {};
      templateChanged =
        JSON.stringify(prevTemplate) !== JSON.stringify(currentTemplate);
    }

    let entityChanged = false;
    if (config.mode === "edit") {
      const prevEntityId =
        previous && previous.mode === "edit"
          ? (previous.entity as any)?.id ?? null
          : null;
      const currentEntityId = (config.entity as any)?.id ?? null;
      entityChanged = prevEntityId !== currentEntityId;
    }

    if (flowChanged || modeChanged || templateChanged || entityChanged) {
      templateAppliedRef.current = {
        transaction: false,
        budget: false,
        goal: false,
        reminder: false,
      };
      initializedRef.current = {
        transaction: false,
        budget: false,
        goal: false,
        reminder: false,
      };
    }

    previousConfigRef.current = config;
  }, [config]);

  useEffect(() => {
    if (!visible) {
      return;
    }

    const definition = flowRegistry[config.flow];
    const flowActions =
      config.flow === "transaction"
        ? transactionActions
        : config.flow === "budget"
        ? budgetActions
        : config.flow === "goal"
        ? goalActions
        : reminderActions;

    if (!definition) {
      return;
    }

    if (config.mode === "edit") {
      if (
        definition.initializeFromEntity &&
        !initializedRef.current[config.flow]
      ) {
        // Initialization behavior is flow-specific; use a weakly-typed call
        // here to avoid forcing an artificial intersection of all action types.
        (definition.initializeFromEntity as
          | ((actions: any, entity: any) => void)
          | undefined)?.(flowActions, (config as any).entity);
        initializedRef.current[config.flow] = true;
        templateAppliedRef.current[config.flow] = true;
      }
    } else if (
      config.mode === "create" &&
      config.template &&
      definition.applyTemplate &&
      !templateAppliedRef.current[config.flow]
    ) {
      // Template shapes differ per-flow; use a flow-aware, weakly-typed call
      // here to avoid brittle union typing while still routing to the right
      // wizard actions.
      (definition.applyTemplate as
        | ((actions: any, template: any) => void)
        | undefined)?.(flowActions, config.template);
      templateAppliedRef.current[config.flow] = true;
    }
  }, [
    visible,
    config,
    flowRegistry,
    transactionActions,
    budgetActions,
    goalActions,
    reminderActions,
  ]);

  useEffect(() => {
    if (!visible || config.mode === "edit") {
      return;
    }
    const mode = resolveModeForFlow("transaction");
    const expectedCurrency = mode === "home" ? "INR" : "USD";
    const expectedHome = mode === "home";

    if (
      transactionState.selectedMode !== mode ||
      transactionState.currency !== expectedCurrency ||
      transactionState.isHomeCountry !== expectedHome
    ) {
      transactionActions.updateMultiple({
        selectedMode: mode,
        isHomeCountry: expectedHome,
        currency: expectedCurrency,
      });
    }

    if (
      budgetState.currency !== expectedCurrency ||
      budgetState.isHomeCountry !== expectedHome
    ) {
      budgetActions.updateMultiple({
        isHomeCountry: expectedHome,
        currency: expectedCurrency,
      });
    }

    if (
      goalState.currency !== expectedCurrency ||
      goalState.isHomeCountry !== expectedHome
    ) {
      goalActions.updateMultiple({
        isHomeCountry: expectedHome,
        currency: expectedCurrency,
      });
    }

    if (
      reminderState.currency !== expectedCurrency ||
      reminderState.isHomeCountry !== expectedHome ||
      reminderState.selectedMode !== mode
    ) {
      reminderActions.updateMultiple({
        currency: expectedCurrency,
        isHomeCountry: expectedHome,
        selectedMode: mode,
      });
    }
  }, [
    visible,
    config.mode,
    resolveModeForFlow,
    transactionActions,
    transactionState.selectedMode,
    transactionState.currency,
    transactionState.isHomeCountry,
    budgetActions,
    budgetState.currency,
    budgetState.isHomeCountry,
    goalActions,
    goalState.currency,
    goalState.isHomeCountry,
    reminderActions,
    reminderState.currency,
    reminderState.isHomeCountry,
    reminderState.selectedMode,
  ]);

  useEffect(() => {
    if (
      !visible ||
      config.flow !== "transaction" ||
      config.mode !== "create"
    ) {
      return;
    }
    if (transactionState.transactionType !== transactionInitialType) {
      transactionActions.updateField(
        "transactionType",
        transactionInitialType
      );
    }
  }, [
    visible,
    config.flow,
    config.mode,
    transactionInitialType,
    transactionState.transactionType,
    transactionActions,
  ]);

  useEffect(() => {
    if (!visible) {
      setIsSubmitting(false);
      setSuccessMeta(null);
      templateAppliedRef.current = {
        transaction: false,
        budget: false,
        goal: false,
        reminder: false,
      };
      initializedRef.current = {
        transaction: false,
        budget: false,
        goal: false,
        reminder: false,
      };
    }
  }, [visible]);

  const allowFlowSwitch = config.mode === "create";

  // ✅ Check for unsaved changes across all wizard states
  // Note: Wizard states are defined later in the component, so we'll check them in handleClose

  const handleClose = useCallback(() => {
    // Check for unsaved changes based on current flow
    let hasUnsavedChanges = false;
    
    switch (activeFlow) {
      case "transaction":
        hasUnsavedChanges = (
          transactionState.title.trim().length > 0 ||
          transactionState.amount.trim().length > 0 ||
          transactionState.description.trim().length > 0 ||
          transactionState.category !== "other"
        );
        break;
      case "budget":
        hasUnsavedChanges = (
          (budgetState.limit ?? "").toString().trim().length > 0 ||
          budgetState.category !== "other" ||
          budgetState.period !== "monthly"
        );
        break;
      case "goal":
        hasUnsavedChanges = (
          goalState.title.trim().length > 0 ||
          (goalState.targetAmount ?? "").toString().trim().length > 0 ||
          goalState.description.trim().length > 0
        );
        break;
      case "reminder":
        hasUnsavedChanges = (
          reminderState.title.trim().length > 0 ||
          (reminderState.amount ?? "").toString().trim().length > 0 ||
          reminderState.description.trim().length > 0
        );
        break;
    }

    if (hasUnsavedChanges && !isSubmitting) {
      Alert.alert(
        'Discard changes?',
        'You have unsaved changes. Are you sure you want to leave?',
        [
          {
            text: "Keep Editing",
            style: 'cancel',
            onPress: () => {},
          },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              transactionActions.reset();
              budgetActions.reset();
              goalActions.reset();
              reminderActions.reset(resolveModeForFlow("reminder"));
              setIsSubmitting(false);
              setSuccessMeta(null);
              templateAppliedRef.current = {
                transaction: false,
                budget: false,
                goal: false,
                reminder: false,
              };
              initializedRef.current = {
                transaction: false,
                budget: false,
                goal: false,
                reminder: false,
              };
              onClose();
            },
          },
        ]
      );
    } else {
      transactionActions.reset();
      budgetActions.reset();
      goalActions.reset();
      reminderActions.reset(resolveModeForFlow("reminder"));
      setIsSubmitting(false);
      setSuccessMeta(null);
      templateAppliedRef.current = {
        transaction: false,
        budget: false,
        goal: false,
        reminder: false,
      };
      initializedRef.current = {
        transaction: false,
        budget: false,
        goal: false,
        reminder: false,
      };
      onClose();
    }
  }, [
    activeFlow,
    transactionState,
    budgetState,
    goalState,
    reminderState,
    isSubmitting,
    transactionActions,
    budgetActions,
    goalActions,
    reminderActions,
    resolveModeForFlow,
    onClose,
  ]);

  const handleSubmit = useCallback(async () => {
    if (isSubmitting) {
      return;
    }
    const validationMessage = activeDefinition.validateBeforeSubmit
      ? activeDefinition.validateBeforeSubmit(state)
      : null;
    if (validationMessage) {
      showBanner({ type: "error", message: validationMessage });
      return;
    }
    try {
      setIsSubmitting(true);
      const submitResult = await activeDefinition.submit({
        state,
        actions,
        selectedMode: resolveModeForFlow(activeFlow),
        isEdit: config.mode === "edit",
        entity:
          config.mode === "edit" && config.flow === activeFlow
            ? config.entity
            : undefined,
      });

      const meta = activeDefinition.successMeta({
        state,
        actions,
        selectedMode: resolveModeForFlow(activeFlow),
        isEdit: config.mode === "edit",
        entity:
          config.mode === "edit" && config.flow === activeFlow
            ? config.entity
            : undefined,
      });
      setSuccessMeta(meta);

      if (onCompleted) {
        onCompleted({
          flow: activeFlow,
          isEdit: config.mode === "edit",
          entityId:
            (config.mode === "edit" &&
              config.flow === activeFlow &&
              config.entity.id) ||
            (submitResult && "id" in submitResult ? submitResult.id : undefined),
        });
      }
    } catch (error) {
      console.error("[FinanceWizard] Submit failed", error);
      setIsSubmitting(false);
      const message =
        error instanceof Error ? error.message : "Failed to save. Please retry.";
      showBanner({ type: "error", message });
    }
  }, [
    actions,
    activeDefinition,
    activeFlow,
    config,
    isSubmitting,
    onCompleted,
    resolveModeForFlow,
    showBanner,
    state,
  ]);

  const onFlowSegmentPress = useCallback(
    (flow: FlowType) => {
      if (!allowFlowSwitch) return;
      setActiveFlow(flow);
    },
    [allowFlowSwitch]
  );

  const renderStep = () => {
    const index = (state.currentStep ?? 1) - 1;
    const modeForFlow = resolveModeForFlow(activeFlow);
    const currentCurrency =
      typeof (state as any).currency === "string"
        ? (state as any).currency
        : modeForFlow === "home"
        ? "INR"
        : "USD";
    const currencySymbol =
      currentCurrency === "USD"
        ? "$"
        : currentCurrency === "INR"
        ? "₹"
        : modeForFlow === "home"
        ? "₹"
        : "$";

    const budgetsForReminder =
      activeFlow === "reminder"
        ? budgets.filter((budget) => {
            if (currentUserId && budget.userId !== currentUserId) {
              return false;
            }
            return budget.isHomeCountry === (modeForFlow === "home");
          })
        : undefined;

    return activeDefinition.renderStep(
      index,
      {
        state,
        actions,
        onNext:
          state.currentStep === activeDefinition.totalSteps
            ? handleSubmit
            : actions.nextStep,
        onBack:
          state.currentStep === 1 ? handleClose : actions.previousStep,
        onGoToStep: actions.goToStep,
        isSaving: isSubmitting,
        isEditing: config.mode === "edit",
      },
      {
        selectedMode: modeForFlow,
        budgets: budgetsForReminder,
        currencySymbol,
      }
    );
  };

  const flowSegments: Array<{ key: FlowType; label: string; icon: keyof typeof Ionicons.glyphMap }> =
    [
      {
        key: "transaction",
        label: "Transaction",
        icon: "swap-vertical",
      },
      {
        key: "budget",
        label: "Budget",
        icon: "pie-chart",
      },
      {
        key: "goal",
        label: "Goal",
        icon: "flag",
      },
      {
        key: "reminder",
        label: "Reminder",
        icon: "alarm",
      },
    ];

  const currentStepLabel =
    activeDefinition.stepLabels[(state.currentStep ?? 1) - 1] ?? "";

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.select({ ios: "padding", android: undefined })}
        style={styles.flex}
      >
        <View
          style={[
            styles.container,
            {
              paddingTop: top + 16,
              paddingBottom: bottom > 20 ? bottom : bottom + 16,
              backgroundColor: colors.background,
            },
          ]}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Finance Builder
            </Text>
            <Pressable onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.segmentContainer}>
            {flowSegments.map((segment) => {
              const isActive = segment.key === activeFlow;
              const disabled =
                !allowFlowSwitch && segment.key !== config.flow;
              const inactiveBackground =
                colors.surfaceVariant || "rgba(0,0,0,0.05)";
              return (
                <Pressable
                  key={segment.key}
                  onPress={() => onFlowSegmentPress(segment.key)}
                  disabled={disabled}
                  style={[
                    styles.segment,
                    {
                      backgroundColor: isActive
                        ? colors.primary
                        : inactiveBackground,
                      opacity: disabled ? 0.45 : 1,
                      borderColor: isActive
                        ? colors.primary
                        : inactiveBackground,
                    },
                  ]}
                >
                  <Ionicons
                    name={segment.icon}
                    size={16}
                    color={isActive ? "#FFF" : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.segmentLabel,
                      {
                        color: isActive ? "#FFF" : colors.textPrimary,
                      },
                    ]}
                  >
                    {segment.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ProgressIndicator
            currentStep={state.currentStep ?? 1}
            totalSteps={activeDefinition.totalSteps}
            stepLabels={activeDefinition.stepLabels}
            completedSteps={state.completedSteps ?? new Set()}
            onStepPress={(step) => {
              if (step === (state.currentStep ?? 1)) {
                return;
              }
              if (step < (state.currentStep ?? 1)) {
                actions.goToStep(step as WizardStep);
              }
            }}
            allowJumpToCompleted
          />

          <Text
            style={[
              styles.stepTitle,
              { color: colors.textSecondary },
            ]}
          >
            {currentStepLabel}
          </Text>

          <View style={styles.content}>{renderStep()}</View>
        </View>
      </KeyboardAvoidingView>

      {successMeta && (
        <SuccessAnimation
          message={successMeta.message}
          subtitle={successMeta.subtitle}
          icon={successMeta.icon}
          iconColor={successMeta.iconColor}
          onComplete={handleClose}
          showConfetti={config.mode !== "edit"}
        />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
  },
  closeButton: {
    padding: 8,
    borderRadius: 999,
  },
  segmentContainer: {
    flexDirection: "row",
    gap: 8,
    marginTop: 16,
    marginBottom: 8,
  },
  segment: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  segmentLabel: {
    fontSize: 14,
    fontWeight: "600",
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginHorizontal: 8,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  content: {
    flex: 1,
  },
});

export default FinanceWizardModal;
export type { FinanceWizardModalProps };

