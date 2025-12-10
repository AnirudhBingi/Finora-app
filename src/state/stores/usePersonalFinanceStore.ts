/**
 * @fileoverview Personal Finance Store
 * 
 * Manages personal expenses, budgets, and financial goals.
 * Extracted from useExpenseStore.ts for modularity.
 * 
 * @module usePersonalFinanceStore
 * @version 2.0.0
 */

import { create } from "zustand";
import { PersonalExpense, Budget, FinancialGoal } from "../../types";
import { useAuthStore } from "../useAuthStore";
import { useUIStore } from "../useUIStore";
import { listenerManager } from "../managers/ListenerManager";
// ✅ Lazy-loaded: advancedFeaturesService (886 modules) - only used in invalidateFinancialInsights
import { markActionComplete as markOnboardingActionComplete } from "../../utils/onboardingState";
import { loadCacheFirst, getCacheKey, saveToCache } from "../../utils/localCache";
import { loadNotificationService } from "../../utils/lazyServices";
// Note: CloudFinancialInsightsService is a stub (disabled) - kept for backward compatibility only
// All analytics are now calculated client-side in EnhancedFinancialInsightsService

// ✅ Lazy-loaded: personalFinanceService (large bundle) - only loads when Personal screen is accessed
let personalFinanceServiceCache: typeof import("../../services/facade/personalFinanceService").personalFinanceService | null = null;

async function getPersonalFinanceService() {
  if (personalFinanceServiceCache) {
    return personalFinanceServiceCache;
  }
  const module = await import("../../services/facade/personalFinanceService");
  personalFinanceServiceCache = module.personalFinanceService;
  return personalFinanceServiceCache;
}

const coerceDate = (value: unknown): Date | undefined => {
  if (!value) {
    return undefined;
  }
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === "object" && value !== null && "toDate" in value && typeof (value as any).toDate === "function") {
    try {
      const coerced = (value as any).toDate();
      return coerced instanceof Date && !isNaN(coerced.getTime()) ? coerced : undefined;
    } catch {
      return undefined;
    }
  }
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    if (!isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return undefined;
};

const toFiniteNumber = (value: unknown, fallback = 0): number => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toNumberOrUndefined = (value: unknown): number | undefined => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const asBudgetPeriod = (value: any): Budget["period"] => {
  const valid: Budget["period"][] = ["daily", "weekly", "monthly"];
  return valid.includes(value) ? value : "monthly";
};

const asGoalPriority = (value: any): FinancialGoal["priority"] => {
  const valid: FinancialGoal["priority"][] = ["low", "medium", "high"];
  return valid.includes(value) ? value : "medium";
};

const asGoalStatus = (value: any): FinancialGoal["status"] => {
  const valid: FinancialGoal["status"][] = ["active", "completed", "paused", "cancelled"];
  return valid.includes(value) ? value : "active";
};

const asRecurringStatus = (value: any): PersonalExpense["recurringStatus"] | undefined => {
  const valid: Array<NonNullable<PersonalExpense["recurringStatus"]>> = ["active", "paused", "ended"];
  return valid.includes(value) ? value : undefined;
};

const advanceRecurringDate = (
  pattern?: PersonalExpense["recurringPattern"],
  fromDate?: Date
): Date | undefined => {
  if (!pattern) return undefined;
  const interval = pattern.interval || 1;
  const base =
    fromDate ??
    pattern.nextDueDate ??
    pattern.anchorDate ??
    pattern.startDate ??
    new Date();
  const next = new Date(base.getTime());
  switch (pattern.frequency) {
    case "daily":
      next.setDate(next.getDate() + interval);
      break;
    case "weekly":
      next.setDate(next.getDate() + interval * 7);
      break;
    case "yearly":
      next.setFullYear(next.getFullYear() + interval);
      break;
    case "monthly":
    default:
      next.setMonth(next.getMonth() + interval);
      break;
  }
  if (pattern.endDate && next > pattern.endDate) {
    return undefined;
  }
  return next;
};

const normalizePersonalExpense = (expense: any): PersonalExpense => {
  const recurringPattern = expense?.recurringPattern
    ? {
        ...expense.recurringPattern,
        endDate: coerceDate(expense.recurringPattern.endDate),
        nextDueDate: coerceDate(expense.recurringPattern.nextDueDate),
        startDate: coerceDate(expense.recurringPattern.startDate),
        anchorDate: coerceDate(expense.recurringPattern.anchorDate),
      }
    : undefined;

  return {
    id: String(expense?.id ?? Date.now().toString()),
    title: String(expense?.title ?? "Untitled"),
    amount: toFiniteNumber(expense?.amount, 0),
    currency: String(expense?.currency ?? "USD"),
    category: expense?.category ?? "other",
    type: expense?.type === "income" ? "income" : "expense",
    date: coerceDate(expense?.date) ?? new Date(),
    description: expense?.description,
    isHomeCountry: Boolean(expense?.isHomeCountry),
    userId: String(expense?.userId ?? ""),
    createdAt: coerceDate(expense?.createdAt) ?? new Date(),
    lockedExchangeRate: toNumberOrUndefined(expense?.lockedExchangeRate),
    isRecurring: Boolean(expense?.isRecurring),
    recurringPattern,
    recurringStatus: asRecurringStatus(expense?.recurringStatus) ?? (expense?.isRecurring ? 'active' : undefined),
    recurringParentId: expense?.recurringParentId ? String(expense.recurringParentId) : undefined,
    metadata: expense?.metadata ? { ...expense.metadata } : undefined,
  };
};

