import { create } from "zustand";
import {
  Expense,
  Group,
  Balance,
  Transaction,
  PersonalExpense,
  Budget,
  FinancialGoal,
  SpendingInsight,
  User,
} from "../types";
import { useAuthStore } from "./useAuthStore";
import dataSyncService from "../services/dataSyncService";
import { useUIStore } from "./useUIStore";

// Core subscriptions for expenses/budgets/personal/goals/settlements
let coreUnsubs: Array<() => void> = [];
import { calculateFriendBalances, calculateGroupBalances, calculateTotalBalances } from "../utils/balanceCalculator";
import { getCurrentFirebaseUID } from "../utils/authUtils";
import { withOptimisticUpdate, handleFirebaseError } from "../utils/loadingUtils";

// Unified and mathematically correct balance calculation
const calculateBalancesFromExpenses = (expenses: Expense[]): Balance[] => {
  const balanceMap: { [userId: string]: Balance } = {};

  // Initialize balance objects for all users involved in expenses
  expenses.forEach((expense) => {
    if (!expense.isDraft) {
      const allUsers = [expense.paidBy, ...expense.splitBetween];
      allUsers.forEach((userId) => {
        if (!balanceMap[userId]) {
          balanceMap[userId] = {
            userId,
            owes: {},
            owedBy: {},
          };
        }
      });
    }
  });

  // Calculate balances from each expense
  expenses.forEach((expense) => {
    if (!expense.isDraft) {
      const { paidBy, splitBetween, amount, splitMethod, splitPercentages, splitAmounts } = expense;

      // Calculate individual amounts based on split method
      const individualAmounts: { [userId: string]: number } = {};

      if (splitMethod === "percentage" && splitPercentages) {
        splitBetween.forEach((userId) => {
          const percentage = splitPercentages[userId] || 0;
          individualAmounts[userId] = (amount * percentage) / 100;
        });
      } else if (splitMethod === "custom" && splitAmounts) {
        splitBetween.forEach((userId) => {
          individualAmounts[userId] = splitAmounts[userId] || 0;
        });
      } else {
        // Default to equal split
        const splitAmount = amount / splitBetween.length;
        splitBetween.forEach((userId) => {
          individualAmounts[userId] = splitAmount;
        });
      }

      // Apply the calculated amounts to balances
      splitBetween.forEach((userId) => {
        if (userId !== paidBy) {
          const owedAmount = individualAmounts[userId];

          // This person owes their calculated share to the payer
          if (!balanceMap[userId].owes[paidBy]) {
            balanceMap[userId].owes[paidBy] = 0;
          }
          balanceMap[userId].owes[paidBy] += owedAmount;

          // The payer is owed this person's share
          if (!balanceMap[paidBy].owedBy[userId]) {
            balanceMap[paidBy].owedBy[userId] = 0;
          }
          balanceMap[paidBy].owedBy[userId] += owedAmount;
        }
      });
    }
  });

  // Net out mutual debts
  Object.values(balanceMap).forEach((balance) => {
    Object.keys(balance.owes).forEach((creditorId) => {
      const amountOwed = balance.owes[creditorId];
      const amountOwedBy = balance.owedBy[creditorId] || 0;

      if (amountOwedBy > 0) {
        const netAmount = amountOwed - amountOwedBy;

        if (netAmount > 0) {
          balance.owes[creditorId] = netAmount;
          delete balance.owedBy[creditorId];

          if (balanceMap[creditorId]) {
            balanceMap[creditorId].owedBy[balance.userId] = netAmount;
            delete balanceMap[creditorId].owes[balance.userId];
          }
        } else if (netAmount < 0) {
          delete balance.owes[creditorId];
          balance.owedBy[creditorId] = Math.abs(netAmount);

          if (balanceMap[creditorId]) {
            delete balanceMap[creditorId].owedBy[balance.userId];
            balanceMap[creditorId].owes[balance.userId] = Math.abs(netAmount);
          }
        } else {
          delete balance.owes[creditorId];
          delete balance.owedBy[creditorId];

          if (balanceMap[creditorId]) {
            delete balanceMap[creditorId].owes[balance.userId];
            delete balanceMap[creditorId].owedBy[balance.userId];
          }
        }
      }
    });
  });

  return Object.values(balanceMap);
};

// Personal balance calculation for individual user's financial status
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

// Get personal expenses summary for a user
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

interface ExpenseState {
  expenses: Expense[];
  groups: Group[];
  balances: Balance[];
  transactions: Transaction[];
  personalExpenses: PersonalExpense[];
  budgets: Budget[];
  financialGoals: FinancialGoal[];
  spendingInsights: SpendingInsight[];
  loading: boolean;

  // Expense actions
  addExpense: (expense: Expense) => void;
  updateExpense: (expenseId: string, updates: Partial<Expense>) => void;
  deleteExpense: (expenseId: string) => void;
  publishDraftExpense: (expenseId: string) => void;

  // Group actions
  addGroup: (group: Group) => Promise<void>;
  updateGroup: (groupId: string, updates: Partial<Group>) => Promise<void>;
  deleteGroup: (groupId: string) => Promise<void>;
  loadGroupsFromFirebase: (userId: string) => Promise<void>;

  // Balance actions
  updateBalance: (userId: string, balance: Partial<Balance>) => void;
  settleBalance: (fromUserId: string, toUserId: string, amount: number) => Promise<void>;

  // Personal expense actions
  addPersonalExpense: (expense: PersonalExpense) => Promise<void>;
  updatePersonalExpense: (expenseId: string, updates: Partial<PersonalExpense>) => Promise<void>;
  deletePersonalExpense: (expenseId: string) => Promise<void>;

  // Budget actions
  addBudget: (budget: Budget) => Promise<void>;
  updateBudget: (budgetId: string, updates: Partial<Budget>) => Promise<void>;
  deleteBudget: (budgetId: string) => Promise<void>;
  loadBudgetsFromFirebase: (userId: string) => Promise<void>;
  loadPersonalExpensesFromFirebase: (userId: string) => Promise<void>;
  subscribeCoreData: (userId: string) => void;
  reconcileLocalData: (userId: string) => Promise<void>;
  unsubscribeCoreData: () => void;
  cleanupAllSubscriptions: () => void;

  // Goal actions
  addGoal: (goal: FinancialGoal) => void;
  updateGoal: (goalId: string, updates: Partial<FinancialGoal>) => void;
  deleteGoal: (goalId: string) => void;
  addProgressToGoal: (goalId: string, amount: number) => void;

