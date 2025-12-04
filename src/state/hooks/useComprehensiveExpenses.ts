/**
 * @fileoverview Comprehensive Expenses Hook (Facade)
 * 
 * Provides backward compatibility by aggregating all expense-related stores
 * into a single interface matching the old useExpenseStore API.
 * 
 * This is a DROP-IN REPLACEMENT for useExpenseStore with zero breaking changes.
 * 
 * @module useComprehensiveExpenses
 * @version 2.0.0
 * @since 2025-10-20
 * 
 * @example
 * ```typescript
 * // Old code (still works)
 * import { useExpenseStore } from './state/useExpenseStore';
 * 
 * // New code (drop-in replacement)
 * import { useComprehensiveExpenses as useExpenseStore } from './state/hooks/useComprehensiveExpenses';
 * 
 * // Or use directly
 * import { useComprehensiveExpenses } from './state/hooks/useComprehensiveExpenses';
 * const { expenses, addExpense, budgets, addBudget } = useComprehensiveExpenses();
 * ```
 */

import { useSharedExpenseStore } from '../stores/useSharedExpenseStore';
import { useGroupStore } from '../stores/useGroupStore';
import { usePersonalFinanceStore } from '../stores/usePersonalFinanceStore';
import { useInsightsStore } from '../stores/useInsightsStore';
import { useTransactionStore } from '../stores/useTransactionStore';
import { listenerManager } from '../managers/ListenerManager';

/**
 * Comprehensive Expenses Hook
 * 
 * Aggregates all expense-related stores into a single unified interface.
 * Provides 100% backward compatibility with the old useExpenseStore.
 * 
 * @returns Unified expense state and actions
 */