const normalizeBudget = (budget: any): Budget => ({
  id: String(budget?.id ?? Date.now().toString()),
  category: String(budget?.category ?? "general"),
  limit: toFiniteNumber(budget?.limit, 0),
  spent: toFiniteNumber(budget?.spent, 0),
  currency: String(budget?.currency ?? "USD"),
  period: asBudgetPeriod(budget?.period),
  isHomeCountry: Boolean(budget?.isHomeCountry),
  userId: String(budget?.userId ?? ""),
  createdAt: coerceDate(budget?.createdAt) ?? new Date(),
  alertThreshold: toFiniteNumber(budget?.alertThreshold, 80),
  isActive: budget?.isActive !== undefined ? Boolean(budget.isActive) : true,
});

const normalizeGoal = (goal: any): FinancialGoal => ({
  id: String(goal?.id ?? Date.now().toString()),
  title: String(goal?.title ?? "Untitled Goal"),
  description: goal?.description ? String(goal.description) : undefined,
  targetAmount: toFiniteNumber(goal?.targetAmount, 0),
  currentAmount: toFiniteNumber(goal?.currentAmount, 0),
  currency: String(goal?.currency ?? "USD"),
  category: String(goal?.category ?? "general"),
  targetDate: coerceDate(goal?.targetDate) ?? new Date(),
  isHomeCountry: goal?.isHomeCountry !== undefined ? Boolean(goal.isHomeCountry) : undefined,
  userId: String(goal?.userId ?? ""),
  createdAt: coerceDate(goal?.createdAt) ?? new Date(),
  updatedAt: coerceDate(goal?.updatedAt) ?? new Date(),
  isCompleted: goal?.isCompleted !== undefined ? Boolean(goal.isCompleted) : undefined,
  isActive: goal?.isActive !== undefined ? Boolean(goal.isActive) : true,
  priority: asGoalPriority(goal?.priority),
  progress: toFiniteNumber(goal?.progress, 0),
  status: asGoalStatus(goal?.status),
});

const buildPersonalExpensesKey = (userId: string) => `personal-expenses:${userId}`;
const buildBudgetsKey = (userId: string) => `budgets:${userId}`;
const buildGoalsKey = (userId: string) => `financial-goals:${userId}`;

const invalidateFinancialInsights = async (userId: string, reason: string) => {
  if (!userId) {
    return;
  }
  try {
    const personalFinanceService = await getPersonalFinanceService();
    await personalFinanceService.automation.invalidateOnBudgetOrGoalChange(userId);
    const { devConsole } = require('../../utils/consoleCleanup');
    devConsole.log('[PersonalFinanceStore] 🔄 invalidated analytics and insights caches', { userId, reason });
  } catch (error) {
    const { devConsole } = require('../../utils/consoleCleanup');
    devConsole.warn('⚠️ Failed to invalidate financial insights cache:', error);
    // Fallback to at least invalidate insights cache
    try {
      // ✅ Lazy-load advancedFeaturesService (886 modules) - only loaded when fallback is needed
      const { advancedFeaturesService } = await import('../../services/facade/advancedFeaturesService');
      advancedFeaturesService.analytics.cache.insights.invalidateUser(userId);
      // Note: CloudFinancialInsightsService is a stub (disabled) - no need to invalidate
    } catch (fallbackError) {
      devConsole.warn('⚠️ Fallback cache invalidation also failed:', fallbackError);
    }
  }
};

interface PersonalFinanceState {
  personalExpenses: PersonalExpense[];
  budgets: Budget[];
  financialGoals: FinancialGoal[];
  loading: boolean;
  personalExpensesHydrated: boolean;
  budgetsHydrated: boolean;
  goalsHydrated: boolean;
  personalExpensesLoadingFromFirebase: boolean;
  budgetsLoadingFromFirebase: boolean;
  personalExpensesLastDoc: any | null;
  personalExpensesHasMore: boolean;

  // Personal Expenses
  addPersonalExpense: (expense: PersonalExpense) => Promise<void>;
  updatePersonalExpense: (expenseId: string, updates: Partial<PersonalExpense>) => Promise<void>;
  deletePersonalExpense: (expenseId: string) => Promise<void>;
  loadPersonalExpensesFromFirebase: (userId: string) => Promise<void>;
  loadMorePersonalExpenses: (userId: string) => Promise<void>;
  pauseRecurringExpense: (expenseId: string) => Promise<void>;
  resumeRecurringExpense: (expenseId: string) => Promise<void>;
  skipNextRecurringExpense: (expenseId: string) => Promise<void>;
  processRecurringNow: () => Promise<void>;

  // Budgets
  addBudget: (budget: Budget) => Promise<void>;
  updateBudget: (budgetId: string, updates: Partial<Budget>) => Promise<void>;
  deleteBudget: (budgetId: string) => Promise<void>;
  loadBudgetsFromFirebase: (userId: string) => Promise<void>;

  // Goals
  addGoal: (goal: FinancialGoal) => Promise<void>;
  updateGoal: (goalId: string, updates: Partial<FinancialGoal>) => Promise<void>;
  deleteGoal: (goalId: string) => Promise<void>;
  addProgressToGoal: (goalId: string, amount: number) => void;

  // Getters
  getPersonalBalance: (userId: string) => number;
  getPersonalExpensesSummary: (userId: string) => {
    totalIncome: number;
    totalExpenses: number;
    balance: number;
    transactionCount: number;
  };

  // Subscriptions
  subscribeToPersonalExpenses: (userId: string) => Promise<() => void>;
  subscribeToBudgets: (userId: string) => Promise<() => void>;
  subscribeToGoals: (userId: string) => Promise<() => void>;