  // Insight actions
  addInsight: (insight: SpendingInsight) => void;
  markInsightAsRead: (insightId: string) => void;
  generateInsights: (userId: string, isHomeCountry?: boolean) => void;

  // Utility functions
  getGroupExpenses: (groupId: string) => Expense[];
  getUserBalance: (userId: string) => Balance | null;
  getTotalOwed: (userId: string, friends: User[]) => number;
  getTotalOwing: (userId: string, friends: User[]) => number;
  getDetailedUserBalance: (userId: string) => {
    totalOwed: number;
    totalOwing: number;
    balanceByPerson: Array<{
      userId: string;
      amount: number;
      type: "owes" | "owed";
      sharedExpenses: Expense[];
      groups: string[];
    }>;
  };
  recalculateAllBalances: () => void;
  
  // Personal balance management
  getPersonalBalance: (userId: string) => number;
  getPersonalExpensesSummary: (userId: string) => {
    totalIncome: number;
    totalExpenses: number;
    balance: number;
    transactionCount: number;
  };
}

export const useExpenseStore = create<ExpenseState>((set, get) => ({
  expenses: [],
  groups: [],
  balances: [],
  transactions: [],
  personalExpenses: [],
  budgets: [],
  financialGoals: [],
  spendingInsights: [],
  loading: false,

  addExpense: async (expense) => {
    const fbUser = useAuthStore.getState().getCurrentUser();
    if (!fbUser) {
      set({ loading: false });
      throw new Error("Sign in required to add expenses");
    }
    
    console.log('💰 [addExpense] Creating expense for user:', fbUser.id);
    
    const ensured: Expense = {
      ...expense,
      id: expense.id || Date.now().toString(),
      createdBy: expense.createdBy || fbUser.id, // Creator of expense
      paidBy: expense.paidBy || fbUser.id, // Who paid
      splitBetween: Array.from(new Set([...(expense.splitBetween || []), expense.paidBy || fbUser.id, fbUser.id])),
      currency: expense.currency || "USD",
      category: expense.category || "other",
      date: expense.date || new Date(),
      createdAt: expense.createdAt || new Date(),
      isDraft: expense.isDraft ?? false,
      title: expense.title || "Untitled Expense",
      amount: expense.amount || 0,
    };
    const newExpenses = [...get().expenses, ensured];
    const newBalances = calculateBalancesFromExpenses(newExpenses);

    set({
      expenses: newExpenses,
      balances: newBalances,
      loading: true,
    });

    try {
      // Create expense in Firebase and get the generated ID
      const firebaseId = await dataSyncService.createExpense(ensured);

      // ✅ NEW: Invalidate balance cache for all affected users
      try {
        const { balanceCacheService } = await import('../services/balanceCacheService');
        balanceCacheService.invalidateUserBalance(fbUser.id);
        ensured.splitBetween.forEach(userId => {
          balanceCacheService.invalidateUserBalance(userId);
        });
        console.log('✅ Balance cache invalidated for all affected users');
      } catch (cacheError) {
        console.warn('⚠️ Failed to invalidate cache (non-blocking):', cacheError);
      }

      // Update the expense with the Firebase-generated ID
      set((state) => ({
        expenses: state.expenses.map((e) => (e.id === ensured.id ? { ...e, id: firebaseId } : e)),
        balances: calculateBalancesFromExpenses(
          state.expenses.map((e) => (e.id === ensured.id ? { ...e, id: firebaseId } : e)),
        ),
        loading: false,
      }));
    } catch (error) {
      const revertedExpenses = get().expenses.filter((e) => e.id !== ensured.id);
      set({
        expenses: revertedExpenses,
        balances: calculateBalancesFromExpenses(revertedExpenses),
        loading: false,
      });
      console.warn("⚠️ Failed to add expense:", error);
    }
  },

  updateExpense: async (expenseId, updates) => {
    const fbUser = useAuthStore.getState().getCurrentUser();
    if (!fbUser) {
      set({ loading: false });
      throw new Error("Sign in required to update expenses");
    }
    const prevExpenses = get().expenses;
    set((state) => {
      const updatedExpenses = state.expenses.map((e) => (e.id === expenseId ? { ...e, ...updates } : e));
      return {
        expenses: updatedExpenses,
        balances: calculateBalancesFromExpenses(updatedExpenses),
        loading: true,
      };
    });
    try {
      await dataSyncService.updateExpense(expenseId, updates);
      
      // ✅ NEW: Invalidate balance cache for affected users
      try {
        const { balanceCacheService } = await import('../services/balanceCacheService');
        const expense = get().expenses.find(e => e.id === expenseId);
        if (expense) {
          balanceCacheService.invalidateUserBalance(fbUser.id);
          expense.splitBetween.forEach(userId => {
            balanceCacheService.invalidateUserBalance(userId);
          });
          console.log('✅ Balance cache invalidated after expense update');
        }
      } catch (cacheError) {
        console.warn('⚠️ Failed to invalidate cache (non-blocking):', cacheError);
      }
      
      set((state) => ({ loading: false }));
    } catch (error) {
      set({ expenses: prevExpenses, balances: calculateBalancesFromExpenses(prevExpenses), loading: false });
      console.warn("⚠️ Failed to update expense:", error);
    }
  },

  deleteExpense: async (expenseId) => {
    const fbUser = useAuthStore.getState().getCurrentUser();
    if (!fbUser) {
      set({ loading: false });
      throw new Error("Sign in required to delete expenses");
    }
    const prevExpenses = get().expenses;
    
    // Store expense reference before deletion for cache invalidation
    const expenseToDelete = get().expenses.find(e => e.id === expenseId);
    
    set((state) => {
      const filteredExpenses = state.expenses.filter((e) => e.id !== expenseId);
      return {
        expenses: filteredExpenses,
        balances: calculateBalancesFromExpenses(filteredExpenses),
        loading: true,
      };
    });
    try {
      await dataSyncService.deleteExpense(expenseId);
      
      // ✅ NEW: Invalidate balance cache for affected users
      try {
        const { balanceCacheService } = await import('../services/balanceCacheService');
        if (expenseToDelete) {
          balanceCacheService.invalidateUserBalance(fbUser.id);
          expenseToDelete.splitBetween.forEach(userId => {
            balanceCacheService.invalidateUserBalance(userId);
          });
          console.log('✅ Balance cache invalidated after expense deletion');
        }
      } catch (cacheError) {
        console.warn('⚠️ Failed to invalidate cache (non-blocking):', cacheError);
      }
      
      set((state) => ({ loading: false }));
    } catch (error) {
      set({ expenses: prevExpenses, balances: calculateBalancesFromExpenses(prevExpenses), loading: false });
      console.warn("⚠️ Failed to delete expense:", error);
    }
  },

  publishDraftExpense: (expenseId) =>
    set((state) => ({
      expenses: state.expenses.map((e) => (e.id === expenseId ? { ...e, isDraft: false } : e)),
    })),

  addGroup: async (group) => {
    const prevGroups = get().groups;
    set((state) => ({ groups: [...state.groups, group], loading: true }));

    try {
      // Create group in Firebase and get the generated ID
      const firebaseId = await dataSyncService.createGroup(group);

      // Update the group with the Firebase-generated ID
      set((state) => ({
        groups: state.groups.map((g) => (g.id === group.id ? { ...g, id: firebaseId } : g)),
        loading: false,
      }));
    } catch (error) {
      set({ groups: prevGroups, loading: false });
      console.warn("⚠️ Failed to add group:", error);
    }
  },

  updateGroup: async (groupId, updates) => {
    const prevGroups = get().groups;
    set((state) => ({
      groups: state.groups.map((g) => (g.id === groupId ? { ...g, ...updates } : g)),
      loading: true,
    }));

    try {
      await dataSyncService.updateGroup(groupId, updates);
      set((state) => ({ loading: false }));
    } catch (error) {
      set({ groups: prevGroups, loading: false });
      console.warn("⚠️ Failed to update group:", error);
    }
  },

  deleteGroup: async (groupId) => {
    const prevGroups = get().groups;
    const prevExpenses = get().expenses;
    set((state) => ({
      groups: state.groups.filter((g) => g.id !== groupId),
      expenses: state.expenses.filter((e) => e.groupId !== groupId),
      loading: true,
    }));

    try {
      await dataSyncService.deleteGroup(groupId);
      set((state) => ({ loading: false }));
    } catch (error) {
      set({ groups: prevGroups, expenses: prevExpenses, loading: false });
      console.warn("⚠️ Failed to delete group:", error);
    }
  },

  loadGroupsFromFirebase: async (userId: string) => {
    try {
      const fbUser = useAuthStore.getState().getCurrentUser();
      if (!fbUser) {
        console.warn("⚠️ No Firebase user found, cannot load groups");
        set({ loading: false });
        return;
      }
      const firebaseUID = fbUser.id;
      const groups = await dataSyncService.getGroups(firebaseUID);
      set({ groups, loading: false });
    } catch (error) {
      console.warn("⚠️ Failed to load groups from Firebase:", error);
      set({ loading: false });
    }
  },

  updateBalance: (userId, balance) =>
    set((state) => {
      const existingIndex = state.balances.findIndex((b) => b.userId === userId);
      if (existingIndex >= 0) {
        const updatedBalances = [...state.balances];
        updatedBalances[existingIndex] = { ...updatedBalances[existingIndex], ...balance };
        return { balances: updatedBalances };
      } else {
        return { balances: [...state.balances, { userId, owes: {}, owedBy: {}, ...balance }] };
      }
    }),

  settleBalance: async (fromUserId, toUserId, amount) => {
    // Record local transaction
    const transaction: Transaction = {
      id: Date.now().toString(),
      fromUserId,
      toUserId,
      amount,
      currency: "USD",
      date: new Date(),
      type: "settlement",
      description: `Settlement payment of $${amount}`,
    };

    // Optimistic update
    set((state) => ({
      transactions: [...state.transactions, transaction],
      balances: state.balances.map((b) => {
        if (b.userId === fromUserId) {
          const newOwes = { ...b.owes };
          newOwes[toUserId] = (newOwes[toUserId] || 0) - amount;
          if (newOwes[toUserId] <= 0) delete newOwes[toUserId];
          return { ...b, owes: newOwes };
        }
        if (b.userId === toUserId) {
          const newOwedBy = { ...b.owedBy };
          newOwedBy[fromUserId] = (newOwedBy[fromUserId] || 0) - amount;
          if (newOwedBy[fromUserId] <= 0) delete newOwedBy[fromUserId];
          return { ...b, owedBy: newOwedBy };
        }
        return b;
      }),
    }));

    // Sync to Firebase
    try {
      await dataSyncService.createTransaction(transaction);
      console.log('✅ Settlement transaction synced to Firebase');
      
      // ✅ FIXED: Direct await for trust metrics (removed unreliable setTimeout)
      try {
        const { EnhancedTrustMetricsService } = await import('../services/EnhancedTrustMetricsService');
        
        // Calculate trust metrics for both users in parallel
        await Promise.all([
          EnhancedTrustMetricsService.recalculateUserScore(fromUserId),
          EnhancedTrustMetricsService.recalculateUserScore(toUserId)
        ]);
        
        console.log(`✅ Trust metrics updated in real-time for both users`);
      } catch (trustError) {
        // Non-blocking: trust update failure shouldn't break settlement
        console.warn('⚠️ Failed to update trust metrics (non-blocking):', trustError);
      }

      // ✅ NEW: Create personal finance entries for settlement
      try {
        // Get user names for better descriptions
        const { friends } = await import('./useUserStore');
        const userStore = friends.getState ? friends.getState() : { friends: [] };
        
        const fromUser = userStore.friends?.find(u => u.id === fromUserId);
        const toUser = userStore.friends?.find(u => u.id === toUserId);
        
        const fromUserName = fromUser?.name || 'Someone';
        const toUserName = toUser?.name || 'Someone';

        // Create expense entry for payer (fromUser)
        const paymentExpense = {
          id: `${Date.now()}_settlement_expense`,
          title: `💸 Settlement Payment to ${toUserName}`,
          amount: amount,
          currency: transaction.currency,
          category: 'other' as const,
          type: 'expense' as const,
          date: new Date(),
          description: `Settled shared expense balance with ${toUserName}`,
          isHomeCountry: false, // Assume local currency
          userId: fromUserId,
          createdAt: new Date(),
        };

        // Create income entry for receiver (toUser)
        const paymentIncome = {
          id: `${Date.now()}_settlement_income`,
          title: `💰 Settlement Received from ${fromUserName}`,
          amount: amount,
          currency: transaction.currency,
          category: 'refund' as const,
          type: 'income' as const,
          date: new Date(),
          description: `Received settlement for shared expenses from ${fromUserName}`,
          isHomeCountry: false, // Assume local currency
          userId: toUserId,
          createdAt: new Date(),
        };

        // Add both entries to personal finance
        await Promise.all([
          get().addPersonalExpense(paymentExpense),
          get().addPersonalExpense(paymentIncome)
        ]);

        console.log('✅ Settlement tracked in personal finance for both users');
      } catch (personalFinanceError) {
        console.warn('⚠️ Failed to track settlement in personal finance (non-blocking):', personalFinanceError);
        // Non-blocking - settlement transaction was still created
      }
    } catch (error) {
      console.warn('⚠️ Failed to sync settlement transaction to Firebase:', error);
      // Revert optimistic update on failure
      set((state) => ({
        transactions: state.transactions.filter(t => t.id !== transaction.id),
        // Revert balance changes
        balances: state.balances.map((b) => {
          if (b.userId === fromUserId) {
            const newOwes = { ...b.owes };
            newOwes[toUserId] = (newOwes[toUserId] || 0) + amount;
            return { ...b, owes: newOwes };
          }
          if (b.userId === toUserId) {
            const newOwedBy = { ...b.owedBy };
            newOwedBy[fromUserId] = (newOwedBy[fromUserId] || 0) + amount;
            return { ...b, owedBy: newOwedBy };
          }
          return b;
        }),
      }));
    }
  },

  addPersonalExpense: async (expense) => {
    const fbUser = useAuthStore.getState().getCurrentUser();
    if (!fbUser) {
      set({ loading: false });
      throw new Error("Sign in required to add personal expenses");
    }
    
    const ensured = {
      ...expense,
      id: Date.now().toString(),
      createdAt: new Date(),
      date: expense.date || new Date(),
      userId: expense.userId || fbUser.id,
    };

    set((state) => ({ 
      personalExpenses: [...state.personalExpenses, ensured], 
      loading: true 
    }));

    try {
      const firebaseId = await dataSyncService.createPersonalExpense(ensured);
      
      set((state) => ({
        personalExpenses: state.personalExpenses.map((e) => (e.id === ensured.id ? { ...e, id: firebaseId } : e)),
        loading: false,
      }));
      
      // ✅ NEW: Auto-update related budget if expense type is 'expense'
      if (ensured.type === 'expense') {
        const relatedBudget = get().budgets.find(b => 
          b.category === ensured.category && 
          b.userId === ensured.userId &&
          b.isHomeCountry === ensured.isHomeCountry
        );
        
        if (relatedBudget) {
          const newSpent = relatedBudget.spent + ensured.amount;
          await get().updateBudget(relatedBudget.id, {
            spent: newSpent
          });
          console.log(`✅ Budget auto-updated: ${relatedBudget.category} - spent increased by ${ensured.amount}`);
        }
      }

      // ✅ NEW: Invalidate insights cache when adding expense
      try {
        const { insightsCacheService } = await import('../services/insightsCacheService');
        insightsCacheService.invalidateUserCache(ensured.userId);
      } catch (cacheError) {
        console.warn('[PersonalExpense] Failed to invalidate insights cache:', cacheError);
      }

      // ✅ NEW: Check budgets and send alerts if needed
      if (ensured.type === 'expense') {
        try {
          const { budgetAlertService } = await import('../services/budgetAlertService');
          
          // Find budget for this category
          const relatedBudget = get().budgets.find(b => 
            b.category === ensured.category && 
            b.userId === ensured.userId &&
            b.isHomeCountry === ensured.isHomeCountry &&
            b.isActive
          );

          if (relatedBudget) {
            // Check budget and send alert if threshold crossed
            await budgetAlertService.checkBudgetAndAlert(
              ensured.userId,
              relatedBudget,
              get().personalExpenses,
              get().expenses,
              get().transactions
            );
          }
        } catch (alertError) {
          console.warn('[PersonalExpense] Failed to check budget alerts (non-blocking):', alertError);
        }
      }

      // ✅ NEW: Auto-allocate income to goals if enabled
      if (ensured.type === 'income') {
        try {
          const { goalAutoProgressService } = await import('../services/goalAutoProgressService');
          
          // Process income and allocate to goals based on rules
          const results = await goalAutoProgressService.processIncomeForGoals(
            ensured.userId,
            ensured
          );

          if (results.length > 0) {
            console.log(`✅ Auto-allocated income to ${results.length} goal(s)`);
            // Results will include notifications, so no need for extra UI feedback here
          }
        } catch (goalError) {
          console.warn('[PersonalExpense] Failed to auto-allocate to goals (non-blocking):', goalError);
        }
      }
      
    } catch (error) {
      console.error('❌ Failed to add personal expense to Firebase:', error);
      console.error('❌ Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });
      
      set((state) => ({
        personalExpenses: state.personalExpenses.filter((e) => e.id !== ensured.id),
        loading: false,
      }));
      console.warn("⚠️ Failed to add personal expense:", error);
      throw error;
    }
  },

  updatePersonalExpense: async (expenseId, updates) => {
    const fbUser = useAuthStore.getState().getCurrentUser();
    if (!fbUser) {
      set({ loading: false });
      throw new Error("Sign in required to update personal expenses");
    }
    
    const prevExpenses = get().personalExpenses;
    const oldExpense = get().personalExpenses.find(e => e.id === expenseId);
    
    set((state) => ({
      personalExpenses: state.personalExpenses.map((e) => (e.id === expenseId ? { ...e, ...updates } : e)),
      loading: true,
    }));

    try {
      await dataSyncService.updatePersonalExpense(expenseId, updates);
      
      // ✅ NEW: Auto-update related budget if amount or category changed
      if (oldExpense && oldExpense.type === 'expense') {
        const amountChanged = updates.amount !== undefined && updates.amount !== oldExpense.amount;
        const categoryChanged = updates.category !== undefined && updates.category !== oldExpense.category;
        
        if (amountChanged || categoryChanged) {
          // Remove old amount from old category budget
          const oldBudget = get().budgets.find(b => 
            b.category === oldExpense.category && 
            b.userId === oldExpense.userId &&
            b.isHomeCountry === oldExpense.isHomeCountry
          );
          
          if (oldBudget) {
            const newOldSpent = Math.max(0, oldBudget.spent - oldExpense.amount);
            await get().updateBudget(oldBudget.id, { spent: newOldSpent });
          }
          
          // Add new amount to new category budget
          const newCategory = updates.category || oldExpense.category;
          const newAmount = updates.amount || oldExpense.amount;
          const newBudget = get().budgets.find(b => 
            b.category === newCategory && 
            b.userId === oldExpense.userId &&
            b.isHomeCountry === oldExpense.isHomeCountry
          );
          
          if (newBudget) {
            const newNewSpent = newBudget.spent + newAmount;
            await get().updateBudget(newBudget.id, { spent: newNewSpent });
            console.log(`✅ Budget auto-updated after expense edit`);
          }
        }
      }

      // ✅ NEW: Invalidate insights cache when updating expense
      if (oldExpense) {
        try {
          const { insightsCacheService } = await import('../services/insightsCacheService');
          insightsCacheService.invalidateUserCache(oldExpense.userId);
        } catch (cacheError) {
          console.warn('[PersonalExpense] Failed to invalidate insights cache:', cacheError);
        }
      }
      
      set((state) => ({ loading: false }));
    } catch (error) {
      set({ personalExpenses: prevExpenses, loading: false });
      console.warn("⚠️ Failed to update personal expense:", error);
    }
  },

  deletePersonalExpense: async (expenseId) => {
    const fbUser = useAuthStore.getState().getCurrentUser();
    if (!fbUser) {
      set({ loading: false });
      throw new Error("Sign in required to delete personal expenses");
    }
    
    const prevExpenses = get().personalExpenses;
    const expenseToDelete = get().personalExpenses.find(e => e.id === expenseId);
    
    set((state) => ({
      personalExpenses: state.personalExpenses.filter((e) => e.id !== expenseId),
      loading: true,
    }));

    try {
      await dataSyncService.deletePersonalExpense(expenseId);
      
      // ✅ NEW: Auto-update related budget by removing deleted expense amount
      if (expenseToDelete && expenseToDelete.type === 'expense') {
        const relatedBudget = get().budgets.find(b => 
          b.category === expenseToDelete.category && 
          b.userId === expenseToDelete.userId &&
          b.isHomeCountry === expenseToDelete.isHomeCountry
        );
        
        if (relatedBudget) {
          const newSpent = Math.max(0, relatedBudget.spent - expenseToDelete.amount);
          await get().updateBudget(relatedBudget.id, { spent: newSpent });
          console.log(`✅ Budget auto-updated after expense deletion: ${relatedBudget.category} - spent decreased by ${expenseToDelete.amount}`);
        }
      }

      // ✅ NEW: Invalidate insights cache when deleting expense
      if (expenseToDelete) {
        try {
          const { insightsCacheService } = await import('../services/insightsCacheService');
          insightsCacheService.invalidateUserCache(expenseToDelete.userId);
        } catch (cacheError) {
          console.warn('[PersonalExpense] Failed to invalidate insights cache:', cacheError);
        }
      }
      
      set((state) => ({ loading: false }));
    } catch (error) {
      set({ personalExpenses: prevExpenses, loading: false });
      console.warn("⚠️ Failed to delete personal expense:", error);
    }
  },

  addBudget: async (budget) => {
    const ensured = {
      ...budget,
      id: Date.now().toString(),
      createdAt: new Date(),
    };

    set((state) => ({ budgets: [...state.budgets, ensured], loading: true }));

    try {
      const firebaseId = await dataSyncService.createBudget(ensured);
      set((state) => ({
        budgets: state.budgets.map((b) => (b.id === ensured.id ? { ...b, id: firebaseId } : b)),
        loading: false,
      }));
    } catch (error) {
      set({ budgets: get().budgets.filter((b) => b.id !== ensured.id), loading: false });
      console.warn("⚠️ Failed to add budget:", error);
    }
  },

  updateBudget: async (budgetId, updates) => {
    const prevBudgets = get().budgets;
    set((state) => ({
      budgets: state.budgets.map((b) => (b.id === budgetId ? { ...b, ...updates } : b)),
      loading: true,
    }));

    try {
      await dataSyncService.updateBudget(budgetId, updates);
      set((state) => ({ loading: false }));
    } catch (error) {
      set({ budgets: prevBudgets, loading: false });
      console.warn("⚠️ Failed to update budget:", error);
    }
  },

  deleteBudget: async (budgetId) => {
    const prevBudgets = get().budgets;
    set((state) => ({ budgets: state.budgets.filter((b) => b.id !== budgetId), loading: true }));

    try {
      await dataSyncService.deleteBudget(budgetId);
      set((state) => ({ loading: false }));
    } catch (error) {
      set({ budgets: prevBudgets, loading: false });
      console.warn("⚠️ Failed to delete budget:", error);
    }
  },

  loadBudgetsFromFirebase: async (userId: string) => {
    try {
      const fbUser = useAuthStore.getState().getCurrentUser();
      if (!fbUser) {
        console.warn("⚠️ No Firebase user found, cannot load budgets");
        set({ loading: false });
        return;
      }
      const firebaseUID = fbUser.id;
      const budgets = await dataSyncService.getBudgets(firebaseUID);
      set({ budgets, loading: false });
    } catch (error) {
      console.warn("⚠️ Failed to load budgets from Firebase:", error);
      set({ loading: false });
    }
  },

  loadPersonalExpensesFromFirebase: async (userId: string) => {
    try {
      const fbUser = useAuthStore.getState().getCurrentUser();
      if (!fbUser) {
        console.warn("⚠️ No Firebase user found, cannot load personal expenses");
        set({ loading: false });
        return;
      }
      const firebaseUID = fbUser.id;
      const personalExpenses = await dataSyncService.getPersonalExpenses(firebaseUID);
      set({ personalExpenses, loading: false });
    } catch (error) {
      console.warn("⚠️ Failed to load personal expenses from Firebase:", error);
      set({ loading: false });
    }
  },

  subscribeCoreData: (userId: string) => {
    try {
      // Get current Firebase user to ensure proper authentication
      const fbUser = useAuthStore.getState().getCurrentUser();
      if (!fbUser) {
        console.warn("⚠️ No Firebase user found, cannot subscribe to data");
        return;
      }

      // Use Firebase UID for all subscriptions
      const firebaseUID = fbUser.id;
      // Development logging removed for production

      // Clear existing subscriptions
      coreUnsubs.forEach((u) => u());
      coreUnsubs = [];

      let warned = false;
      const onPermError = (err: any) => {
        if (!warned) {
          warned = true;
          try {
            useUIStore
              .getState()
              .showBanner({ type: "warning", message: "Limited permissions. Showing local data only." });
          } catch {}
        }
        console.warn("⚠️ Subscription permission error:", err?.message || err);
      };

      // Load initial data first, then set up subscriptions
      const loadInitialData = async () => {
        try {
          console.log('🚀 [subscribeCoreData] Starting initial data load for user:', firebaseUID);
          const startTime = Date.now();
          
          // Load personal expenses
          console.log('📊 [subscribeCoreData] Loading personal expenses...');
          const personalExpenses = await dataSyncService.getPersonalExpenses(firebaseUID);
          console.log(`✅ [subscribeCoreData] Personal expenses loaded: ${personalExpenses.length} items`);
          set({ personalExpenses });
          
          // Load budgets
          console.log('📊 [subscribeCoreData] Loading budgets...');
          const budgets = await dataSyncService.getBudgets(firebaseUID);
          console.log(`✅ [subscribeCoreData] Budgets loaded: ${budgets.length} items`);
          set({ budgets });
          
          // Load financial goals
          console.log('📊 [subscribeCoreData] Loading financial goals...');
          const financialGoals = await dataSyncService.getFinancialGoals(firebaseUID);
          console.log(`✅ [subscribeCoreData] Financial goals loaded: ${financialGoals.length} items`);
          set({ financialGoals });
          
          // Load settlements
          console.log('📊 [subscribeCoreData] Loading settlements...');
          const settlements = await dataSyncService.getSettlements(firebaseUID);
          console.log(`✅ [subscribeCoreData] Settlements loaded: ${settlements.length} items`);
          set({ transactions: settlements });
          
          // Load expenses (shared expenses) - FIXED QUERY
          console.log('📊 [subscribeCoreData] Loading shared expenses...');
          const expenses = await dataSyncService.getExpenses(firebaseUID);
          console.log(`✅ [subscribeCoreData] Shared expenses loaded: ${expenses.length} items`);
          
          if (expenses.length > 0) {
            console.log('📋 [subscribeCoreData] Sample expenses:', expenses.slice(0, 3).map(e => ({
              id: e.id,
              title: e.title,
              amount: e.amount,
              paidBy: e.paidBy,
              splitBetween: e.splitBetween
            })));
          }
          
          set({ expenses, balances: calculateBalancesFromExpenses(expenses) });
          
          const loadTime = Date.now() - startTime;
          console.log(`🎉 [subscribeCoreData] Initial data loading completed in ${loadTime}ms`);
          console.log(`📊 [subscribeCoreData] Summary: ${personalExpenses.length} personal, ${expenses.length} shared, ${budgets.length} budgets, ${financialGoals.length} goals`);
        } catch (error) {
          console.error("❌ [subscribeCoreData] Failed to load initial data:", error);
          console.error("❌ [subscribeCoreData] Error details:", {
            message: error instanceof Error ? error.message : String(error),
            code: (error as any)?.code,
            userId: firebaseUID
          });
        }
      };

      // Load initial data
      loadInitialData();

      // Set up real-time subscriptions
      console.log('📡 [subscribeCoreData] Setting up real-time listeners...');
      
      const unsubExpenses = dataSyncService.onExpensesChange(
        firebaseUID,
        (expenses) => {
          console.log(`🔔 [Expense Listener] Received ${expenses.length} expenses`);
          set({ expenses, balances: calculateBalancesFromExpenses(expenses) });
        }
      );
      
      const unsubPersonal = dataSyncService.onPersonalExpensesChange(
        firebaseUID,
        (items) => {
          console.log(`🔔 [Personal Expense Listener] Received ${items.length} personal expenses`);
          set({ personalExpenses: items });
        }
      );
      
      const unsubBudgets = dataSyncService.onBudgetsChange(
        firebaseUID,
        (items) => {
          console.log(`🔔 [Budget Listener] Received ${items.length} budgets`);
          set({ budgets: items });
        }
      );
      
      const unsubGoals = dataSyncService.onFinancialGoalsChange(
        firebaseUID,
        (items) => {
          console.log(`🔔 [Goals Listener] Received ${items.length} goals`);
          set({ financialGoals: items });
        }
      );
      
      const unsubSettle = dataSyncService.onSettlementsChange(
        firebaseUID,
        (txs) => {
          console.log(`🔔 [Settlement Listener] Received ${txs.length} settlements`);
          set({ transactions: txs });
        }
      );
      
      coreUnsubs = [unsubExpenses, unsubPersonal, unsubBudgets, unsubGoals, unsubSettle];
      console.log('✅ [subscribeCoreData] All 5 real-time listeners active');
    } catch (e) {
      console.warn("⚠️ Failed to subscribe core data:", e);
    }
  },

  unsubscribeCoreData: () => {
    coreUnsubs.forEach((u) => u());
    coreUnsubs = [];
  },

  addGoal: async (goal) => {
    const fbUser = useAuthStore.getState().getCurrentUser();
    if (!fbUser) {
      set({ loading: false });
      throw new Error("Sign in required to add goals");
    }
    
    console.log('🎯 [addGoal] Creating goal for user:', fbUser.id);
    
    const ensured: FinancialGoal = {
      ...goal,
      id: goal.id || Date.now().toString(),
      userId: goal.userId || fbUser.id,
      createdAt: goal.createdAt || new Date(),
      currentAmount: goal.currentAmount || 0,
      isCompleted: goal.isCompleted || false,
    };
    
    const newGoals = [...get().financialGoals, ensured];
    set({
      financialGoals: newGoals,
      loading: true,
    });

    try {
      // Create goal in Firebase and get the generated ID
      const firebaseId = await dataSyncService.createFinancialGoal(ensured);
      
      // Update local goal with Firebase ID
      const updatedGoal = { ...ensured, id: firebaseId };
      set((state) => ({
        financialGoals: state.financialGoals.map(g => g.id === ensured.id ? updatedGoal : g),
        loading: false,
      }));
      
      console.log('✅ Goal created successfully:', firebaseId);
    } catch (error) {
      // Revert local changes on Firebase error
      set({ financialGoals: get().financialGoals.filter(g => g.id !== ensured.id), loading: false });
      console.error('❌ Failed to create goal:', error);
      throw error;
    }
  },

  updateGoal: async (goalId, updates) => {
    const fbUser = useAuthStore.getState().getCurrentUser();
    if (!fbUser) {
      throw new Error("Sign in required to update goals");
    }
    
    const prevGoals = get().financialGoals;
    const goalToUpdate = prevGoals.find(g => g.id === goalId);
    if (!goalToUpdate) {
      throw new Error("Goal not found");
    }
    
    const updatedGoal = { ...goalToUpdate, ...updates };
    
    set((state) => ({
      financialGoals: state.financialGoals.map((g) => (g.id === goalId ? updatedGoal : g)),
      loading: true,
    }));

    try {
      await dataSyncService.updateFinancialGoal(goalId, updates);
      set({ loading: false });
      console.log('✅ Goal updated successfully:', goalId);
    } catch (error) {
      // Revert local changes on Firebase error
      set({ financialGoals: prevGoals, loading: false });
      console.error('❌ Failed to update goal:', error);
      throw error;
    }
  },

  deleteGoal: async (goalId) => {
    const fbUser = useAuthStore.getState().getCurrentUser();
    if (!fbUser) {
      throw new Error("Sign in required to delete goals");
    }
    
    const prevGoals = get().financialGoals;
    const goalToDelete = prevGoals.find(g => g.id === goalId);
    if (!goalToDelete) {
      throw new Error("Goal not found");
    }
    
    set((state) => ({
      financialGoals: state.financialGoals.filter((g) => g.id !== goalId),
      loading: true,
    }));

    try {
      await dataSyncService.deleteFinancialGoal(goalId);
      set({ loading: false });
      console.log('✅ Goal deleted successfully:', goalId);
    } catch (error) {
      // Revert local changes on Firebase error
      set({ financialGoals: prevGoals, loading: false });
      console.error('❌ Failed to delete goal:', error);
      throw error;
    }
  },

  addProgressToGoal: (goalId, amount) =>
    set((state) => ({
      financialGoals: state.financialGoals.map((g) => {
        if (g.id === goalId) {
          const newCurrentAmount = (g.currentAmount || 0) + amount;
          const newProgress = g.targetAmount > 0 ? (newCurrentAmount / g.targetAmount) * 100 : 0;
          const isCompleted = newProgress >= 100;
          
          return {
            ...g,
            currentAmount: newCurrentAmount,
            progress: newProgress,
            isCompleted,
            status: isCompleted ? 'completed' as const : g.status,
            updatedAt: new Date()
          };
        }
        return g;
      }),
    })),

  addInsight: (insight) =>
    set((state) => ({
      spendingInsights: [...state.spendingInsights, insight],
    })),

  markInsightAsRead: (insightId) =>
    set((state) => ({
      spendingInsights: state.spendingInsights.map((i) => (i.id === insightId ? { ...i, isRead: true } : i)),
    })),

  generateInsights: async (userId, isHomeCountry = false) => {
    try {
      console.log('[Insights] Generating insights for user:', userId, 'mode:', isHomeCountry ? 'home' : 'local');
      
      // Get user's personal expenses for the specified mode
      const { personalExpenses } = get();
      const userExpenses = personalExpenses.filter(
        e => e.userId === userId && e.isHomeCountry === isHomeCountry
      );

      if (userExpenses.length === 0) {
        console.log('[Insights] No expenses found for user');
        return;
      }

      // Calculate totals
      const totalIncome = userExpenses
        .filter(e => e.type === 'income')
        .reduce((sum, e) => sum + e.amount, 0);
      
      const totalExpenses = userExpenses
        .filter(e => e.type === 'expense')
        .reduce((sum, e) => sum + e.amount, 0);

      const insights: SpendingInsight[] = [];

      // Insight 1: Spending vs Income
      if (totalExpenses > totalIncome) {
        insights.push({
          id: `overspending_${Date.now()}`,
          type: 'warning',
          title: 'Spending More Than Income',
          description: `You're spending $${(totalExpenses - totalIncome).toFixed(2)} more than your income. Consider reducing expenses.`,
          category: 'general',
          amount: totalExpenses - totalIncome,
          createdAt: new Date(),
          isRead: false,
          userId,
          isHomeCountry
        });
      } else if (totalIncome > 0) {
        const savingsRate = ((totalIncome - totalExpenses) / totalIncome) * 100;
        if (savingsRate > 20) {
          insights.push({
            id: `good_savings_${Date.now()}`,
            type: 'achievement',
            title: 'Excellent Savings Rate',
            description: `You're saving ${savingsRate.toFixed(1)}% of your income! Keep up the great work!`,
            category: 'general',
            percentage: savingsRate,
            createdAt: new Date(),
            isRead: false,
            userId,
            isHomeCountry
          });
        }
      }

      // Insight 2: Top spending category
      const categoryTotals: Record<string, number> = {};
      userExpenses
        .filter(e => e.type === 'expense')
        .forEach(e => {
          categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
        });

      const topCategory = Object.entries(categoryTotals)
        .sort(([, a], [, b]) => b - a)[0];

      if (topCategory && totalExpenses > 0) {
        const [category, amount] = topCategory;
        const percentage = (amount / totalExpenses) * 100;
        
        if (percentage > 30) {
          insights.push({
            id: `top_category_${Date.now()}`,
            type: 'tip',
            title: `High ${category} Spending`,
            description: `${category} accounts for ${percentage.toFixed(1)}% of your spending. Consider setting a budget to track this category.`,
            category,
            amount,
            percentage,
            createdAt: new Date(),
            isRead: false,
            userId,
            isHomeCountry
          });
        }
      }

      // Insight 3: Recurring transactions reminder
      const recurringExpenses = userExpenses.filter(e => e.isRecurring);
      if (recurringExpenses.length > 0) {
        const recurringTotal = recurringExpenses.reduce((sum, e) => sum + e.amount, 0);
        insights.push({
          id: `recurring_${Date.now()}`,
          type: 'tip',
          title: 'Recurring Transactions',
          description: `You have ${recurringExpenses.length} recurring transaction(s) totaling $${recurringTotal.toFixed(2)} per month.`,
          category: 'general',
          amount: recurringTotal,
          createdAt: new Date(),
          isRead: false,
          userId,
          isHomeCountry
        });
      }

      // Update store with new insights
      set({ spendingInsights: insights });

      // ✅ NEW: Cache the generated insights
      try {
        const { insightsCacheService } = await import('../services/insightsCacheService');
        const totalAmount = userExpenses.reduce((sum, e) => sum + e.amount, 0);
        
        await insightsCacheService.setInsightsInCache(
          userId,
          isHomeCountry ? 'home' : 'local',
          userExpenses.length,
          totalAmount,
          insights
        );
      } catch (cacheError) {
        console.warn('[Insights] Failed to cache insights:', cacheError);
      }

      console.log(`[Insights] Generated ${insights.length} insights for user`);
    } catch (error) {
      console.error('[Insights] Failed to generate insights:', error);
    }
  },

  getGroupExpenses: (groupId) => get().expenses.filter((e) => e.groupId === groupId),

  getUserBalance: (userId) => get().balances.find((b) => b.userId === userId) || null,

  getTotalOwed: (userId, friends) => {
    const balance = get().getUserBalance(userId);
    if (!balance) {
      console.log('🔍 [getTotalOwed] No balance found for user:', userId, 'balances:', get().balances.length);
      return 0;
    }
    const total = Object.values(balance.owedBy).reduce((sum, amount) => sum + amount, 0);
    console.log('🔍 [getTotalOwed] User:', userId, 'Balance:', balance, 'Total owed:', total);
    return total;
  },

  getTotalOwing: (userId, friends) => {
    const balance = get().getUserBalance(userId);
    if (!balance) {
      console.log('🔍 [getTotalOwing] No balance found for user:', userId, 'balances:', get().balances.length);
      return 0;
    }
    const total = Object.values(balance.owes).reduce((sum, amount) => sum + amount, 0);
    console.log('🔍 [getTotalOwing] User:', userId, 'Balance:', balance, 'Total owing:', total);
    return total;
  },

  getDetailedUserBalance: (userId) => {
    const state = get();
    const balance = state.balances.find((b) => b.userId === userId);
    if (!balance) {
      return {
        totalOwed: 0,
        totalOwing: 0,
        balanceByPerson: [],
      };
    }

    const balanceByPerson: Array<{
      userId: string;
      amount: number;
      type: "owes" | "owed";
      sharedExpenses: Expense[];
      groups: string[];
    }> = [];

    // Process people who owe this user
    Object.entries(balance.owedBy).forEach(([debtorId, amount]) => {
      const sharedExpenses = state.expenses.filter(
        (expense) =>
          !expense.isDraft &&
          ((expense.paidBy === userId && expense.splitBetween.includes(debtorId)) ||
            (expense.paidBy === debtorId && expense.splitBetween.includes(userId))),
      );

      const groups = [
        ...new Set(sharedExpenses.map((e) => e.groupId).filter((g): g is string => Boolean(g))),
      ] as string[];

      balanceByPerson.push({
        userId: debtorId,
        amount,
        type: "owed" as const,
        sharedExpenses,
        groups,
      });
    });

    // Process people this user owes
    Object.entries(balance.owes).forEach(([creditorId, amount]) => {
      const sharedExpenses = state.expenses.filter(
        (expense) =>
          !expense.isDraft &&
          ((expense.paidBy === userId && expense.splitBetween.includes(creditorId)) ||
            (expense.paidBy === creditorId && expense.splitBetween.includes(userId))),
      );

      const groups = [
        ...new Set(sharedExpenses.map((e) => e.groupId).filter((g): g is string => Boolean(g))),
      ] as string[];

      balanceByPerson.push({
        userId: creditorId,
        amount,
        type: "owes" as const,
        sharedExpenses,
        groups,
      });
    });

    return {
      totalOwed: Object.values(balance.owedBy).reduce((sum, amount) => sum + amount, 0),
      totalOwing: Object.values(balance.owes).reduce((sum, amount) => sum + amount, 0),
      balanceByPerson,
    };
  },

  // Personal balance management functions
  getPersonalBalance: (userId) => {
    return calculatePersonalBalance(get().personalExpenses, userId);
  },

  getPersonalExpensesSummary: (userId) => {
    return getPersonalExpensesSummary(get().personalExpenses, userId);
  },

  recalculateAllBalances: () => {
    // Development logging removed for production
    set((state) => {
      const newBalances = calculateBalancesFromExpenses(state.expenses);
              // Development logging removed for production
      return { balances: newBalances };
    });
  },

  reconcileLocalData: async (userId: string) => {
    try {
      // Get current Firebase user to ensure proper authentication
      const fbUser = useAuthStore.getState().getCurrentUser();
      if (!fbUser) {
        console.warn("⚠️ No Firebase user found, cannot reconcile data");
        return;
      }
      const firebaseUID = fbUser.id;
      // Development logging removed for production

      if (!firebaseUID) return;
      const state = get();
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;

      // Budgets
      for (const b of state.budgets) {
        if (b.userId !== firebaseUID && new Date(b.createdAt).getTime() >= cutoff) {
          try {
            const newId = await dataSyncService.createBudget({ ...b, userId: firebaseUID });
            set((s) => ({
              budgets: s.budgets.map((x) => (x.id === b.id ? { ...x, id: newId, userId: firebaseUID } : x)),
            }));
          } catch (e) {
            // Development logging removed for production
          }
        }
      }

      // Goals
      for (const g of state.financialGoals) {
        if (g.userId !== firebaseUID && new Date(g.createdAt).getTime() >= cutoff) {
          try {
            const newId = await dataSyncService.createFinancialGoal({ ...g, userId: firebaseUID });
            set((s) => ({
              financialGoals: s.financialGoals.map((x) =>
                x.id === g.id ? { ...x, id: newId, userId: firebaseUID } : x,
              ),
            }));
          } catch (e) {
            // Development logging removed for production
          }
        }
      }

      // Personal expenses
      for (const p of state.personalExpenses) {
        if (p.userId !== firebaseUID && new Date(p.createdAt).getTime() >= cutoff) {
          try {
            const newId = await dataSyncService.createPersonalExpense({ ...p, userId: firebaseUID });
            set((s) => ({
              personalExpenses: s.personalExpenses.map((x) =>
                x.id === p.id ? { ...x, id: newId, userId: firebaseUID } : x,
              ),
            }));
          } catch (e) {
            // Development logging removed for production
          }
        }
      }
    } catch (e) {
      console.warn("⚠️ Failed to reconcile local data:", e);
    }
  },
}));