export function useComprehensiveExpenses() {
  // Get all stores
  const sharedExpense = useSharedExpenseStore();
  const groups = useGroupStore();
  const personalFinance = usePersonalFinanceStore();
  const insights = useInsightsStore();
  const transactions = useTransactionStore();

  return {
    // ========================================
    // SHARED EXPENSES (from useSharedExpenseStore)
    // ========================================
    expenses: sharedExpense.expenses,
    balances: sharedExpense.balances,
    loading: sharedExpense.loading || groups.loading || personalFinance.loading,
    
    // Expense Actions
    addExpense: sharedExpense.addExpense,
    updateExpense: sharedExpense.updateExpense,
    deleteExpense: sharedExpense.deleteExpense,
    publishDraftExpense: sharedExpense.publishDraftExpense,
    
    // Balance Actions
    updateBalance: sharedExpense.updateBalance,
    settleBalance: sharedExpense.settleBalance,
    recalculateAllBalances: sharedExpense.recalculateBalances,
    
    // Balance Getters
    getUserBalance: sharedExpense.getUserBalance,
    getTotalOwed: sharedExpense.getTotalOwed,
    getTotalOwing: sharedExpense.getTotalOwing,
    getDetailedUserBalance: sharedExpense.getDetailedUserBalance,

    // ========================================
    // GROUPS (from useGroupStore)
    // ========================================
    groups: groups.groups,
    
    // Group Actions
    addGroup: groups.addGroup,
    updateGroup: groups.updateGroup,
    deleteGroup: groups.deleteGroup,
    loadGroupsFromFirebase: groups.loadGroupsFromFirebase,
    getGroupExpenses: groups.getGroupExpenses,

    // ========================================
    // PERSONAL FINANCE (from usePersonalFinanceStore)
    // ========================================
    personalExpenses: personalFinance.personalExpenses,
    budgets: personalFinance.budgets,
    financialGoals: personalFinance.financialGoals,
    
    // Personal Expense Actions
    addPersonalExpense: personalFinance.addPersonalExpense,
    updatePersonalExpense: personalFinance.updatePersonalExpense,
    deletePersonalExpense: personalFinance.deletePersonalExpense,
    loadPersonalExpensesFromFirebase: personalFinance.loadPersonalExpensesFromFirebase,
    
    // Budget Actions
    addBudget: personalFinance.addBudget,
    updateBudget: personalFinance.updateBudget,
    deleteBudget: personalFinance.deleteBudget,
    loadBudgetsFromFirebase: personalFinance.loadBudgetsFromFirebase,
    
    // Goal Actions
    addGoal: personalFinance.addGoal,
    updateGoal: personalFinance.updateGoal,
    deleteGoal: personalFinance.deleteGoal,
    addProgressToGoal: personalFinance.addProgressToGoal,
    
    // Personal Finance Getters
    getPersonalBalance: personalFinance.getPersonalBalance,
    getPersonalExpensesSummary: personalFinance.getPersonalExpensesSummary,

    // ========================================
    // INSIGHTS (from useInsightsStore)
    // ========================================
    spendingInsights: insights.spendingInsights,
    
    // Insight Actions
    addInsight: insights.addInsight,
    markInsightAsRead: insights.markInsightAsRead,
    generateInsights: insights.generateInsights,

    // ========================================
    // TRANSACTIONS (from useTransactionStore)
    // ========================================
    transactions: transactions.transactions,
    
    // Transaction Getters
    getTransactionHistory: transactions.getTransactionHistory,
    getTransactionsByType: transactions.getTransactionsByType,
    getTransactionsByDateRange: transactions.getTransactionsByDateRange,

    // ========================================
    // SUBSCRIPTIONS (Aggregated with ListenerManager)
    // ========================================
    
    /**
     * Subscribe to all core data with optimized listeners
     * 
     * This replaces the old subscribeCoreData method with optimized loading:
     * - Critical data (expenses, balances) loads immediately
     * - Important data (budgets, personal expenses) loads after 1 second
     * - Optional data (goals, insights) loads on-demand
     * 
     * @param userId - User ID to subscribe for
     * @returns Cleanup function to unsubscribe all listeners
     */
    subscribeCoreData: (userId: string) => {
      console.log('🚀 [subscribeCoreData] Starting optimized subscription for user:', userId);
      
      const unsubs: (() => void)[] = [];
      const timers: NodeJS.Timeout[] = [];

      // Priority 1: Critical data (load immediately)
      unsubs.push(sharedExpense.subscribeToExpenses(userId));
      unsubs.push(sharedExpense.subscribeToSettlements(userId));
      console.log('✅ [subscribeCoreData] Critical listeners activated (expenses, settlements)');

      // Priority 2: Important data (load after 1 second) - cache-first
      const t1 = setTimeout(async () => {
        const unsubGroups = await groups.subscribeToGroups(userId);
        const unsubPersonalExpenses = await personalFinance.subscribeToPersonalExpenses(userId);
        unsubs.push(unsubGroups);
        unsubs.push(unsubPersonalExpenses);
        console.log('✅ [subscribeCoreData] Important listeners activated (groups, personal expenses)');
      }, 1000);
      timers.push(t1);

      // Priority 3: Optional data (load after 3 seconds or on-demand) - cache-first
      const t2 = setTimeout(async () => {
        const unsubBudgets = await personalFinance.subscribeToBudgets(userId);
        const unsubGoals = await personalFinance.subscribeToGoals(userId);
        unsubs.push(unsubBudgets);
        unsubs.push(unsubGoals);
        unsubs.push(transactions.subscribeToTransactions(userId));
        console.log('✅ [subscribeCoreData] Optional listeners activated (budgets, goals, transactions)');
      }, 3000);
      timers.push(t2);

      // Return aggregated cleanup function
      return () => {
        console.log('🧹 [subscribeCoreData] Cleaning up all subscriptions');
        // Clear any scheduled timers that haven't fired yet
        timers.forEach(timer => {
          try { clearTimeout(timer); } catch {}
        });
        unsubs.forEach(unsub => {
          try {
            unsub();
          } catch (error) {
            console.warn('⚠️ Error during cleanup:', error);
          }
        });
      };
    },

    /**
     * Unsubscribe from all core data
     * 
     * Note: With the new ListenerManager, this is handled automatically
     * when the last subscriber unsubscribes. This method is kept for
     * backward compatibility but delegates to ListenerManager's auto-cleanup.
     */
    unsubscribeCoreData: () => {
      console.log('🧹 [unsubscribeCoreData] Delegating to ListenerManager auto-cleanup');
      // ListenerManager handles cleanup automatically
      // No action needed - kept for backward compatibility
    },

    /**
     * Cleanup all subscriptions (explicit cleanup)
     */
    cleanupAllSubscriptions: () => {
      console.log('🧹 [cleanupAllSubscriptions] Force cleaning all listeners');
      listenerManager.deactivateAll();
    },

    /**
     * Reconcile local data with Firebase
     * 
     * This method is kept for backward compatibility but is largely
     * unnecessary with the new real-time sync strategy.
     */
    reconcileLocalData: async (userId: string) => {
      console.log('🔄 [reconcileLocalData] Reconciliation not needed with real-time sync');
      // With real-time listeners, data is always in sync
      // This method is kept for backward compatibility
    },
  };
}

/**
 * Export as default for convenience
 */
export default useComprehensiveExpenses;

/**
 * Type helper to ensure backward compatibility
 */
export type ComprehensiveExpensesReturn = ReturnType<typeof useComprehensiveExpenses>;