  // Hydration helpers
  getHydrationStatus: () => {
    personalExpensesHydrated: boolean;
    budgetsHydrated: boolean;
    goalsHydrated: boolean;
  };
  isFullyHydrated: () => boolean;
}

const calculatePersonalBalance = (personalExpenses: PersonalExpense[], userId: string): number => {
  let balance = 0;
  personalExpenses.forEach((expense) => {
    if (expense.userId === userId) {
      if (expense.type === 'income') {
        balance += expense.amount;
      } else if (expense.type === 'expense') {
        balance -= expense.amount;
      }
    }
  });
  return balance;
};

const getPersonalExpensesSummary = (personalExpenses: PersonalExpense[], userId: string) => {
  const userExpenses = personalExpenses.filter(expense => expense.userId === userId);
  
  const totalIncome = userExpenses
    .filter(expense => expense.type === 'income')
    .reduce((sum, expense) => sum + expense.amount, 0);
    
  const totalExpenses = userExpenses
    .filter(expense => expense.type === 'expense')
    .reduce((sum, expense) => sum + expense.amount, 0);
    
  const balance = totalIncome - totalExpenses;
  
  return {
    totalIncome,
    totalExpenses,
    balance,
    transactionCount: userExpenses.length
  };
};

export const usePersonalFinanceStore = create<PersonalFinanceState>((set, get) => {
  let suppressRecurringAutomation = false;
  let recurringProcessPromise: Promise<void> | null = null;

  const runWithAutomationSuppressed = async <T>(fn: () => Promise<T>) => {
    if (suppressRecurringAutomation) {
      return fn();
    }
    suppressRecurringAutomation = true;
    try {
      return await fn();
    } finally {
      suppressRecurringAutomation = false;
    }
  };

  const scheduleRecurringProcessing = async (force = false): Promise<void> => {
    if (suppressRecurringAutomation && !force) {
      return;
    }
    if (recurringProcessPromise) {
      return recurringProcessPromise;
    }
    const userId = useAuthStore.getState().currentUser?.id;
    if (!userId) {
      return;
    }
    if (!force && !get().personalExpenses.some((expense) => expense.isRecurring)) {
      return;
    }
    const personalFinanceService = await getPersonalFinanceService();
    recurringProcessPromise = personalFinanceService
      .processRecurringTransactions(userId, get().personalExpenses, {
        addPersonalExpense: (expense) =>
          runWithAutomationSuppressed(() => get().addPersonalExpense(expense)),
        updatePersonalExpense: (expenseId, updates) =>
          runWithAutomationSuppressed(() => get().updatePersonalExpense(expenseId, updates)),
        notifyRecurringRun: async ({ source, generatedExpense, dueDate }) => {
          const { showBanner } = useUIStore.getState();
          showBanner?.({
            type: source.type === "income" ? "success" : "info",
            message: `${generatedExpense.title} ${
              source.type === "income" ? "recorded" : "logged"
            } automatically for ${dueDate.toLocaleDateString()}`,
          });
          try {
            const notificationService = await loadNotificationService();
            await notificationService.sendBillPaidNotification(
              userId,
              generatedExpense.title,
              generatedExpense.amount
            );
          } catch (error) {
            console.warn("⚠️ Failed to send recurring notification:", error);
          }
        },
      })
      .then(() => {
        // Convert number return to void
        return undefined;
      })
      .catch((error) => {
        console.warn("⚠️ Recurring automation failed:", error);
      })
      .finally(() => {
        recurringProcessPromise = null;
      }) as Promise<void>;
    return recurringProcessPromise;
  };

  return {
  personalExpenses: [],
  budgets: [],
  financialGoals: [],
  loading: false,
  personalExpensesHydrated: false,
  budgetsHydrated: false,
  goalsHydrated: false,
  personalExpensesLoadingFromFirebase: false,
  budgetsLoadingFromFirebase: false,
  personalExpensesLastDoc: null,
  personalExpensesHasMore: false,

  addPersonalExpense: async (expense) => {
    // ✅ SECURITY: Use getCurrentUserId() helper for consistent, secure user ID retrieval
    const authUtils = require('../../utils/authUtils');
    const currentUserId = authUtils.getCurrentUserId();
    
    if (!currentUserId) {
      throw new Error("Authentication required - cannot add personal expense without authenticated user");
    }

    // ✅ SECURITY: Ensure expense.userId matches authenticated user (prevent data breach)
    if (expense.userId && expense.userId !== currentUserId) {
      console.error('❌ SECURITY: Attempted to add expense for different user!', {
        expenseUserId: expense.userId,
        authenticatedUserId: currentUserId
      });
      throw new Error("Security violation: Cannot add expense for another user");
    }

    const ensured = {
      ...expense,
      id: Date.now().toString(),
      createdAt: new Date(),
      date: expense.date || new Date(),
      userId: currentUserId, // ✅ SECURITY: Always use authenticated user ID
    };

    set((state) => ({ 
      personalExpenses: [...state.personalExpenses, ensured], 
      loading: true,
      personalExpensesHydrated: true,
    }));

    try {
      const personalFinanceService = await getPersonalFinanceService();
      const firebaseId = await personalFinanceService.createPersonalExpense(ensured);
      
      set((state) => ({
        personalExpenses: state.personalExpenses.map((e) => (e.id === ensured.id ? { ...e, id: firebaseId } : e)),
        loading: state.budgetsHydrated && state.goalsHydrated ? false : state.loading,
        personalExpensesHydrated: true,
      }));
      await invalidateFinancialInsights(currentUserId, 'personal_expense_added');
    } catch (error) {
      set((state) => ({
        personalExpenses: state.personalExpenses.filter((e) => e.id !== ensured.id),
        loading: state.budgetsHydrated && state.goalsHydrated ? false : state.loading,
        personalExpensesHydrated: true,
      }));
      console.error("❌ Failed to add personal expense:", error);
      throw error;
    }

    if (!suppressRecurringAutomation) {
      scheduleRecurringProcessing();
    }
  },

  updatePersonalExpense: async (expenseId, updates) => {
    // ✅ SECURITY: Use getCurrentUserId() helper
    const authUtils = require('../../utils/authUtils');
    const currentUserId = authUtils.getCurrentUserId();
    
    if (!currentUserId) {
      throw new Error("Authentication required - cannot update personal expense without authenticated user");
    }
    
    // ✅ SECURITY: Verify expense belongs to authenticated user before updating
    const expense = get().personalExpenses.find(e => e.id === expenseId);
    if (expense && expense.userId !== currentUserId) {
      console.error('❌ SECURITY: Attempted to update expense for different user!', {
        expenseUserId: expense.userId,
        authenticatedUserId: currentUserId,
        expenseId
      });
      throw new Error("Security violation: Cannot update another user's expense");
    }
    
    // ✅ SECURITY: Prevent userId change in updates
    if (updates.userId && updates.userId !== currentUserId) {
      console.error('❌ SECURITY: Attempted to change userId in update!', {
        newUserId: updates.userId,
        authenticatedUserId: currentUserId
      });
      throw new Error("Security violation: Cannot change userId of expense");
    }
    
    const prevExpenses = get().personalExpenses;
    set((state) => ({
      personalExpenses: state.personalExpenses.map((e) => (e.id === expenseId ? { ...e, ...updates } : e)),
      loading: true,
      personalExpensesHydrated: true,
    }));

    try {
      const personalFinanceService = await getPersonalFinanceService();
      await personalFinanceService.updatePersonalExpense(expenseId, updates);
      set((state) => ({
        loading: state.budgetsHydrated && state.goalsHydrated ? false : state.loading,
        personalExpensesHydrated: true,
      }));
      await invalidateFinancialInsights(currentUserId, 'personal_expense_updated');
    } catch (error) {
      set({
        personalExpenses: prevExpenses,
        loading: false,
        personalExpensesHydrated: true,
      });
      console.error("❌ Failed to update personal expense:", error);
      throw error;
    }

    if (!suppressRecurringAutomation) {
      scheduleRecurringProcessing();
    }
  },

  deletePersonalExpense: async (expenseId) => {
    // ✅ SECURITY: Use getCurrentUserId() helper
    const authUtils = require('../../utils/authUtils');
    const currentUserId = authUtils.getCurrentUserId();
    
    if (!currentUserId) {
      throw new Error("Authentication required - cannot delete personal expense without authenticated user");
    }
    
    // ✅ SECURITY: Verify expense belongs to authenticated user before deleting
    const expense = get().personalExpenses.find(e => e.id === expenseId);
    if (expense && expense.userId !== currentUserId) {
      console.error('❌ SECURITY: Attempted to delete expense for different user!', {
        expenseUserId: expense.userId,
        authenticatedUserId: currentUserId,
        expenseId
      });
      throw new Error("Security violation: Cannot delete another user's expense");
    }
    
    const prevExpenses = get().personalExpenses;
    set((state) => ({
      personalExpenses: state.personalExpenses.filter((e) => e.id !== expenseId),
      loading: true,
      personalExpensesHydrated: true,
    }));

    try {
      const personalFinanceService = await getPersonalFinanceService();
      await personalFinanceService.deletePersonalExpense(expenseId);
      set((state) => ({
        loading: state.budgetsHydrated && state.goalsHydrated ? false : state.loading,
        personalExpensesHydrated: true,
      }));
      await invalidateFinancialInsights(currentUserId, 'personal_expense_deleted');
    } catch (error) {
      set({
        personalExpenses: prevExpenses,
        loading: false,
        personalExpensesHydrated: true,
      });
      console.error("❌ Failed to delete personal expense:", error);
      throw error;
    }

    if (!suppressRecurringAutomation) {
      scheduleRecurringProcessing();
    }
  },

  loadPersonalExpensesFromFirebase: async (userId: string) => {
    try {
      const { personalExpensesHydrated, personalExpensesLoadingFromFirebase } = get();
      if (personalExpensesHydrated || personalExpensesLoadingFromFirebase) {
        return;
      }

      set({ personalExpensesLoadingFromFirebase: true });

      const fbUser = useAuthStore.getState().getCurrentUser();
      if (!fbUser) {
        console.warn("⚠️ No Firebase user found");
        set({ loading: false, personalExpensesLoadingFromFirebase: false });
        return;
      }

      const personalFinanceService = await getPersonalFinanceService();
      const result = await personalFinanceService.getPersonalExpenses(fbUser.id, { pageSize: 20 });
      // Handle paginated result
      if (result && 'items' in result) {
        set((state) => ({
          personalExpenses: result.items.map(normalizePersonalExpense),
          personalExpensesLastDoc: result.lastDoc,
          personalExpensesHasMore: result.hasMore,
          loading: state.budgetsHydrated && state.goalsHydrated ? false : state.loading,
        personalExpensesHydrated: true,
        personalExpensesLoadingFromFirebase: false,
        }));
      } else {
        // Fallback for non-paginated result (backward compatibility)
        const personalExpenses = Array.isArray(result) ? result : [];
        set((state) => ({
          personalExpenses: personalExpenses.map(normalizePersonalExpense),
          personalExpensesLastDoc: null,
          personalExpensesHasMore: false,
          loading: state.budgetsHydrated && state.goalsHydrated ? false : state.loading,
          personalExpensesHydrated: true,
          personalExpensesLoadingFromFirebase: false,
      }));
      }
    } catch (error) {
      console.error("❌ Failed to load personal expenses:", error);
      set({ loading: false, personalExpensesHydrated: true, personalExpensesLoadingFromFirebase: false });
    }
  },

  loadMorePersonalExpenses: async (userId: string) => {
    const state = get();
    if (!state.personalExpensesHasMore || state.personalExpensesLoadingFromFirebase) return;
    
    set({ personalExpensesLoadingFromFirebase: true });
    try {
      const personalFinanceService = await getPersonalFinanceService();
      const result = await personalFinanceService.getPersonalExpenses(userId, { 
        pageSize: 20, 
        lastDocSnapshot: state.personalExpensesLastDoc 
      });
      if (result && 'items' in result) {
        set((prevState) => ({
          personalExpenses: [...prevState.personalExpenses, ...result.items.map(normalizePersonalExpense)],
          personalExpensesLastDoc: result.lastDoc,
          personalExpensesHasMore: result.hasMore,
          personalExpensesLoadingFromFirebase: false,
        }));
      }
    } catch (error) {
      console.error("❌ Failed to load more personal expenses:", error);
      set({ personalExpensesLoadingFromFirebase: false });
    }
  },

  pauseRecurringExpense: async (expenseId) => {
    const expense = get().personalExpenses.find((e) => e.id === expenseId);
    if (!expense?.isRecurring) return;
    await get().updatePersonalExpense(expenseId, { recurringStatus: 'paused' });
  },

  resumeRecurringExpense: async (expenseId) => {
    const expense = get().personalExpenses.find((e) => e.id === expenseId);
    if (!expense?.isRecurring || !expense.recurringPattern) return;
    const nextDueSource =
      expense.recurringPattern.nextDueDate ??
      expense.recurringPattern.anchorDate ??
      expense.recurringPattern.startDate ??
      expense.date;
    const nextDue = advanceRecurringDate(expense.recurringPattern, nextDueSource);
    const updatedPattern = {
      ...expense.recurringPattern,
      nextDueDate: nextDue ?? expense.recurringPattern.nextDueDate ?? expense.date,
    };
    await get().updatePersonalExpense(expenseId, {
      recurringStatus: 'active',
      recurringPattern: updatedPattern,
    });
    scheduleRecurringProcessing(true);
  },

  skipNextRecurringExpense: async (expenseId) => {
    const expense = get().personalExpenses.find((e) => e.id === expenseId);
    if (!expense?.isRecurring || !expense.recurringPattern) return;
    const baseDate =
      expense.recurringPattern.nextDueDate ??
      expense.recurringPattern.anchorDate ??
      expense.recurringPattern.startDate ??
      expense.date;
    const nextAfterSkip = advanceRecurringDate(expense.recurringPattern, baseDate);
    if (!nextAfterSkip) {
      await get().updatePersonalExpense(expenseId, {
        recurringStatus: 'ended',
        recurringPattern: { ...expense.recurringPattern, nextDueDate: undefined },
      });
      return;
    }
    await get().updatePersonalExpense(expenseId, {
      recurringPattern: { ...expense.recurringPattern, nextDueDate: nextAfterSkip },
    });
    scheduleRecurringProcessing(true);
  },

  processRecurringNow: () => scheduleRecurringProcessing(true),

  addBudget: async (budget) => {
    const profileStoreModule = await import('./useProfileStore');
    const useProfileStore = profileStoreModule.useProfileStore;
    if (!useProfileStore) {
      throw new Error('useProfileStore not available');
    }
    const currentUser = useProfileStore.getState().currentUser;
    const ownerUserId = currentUser?.id || budget.userId || '';
    const ensured = {
      ...budget,
      id: Date.now().toString(),
      createdAt: new Date(),
      userId: currentUser?.id || budget.userId,
    };

    set((state) => ({ budgets: [...state.budgets, ensured], loading: true, budgetsHydrated: true }));

    try {
      const personalFinanceService = await getPersonalFinanceService();
      const firebaseId = await personalFinanceService.createBudget(ensured);
      set((state) => ({
        budgets: state.budgets.map((b) => (b.id === ensured.id ? { ...b, id: firebaseId } : b)),
        loading: state.personalExpensesHydrated && state.goalsHydrated ? false : state.loading,
        budgetsHydrated: true,
      }));
      await invalidateFinancialInsights(ownerUserId, 'budget_created');

      // Track onboarding action completion (first budget only)
      try {
        if (currentUser?.id) {
          // Check budgets before adding this one
          const budgetsBefore = get().budgets.filter(b => b.userId === currentUser.id);
          // Only track if this is the first budget
          if (budgetsBefore.length === 0) {
            await markOnboardingActionComplete(currentUser.id, 'create-budget');
          }
        }
      } catch (error) {
        console.warn('⚠️ Failed to track onboarding action:', error);
      }
    } catch (error) {
      set({
        budgets: get().budgets.filter((b) => b.id !== ensured.id),
        loading: false,
        budgetsHydrated: true,
      });
      console.error("❌ Failed to add budget:", error);
      throw error;
    }
  },

  updateBudget: async (budgetId, updates) => {
    const prevBudgets = get().budgets;
    const ownerUserId = prevBudgets.find((b) => b.id === budgetId)?.userId || '';
    set((state) => ({
      budgets: state.budgets.map((b) => (b.id === budgetId ? { ...b, ...updates } : b)),
      loading: true,
      budgetsHydrated: true,
    }));

    try {
      const personalFinanceService = await getPersonalFinanceService();
      await personalFinanceService.updateBudget(budgetId, updates);
      set((state) => ({
        loading: state.personalExpensesHydrated && state.goalsHydrated ? false : state.loading,
        budgetsHydrated: true,
      }));
      await invalidateFinancialInsights(ownerUserId, 'budget_updated');
    } catch (error) {
      set({
        budgets: prevBudgets,
        loading: false,
        budgetsHydrated: true,
      });
      console.error("❌ Failed to update budget:", error);
      throw error;
    }
  },

  deleteBudget: async (budgetId) => {
    const prevBudgets = get().budgets;
    const ownerUserId = prevBudgets.find((b) => b.id === budgetId)?.userId || '';
    set((state) => ({ budgets: state.budgets.filter((b) => b.id !== budgetId), loading: true, budgetsHydrated: true }));

    try {
      const personalFinanceService = await getPersonalFinanceService();
      await personalFinanceService.deleteBudget(budgetId);
      set((state) => ({
        loading: state.personalExpensesHydrated && state.goalsHydrated ? false : state.loading,
        budgetsHydrated: true,
      }));
      await invalidateFinancialInsights(ownerUserId, 'budget_deleted');
    } catch (error) {
      set({
        budgets: prevBudgets,
        loading: false,
        budgetsHydrated: true,
      });
      console.error("❌ Failed to delete budget:", error);
      throw error;
    }
  },

  loadBudgetsFromFirebase: async (userId: string) => {
    try {
      const { budgetsHydrated, budgetsLoadingFromFirebase } = get();
      if (budgetsHydrated || budgetsLoadingFromFirebase) {
        return;
      }

      set({ budgetsLoadingFromFirebase: true });

      const fbUser = useAuthStore.getState().getCurrentUser();
      if (!fbUser) {
        console.warn("⚠️ No Firebase user found");
        set({ loading: false, budgetsLoadingFromFirebase: false });
        return;
      }

      const personalFinanceService = await getPersonalFinanceService();
      const budgets = await personalFinanceService.getBudgets(fbUser.id);
      set((state) => ({
        budgets: budgets.map(normalizeBudget),
        loading: state.personalExpensesHydrated && state.goalsHydrated ? false : state.loading,
        budgetsHydrated: true,
        budgetsLoadingFromFirebase: false,
      }));
    } catch (error) {
      console.error("❌ Failed to load budgets:", error);
      set({ loading: false, budgetsHydrated: true, budgetsLoadingFromFirebase: false });
    }
  },

  addGoal: async (goal) => {
    const fbUser = useAuthStore.getState().getCurrentUser();
    if (!fbUser) throw new Error("Authentication required");
    
    const ensured: FinancialGoal = {
      ...goal,
      id: goal.id || Date.now().toString(),
      userId: goal.userId || fbUser.id,
      createdAt: goal.createdAt || new Date(),
      updatedAt: new Date(),
      currentAmount: goal.currentAmount || 0,
      isCompleted: goal.isCompleted || false,
    };
    
    set((state) => ({
      financialGoals: [...state.financialGoals, ensured],
      loading: true,
      goalsHydrated: true,
    }));

    try {
      const personalFinanceService = await getPersonalFinanceService();
      const firebaseId = await personalFinanceService.createFinancialGoal(ensured);
      
      set((state) => ({
        financialGoals: state.financialGoals.map(g => g.id === ensured.id ? { ...g, id: firebaseId } : g),
        loading: state.personalExpensesHydrated && state.budgetsHydrated ? false : state.loading,
        goalsHydrated: true,
      }));
      await invalidateFinancialInsights(ensured.userId, 'goal_created');
    } catch (error) {
      set({
        financialGoals: get().financialGoals.filter(g => g.id !== ensured.id),
        loading: false,
        goalsHydrated: true,
      });
      console.error('❌ Failed to create goal:', error);
      throw error;
    }
  },

  updateGoal: async (goalId, updates) => {
    const fbUser = useAuthStore.getState().getCurrentUser();
    if (!fbUser) throw new Error("Authentication required");
    
    const prevGoals = get().financialGoals;
    const ownerUserId = prevGoals.find((g) => g.id === goalId)?.userId || fbUser.id;
    set((state) => ({
      financialGoals: state.financialGoals.map((g) => (g.id === goalId ? { ...g, ...updates } : g)),
      loading: true,
      goalsHydrated: true,
    }));

    try {
      const personalFinanceService = await getPersonalFinanceService();
      await personalFinanceService.updateFinancialGoal(goalId, updates);
      set((state) => ({
        loading: state.personalExpensesHydrated && state.budgetsHydrated ? false : state.loading,
        goalsHydrated: true,
      }));
      await invalidateFinancialInsights(ownerUserId, 'goal_updated');
    } catch (error) {
      set({
        financialGoals: prevGoals,
        loading: false,
        goalsHydrated: true,
      });
      console.error('❌ Failed to update goal:', error);
      throw error;
    }
  },

  deleteGoal: async (goalId) => {
    const fbUser = useAuthStore.getState().getCurrentUser();
    if (!fbUser) throw new Error("Authentication required");
    
    const prevGoals = get().financialGoals;
    const ownerUserId = prevGoals.find((g) => g.id === goalId)?.userId || fbUser.id;
    set((state) => ({
      financialGoals: state.financialGoals.filter((g) => g.id !== goalId),
      loading: true,
      goalsHydrated: true,
    }));

    try {
      const personalFinanceService = await getPersonalFinanceService();
      await personalFinanceService.deleteFinancialGoal(goalId);
      set((state) => ({
        loading: state.personalExpensesHydrated && state.budgetsHydrated ? false : state.loading,
        goalsHydrated: true,
      }));
      await invalidateFinancialInsights(ownerUserId, 'goal_deleted');
    } catch (error) {
      set({
        financialGoals: prevGoals,
        loading: false,
        goalsHydrated: true,
      });
      console.error('❌ Failed to delete goal:', error);
      throw error;
    }
  },

  addProgressToGoal: async (goalId, amount) => {
    const targetGoal = get().financialGoals.find((g) => g.id === goalId);
    if (!targetGoal) {
      console.warn('⚠️ Goal not found:', goalId);
      return;
    }

    const newCurrentAmount = (targetGoal.currentAmount || 0) + amount;
    const newProgress = targetGoal.targetAmount > 0 ? (newCurrentAmount / targetGoal.targetAmount) * 100 : 0;
    const isCompleted = newProgress >= 100;
    const wasCompleted = targetGoal.isCompleted;

    // Update state immediately for UI responsiveness
    set((state) => ({
      financialGoals: state.financialGoals.map((g) => {
        if (g.id === goalId) {
          return {
            ...g,
            currentAmount: newCurrentAmount,
            progress: newProgress,
            isCompleted,
            status: isCompleted ? 'completed' as const : g.status,
            updatedAt: new Date(),
          };
        }
        return g;
      }),
      goalsHydrated: true,
    }));

    // Persist to database
    try {
      await get().updateGoal(goalId, {
        currentAmount: newCurrentAmount,
        progress: newProgress,
        isCompleted,
        status: isCompleted ? 'completed' as const : targetGoal.status,
        updatedAt: new Date(),
      });

      // Show achievement notification if goal was just completed
      if (isCompleted && !wasCompleted) {
        const { showBanner } = useUIStore.getState();
        showBanner?.({
          type: 'success',
          message: `🎉 Goal Achieved! You've completed "${targetGoal.title}"!`,
        });
      }

      if (targetGoal.userId) {
        invalidateFinancialInsights(targetGoal.userId, 'goal_progress').catch(err => 
          console.warn('⚠️ Failed to invalidate cache for goal progress:', err)
        );
      }
    } catch (error) {
      console.error('❌ Failed to persist goal progress:', error);
      // Revert state on error
      set((state) => ({
        financialGoals: state.financialGoals.map((g) => 
          g.id === goalId ? targetGoal : g
        ),
      }));
    }
  },

  getPersonalBalance: (userId) => calculatePersonalBalance(get().personalExpenses, userId),

  getPersonalExpensesSummary: (userId) => getPersonalExpensesSummary(get().personalExpenses, userId),

  subscribeToPersonalExpenses: async (userId: string) => {
    if (!userId) {
      console.warn("⚠️ Cannot subscribe to personal expenses without userId");
      return () => {};
    }

    const listenerKey = buildPersonalExpensesKey(userId);
    const cacheKey = getCacheKey('finance_expenses', userId);

    // Cache-first loading: Load from cache immediately
    const { data: cachedExpenses, fromCache } = await loadCacheFirst<PersonalExpense[]>(
      cacheKey,
      async () => {
        const personalFinanceService = await getPersonalFinanceService();
        const expenses = await personalFinanceService.getPersonalExpenses(userId);
        return expenses.map(normalizePersonalExpense);
      },
      { ttl: 5 * 60 * 1000 } // 5 minute TTL
    );

    if (fromCache && cachedExpenses) {
      // Render UI with cached data immediately
      set((state) => ({
        personalExpenses: cachedExpenses,
        personalExpensesHydrated: true,
        loading: state.budgetsHydrated && state.goalsHydrated ? false : state.loading,
      }));
    } else if (!get().personalExpensesHydrated) {
      set({ loading: true });
    }

    // Register Firebase listener for real-time updates
    listenerManager.register(listenerKey, async () => {
      const personalFinanceService = await getPersonalFinanceService();
      const unsubscribe = personalFinanceService.onPersonalExpensesChange(
        userId,
        (items: PersonalExpense[]) => {
          const normalized = Array.isArray(items) ? items.map(normalizePersonalExpense) : [];
          // Update cache when Firebase data arrives
          saveToCache(cacheKey, normalized, { ttl: 5 * 60 * 1000 }).catch(() => {});
          listenerManager.notifySubscribers(listenerKey, normalized);
        },
        (error) => {
          console.error('❌ Personal expenses listener error:', error);
        }
      );
      
      // Fallback: If listener doesn't fire within 8 seconds, ensure hydration with empty array
      const fallbackTimer = setTimeout(() => {
        const state = get();
        if (!state.personalExpensesHydrated) {
          console.warn('⚠️ Personal expenses listener timeout - marking as hydrated with empty array');
          listenerManager.notifySubscribers(listenerKey, []);
        }
      }, 8_000);
      
      const originalUnsubscribe = unsubscribe;
      return () => {
        clearTimeout(fallbackTimer);
        originalUnsubscribe();
      };
    });

    return listenerManager.subscribe(
      listenerKey,
      (expenses: PersonalExpense[]) => {
        set((state) => ({
          personalExpenses: expenses,
          personalExpensesHydrated: true,
          loading: state.budgetsHydrated && state.goalsHydrated ? false : state.loading,
        }));
        if (!suppressRecurringAutomation) {
          scheduleRecurringProcessing();
        }
      },
      {
        debounce: true,
        debounceDelay: 400,
        priority: 'important',
      }
    );
  },

  subscribeToBudgets: async (userId: string) => {
    if (!userId) {
      console.warn("⚠️ Cannot subscribe to budgets without userId");
      return () => {};
    }

    const listenerKey = buildBudgetsKey(userId);
    const cacheKey = getCacheKey('finance_budgets', userId);

    // Cache-first loading
    const { data: cachedBudgets, fromCache } = await loadCacheFirst<Budget[]>(
      cacheKey,
      async () => {
        const personalFinanceService = await getPersonalFinanceService();
        const budgets = await personalFinanceService.getBudgets(userId);
        return budgets.map(normalizeBudget);
      },
      { ttl: 5 * 60 * 1000 }
    );

    if (fromCache && cachedBudgets) {
      set((state) => ({
        budgets: cachedBudgets,
        budgetsHydrated: true,
        loading: state.personalExpensesHydrated && state.goalsHydrated ? false : state.loading,
      }));
    } else if (!get().budgetsHydrated) {
      set({ loading: true });
    }

    listenerManager.register(listenerKey, async () => {
      const personalFinanceService = await getPersonalFinanceService();
      const unsubscribe = personalFinanceService.onBudgetsChange(
        userId,
        (items: Budget[]) => {
          const normalized = Array.isArray(items) ? items.map(normalizeBudget) : [];
          saveToCache(cacheKey, normalized, { ttl: 5 * 60 * 1000 }).catch(() => {});
          listenerManager.notifySubscribers(listenerKey, normalized);
        },
        (error) => {
          console.error('❌ Budgets listener error:', error);
        }
      );
      
      const fallbackTimer = setTimeout(() => {
        const state = get();
        if (!state.budgetsHydrated) {
          console.warn('⚠️ Budgets listener timeout - marking as hydrated with empty array');
          listenerManager.notifySubscribers(listenerKey, []);
        }
      }, 8_000);
      
      const originalUnsubscribe = unsubscribe;
      return () => {
        clearTimeout(fallbackTimer);
        originalUnsubscribe();
      };
    });

    return listenerManager.subscribe(
      listenerKey,
      (budgets: Budget[]) => {
        set((state) => ({
          budgets,
          budgetsHydrated: true,
          loading: state.personalExpensesHydrated && state.goalsHydrated ? false : state.loading,
        }));
      },
      {
        debounce: true,
        debounceDelay: 300,
        priority: 'optional',
        autoCleanupAfter: 60000,
      }
    );
  },

  subscribeToGoals: async (userId: string) => {
    if (!userId) {
      console.warn("⚠️ Cannot subscribe to goals without userId");
      return () => {};
    }

    const listenerKey = buildGoalsKey(userId);
    const cacheKey = getCacheKey('finance_goals', userId);

    // Cache-first loading
    const { data: cachedGoals, fromCache } = await loadCacheFirst<FinancialGoal[]>(
      cacheKey,
      async () => {
        const personalFinanceService = await getPersonalFinanceService();
        const goals = await personalFinanceService.getFinancialGoals(userId);
        return goals.map(normalizeGoal);
      },
      { ttl: 5 * 60 * 1000 }
    );

    if (fromCache && cachedGoals) {
      set((state) => ({
        financialGoals: cachedGoals,
        goalsHydrated: true,
        loading: state.personalExpensesHydrated && state.budgetsHydrated ? false : state.loading,
      }));
    } else if (!get().goalsHydrated) {
      set({ loading: true });
    }

    listenerManager.register(listenerKey, async () => {
      const personalFinanceService = await getPersonalFinanceService();
      const unsubscribe = personalFinanceService.onFinancialGoalsChange(
        userId,
        (items: FinancialGoal[]) => {
          const normalized = Array.isArray(items) ? items.map(normalizeGoal) : [];
          saveToCache(cacheKey, normalized, { ttl: 5 * 60 * 1000 }).catch(() => {});
          listenerManager.notifySubscribers(listenerKey, normalized);
        },
        (error) => {
          console.error('❌ Financial goals listener error:', error);
        }
      );
      
      // Fallback: If listener doesn't fire within 8 seconds, ensure hydration with empty array
      const fallbackTimer = setTimeout(() => {
        const state = get();
        if (!state.goalsHydrated) {
          console.warn('⚠️ Goals listener timeout - marking as hydrated with empty array');
          listenerManager.notifySubscribers(listenerKey, []);
        }
      }, 8_000);
      
      const originalUnsubscribe = unsubscribe;
      return () => {
        clearTimeout(fallbackTimer);
        originalUnsubscribe();
      };
    });

    if (!get().goalsHydrated) {
      set({ loading: true });
    }

    return listenerManager.subscribe(
      listenerKey,
      (goals: FinancialGoal[]) => {
        set((state) => ({
          financialGoals: goals,
          goalsHydrated: true, // Always mark as hydrated when callback fires (even with empty array)
          loading: state.personalExpensesHydrated && state.budgetsHydrated ? false : state.loading,
        }));
      },
      {
        debounce: true,
        debounceDelay: 300,
        priority: 'optional',
        autoCleanupAfter: 60000,
      }
    );
  },

  getHydrationStatus: () => {
    const { personalExpensesHydrated, budgetsHydrated, goalsHydrated } = get();
    return { personalExpensesHydrated, budgetsHydrated, goalsHydrated };
  },

  isFullyHydrated: () => {
    const state = get();
    return state.personalExpensesHydrated && state.budgetsHydrated && state.goalsHydrated;
  },
};
});

export default usePersonalFinanceStore;

