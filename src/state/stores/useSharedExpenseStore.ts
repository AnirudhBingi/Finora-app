/**
 * @fileoverview Shared Expense Store
 * 
 * Manages shared expenses and balance calculations between users.
 * Extracted from useExpenseStore.ts for better modularity.
 * 
 * Responsibilities:
 * - Shared expense CRUD operations
 * - Balance calculations (who owes whom)
 * - Settlement tracking
 * - Group expense management
 * 
 * @module useSharedExpenseStore
 * @version 2.0.0
 * @since 2025-10-20
 */

import { create } from "zustand";
import { Expense, Balance, Transaction, User } from "../../types";
import { listenerManager } from "../managers/ListenerManager";
import { markActionComplete as markOnboardingActionComplete } from "../../utils/onboardingState";
import { advancedFeaturesService } from "../../services/facade/advancedFeaturesService";
import { billchopService } from "../../services/facade/billchopService";
import { personalFinanceService } from "../../services/facade/personalFinanceService";
import { calculateIndividualAmounts } from "../../utils/balanceCalculator";

const getAuthStore = () => require("../useAuthStore").useAuthStore;

/**
 * Balance calculation utility
 * 
 * Calculates who owes whom based on shared expenses.
 * Automatically nets out mutual debts (if A owes B $50 and B owes A $30, result is A owes B $20).
 */
type ExpenseEdge = { fromUserId: string; toUserId: string; amount: number };
type ExpenseLedger = Record<string, ExpenseEdge[]>;
type ExpenseSignatureMap = Record<string, string>;
const EPSILON = 0.0001;

const normalizeRecordEntries = (record?: Record<string, number>): Array<[string, number]> => {
  if (!record) {
    return [];
  }
  return Object.keys(record)
    .sort()
    .map((key) => [key, Number((record[key] ?? 0).toFixed(4))]);
};

const computeExpenseSignature = (expense: Expense): string => {
  const splitBetween = [...(expense.splitBetween ?? [])].sort();
  return JSON.stringify({
    amount: Number((expense.amount ?? 0).toFixed(2)),
    paidBy: expense.paidBy ?? null,
    splitBetween,
    splitMethod: expense.splitMethod ?? "equal",
    splitPercentages: normalizeRecordEntries(expense.splitPercentages),
    splitAmounts: normalizeRecordEntries(expense.splitAmounts),
    isDraft: expense.isDraft ?? false,
    currency: expense.currency ?? null,
  });
};

const computeExpenseEdges = (expense: Expense): ExpenseEdge[] => {
  if (expense.isDraft) {
    return [];
  }

  const { paidBy, splitBetween } = expense;
  if (!paidBy || !splitBetween || splitBetween.length === 0 || !expense.amount) {
    return [];
  }

  const uniqueParticipants = Array.from(new Set(splitBetween)).filter((userId) => userId !== paidBy);
  if (uniqueParticipants.length === 0) {
    return [];
  }

  // ✅ FIXED: Use calculateIndividualAmounts to handle rideshare expenses correctly
  // This ensures give_ride charges full amount per passenger, split_ride splits equally, etc.
  const individualAmounts = calculateIndividualAmounts(expense);

  return uniqueParticipants
    .map((userId) => ({
      fromUserId: userId,
      toUserId: paidBy,
      amount: Math.max(0, individualAmounts[userId] || 0),
    }))
    .filter((edge) => edge.amount > EPSILON);
};

const toBalanceMap = (balances: Balance[]): Record<string, Balance> => {
  return balances.reduce<Record<string, Balance>>((map, balance) => {
    map[balance.userId] = {
      userId: balance.userId,
      owes: { ...balance.owes },
      owedBy: { ...balance.owedBy },
    };
    return map;
  }, {});
};

const cleanEntry = (entry: Balance) => {
  Object.keys(entry.owes).forEach((userId) => {
    if (Math.abs(entry.owes[userId]) < EPSILON) {
      delete entry.owes[userId];
    } else {
      entry.owes[userId] = Number(entry.owes[userId].toFixed(2));
    }
  });
  Object.keys(entry.owedBy).forEach((userId) => {
    if (Math.abs(entry.owedBy[userId]) < EPSILON) {
      delete entry.owedBy[userId];
    } else {
      entry.owedBy[userId] = Number(entry.owedBy[userId].toFixed(2));
    }
  });
};

const removeEntryIfEmpty = (map: Record<string, Balance>, userId: string) => {
  const entry = map[userId];
  if (!entry) {
    return;
  }

  if (Object.keys(entry.owes).length === 0 && Object.keys(entry.owedBy).length === 0) {
    delete map[userId];
  }
};

const ensureBalanceEntry = (map: Record<string, Balance>, userId: string): Balance => {
  if (!map[userId]) {
    map[userId] = {
      userId,
      owes: {},
      owedBy: {},
    };
  }
  return map[userId];
};

const netPair = (map: Record<string, Balance>, userA: string, userB: string) => {
  const entryA = ensureBalanceEntry(map, userA);
  const entryB = ensureBalanceEntry(map, userB);

  const owesAB = entryA.owes[userB] || 0;
  const owedByAB = entryA.owedBy[userB] || 0;

  const net = owesAB - owedByAB;

  if (Math.abs(net) < EPSILON) {
    delete entryA.owes[userB];
    delete entryA.owedBy[userB];
    delete entryB.owes[userA];
    delete entryB.owedBy[userA];
  } else if (net > 0) {
    entryA.owes[userB] = Number(net.toFixed(2));
    delete entryA.owedBy[userB];
    entryB.owedBy[userA] = Number(net.toFixed(2));
    delete entryB.owes[userA];
  } else {
    const amount = Number(Math.abs(net).toFixed(2));
    entryA.owedBy[userB] = amount;
    delete entryA.owes[userB];
    entryB.owes[userA] = amount;
    delete entryB.owedBy[userA];
  }

  cleanEntry(entryA);
  cleanEntry(entryB);
  removeEntryIfEmpty(map, userA);
  removeEntryIfEmpty(map, userB);
};

const applyEdgeToBalanceMap = (map: Record<string, Balance>, edge: ExpenseEdge, direction: 1 | -1) => {
  const delta = Number((edge.amount * direction).toFixed(2));
  if (Math.abs(delta) < EPSILON) {
    return;
  }

  const fromEntry = ensureBalanceEntry(map, edge.fromUserId);
  const toEntry = ensureBalanceEntry(map, edge.toUserId);

  fromEntry.owes[edge.toUserId] = Number(((fromEntry.owes[edge.toUserId] || 0) + delta).toFixed(2));
  toEntry.owedBy[edge.fromUserId] = Number(((toEntry.owedBy[edge.fromUserId] || 0) + delta).toFixed(2));

  cleanEntry(fromEntry);
  cleanEntry(toEntry);

  netPair(map, edge.fromUserId, edge.toUserId);
};

const balanceMapToArray = (map: Record<string, Balance>): Balance[] => {
  return Object.values(map).filter((entry) => {
    cleanEntry(entry);
    return Object.keys(entry.owes).length > 0 || Object.keys(entry.owedBy).length > 0;
  });
};

const applyEdgesToBalances = (balances: Balance[], edges: ExpenseEdge[], direction: 1 | -1): Balance[] => {
  if (!edges.length) {
    return balances;
  }

  const map = toBalanceMap(balances);
  edges.forEach((edge) => applyEdgeToBalanceMap(map, edge, direction));
  return balanceMapToArray(map);
};

const rebuildFromExpenses = (expenses: Expense[]): { balances: Balance[]; expenseLedger: ExpenseLedger; expenseSignatures: ExpenseSignatureMap } => {
  const ledger: ExpenseLedger = {};
  const signatures: ExpenseSignatureMap = {};
  const map: Record<string, Balance> = {};

  expenses.forEach((expense) => {
    signatures[expense.id] = computeExpenseSignature(expense);
    const edges = computeExpenseEdges(expense);
    if (edges.length > 0) {
      ledger[expense.id] = edges;
      edges.forEach((edge) => applyEdgeToBalanceMap(map, edge, 1));
    }
  });

  return {
    balances: balanceMapToArray(map),
    expenseLedger: ledger,
    expenseSignatures: signatures,
  };
};

/**
 * Shared Expense Store State
 */
interface SharedExpenseState {
  // State
  expenses: Expense[];
  balances: Balance[];
  transactions: Transaction[];
  expenseLedger: ExpenseLedger;
  expenseSignatures: ExpenseSignatureMap;
  loading: boolean;

  // Expense Actions
  addExpense: (expense: Expense) => Promise<void>;
  updateExpense: (expenseId: string, updates: Partial<Expense>) => Promise<void>;
  deleteExpense: (expenseId: string) => Promise<void>;
  publishDraftExpense: (expenseId: string) => void;

  // Balance Actions
  updateBalance: (userId: string, balance: Partial<Balance>) => void;
  settleBalance: (fromUserId: string, toUserId: string, amount: number) => Promise<void>;
  recalculateBalances: () => void;

  // Getters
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

  // Listener Management
  subscribeToExpenses: (userId: string) => () => void;
  subscribeToSettlements: (userId: string) => () => void;
}

/**
 * Shared Expense Store
 * 
 * Handles all shared expense operations with optimized listener management.
 * 
 * @example
 * ```typescript
 * const { expenses, addExpense, getTotalOwed } = useSharedExpenseStore();
 * 
 * // Add a new shared expense
 * await addExpense({
 *   title: "Dinner",
 *   amount: 100,
 *   paidBy: userId,
 *   splitBetween: [userId, friend1Id, friend2Id]
 * });
 * 
 * // Get balance
 * const owed = getTotalOwed(userId, friends);
 * ```
 */
export const useSharedExpenseStore = create<SharedExpenseState>((set, get) => ({
  // Initial State
  expenses: [],
  balances: [],
  transactions: [],
  expenseLedger: {},
  expenseSignatures: {},
  loading: false,

  /**
   * Add a new shared expense
   * 
   * Uses optimistic updates for instant UI feedback.
   * Automatically recalculates balances.
   */
  addExpense: async (expense) => {
    const fbUser = getAuthStore().getState().getCurrentUser();
    if (!fbUser) {
      throw new Error("Authentication required");
    }

    // ✅ CRITICAL: Set default dueDate for settlement timeliness calculation (7 days from creation)
    const createdAt = expense.createdAt || new Date();
    const defaultDueDate = expense.dueDate || (() => {
      const due = new Date(createdAt);
      due.setDate(due.getDate() + 7); // Default: 7 days to settle
      return due;
    })();

    const ensured: Expense = {
      ...expense,
      id: expense.id || Date.now().toString(),
      createdBy: expense.createdBy || fbUser.id,
      paidBy: expense.paidBy || fbUser.id,
      splitBetween: Array.from(new Set([...(expense.splitBetween || []), expense.paidBy || fbUser.id, fbUser.id])),
      currency: expense.currency || "USD",
      category: expense.category || "other",
      date: expense.date || new Date(),
      createdAt: createdAt,
      dueDate: defaultDueDate, // ✅ CRITICAL: Set dueDate for reliability scoring
      status: expense.status || 'pending', // Default status
      isDraft: expense.isDraft ?? false,
      title: expense.title || "Untitled Expense",
      amount: expense.amount || 0,
    };

    // Optimistic update
    const expenseEdges = computeExpenseEdges(ensured);
    const expenseSignature = computeExpenseSignature(ensured);

    set((state) => {
      const newExpenses = [...state.expenses, ensured];
      const newLedger: ExpenseLedger = { ...state.expenseLedger };
      if (expenseEdges.length > 0) {
        newLedger[ensured.id] = expenseEdges;
      } else {
        delete newLedger[ensured.id];
      }

      return {
        expenses: newExpenses,
        balances: applyEdgesToBalances(state.balances, expenseEdges, 1),
        expenseLedger: newLedger,
        expenseSignatures: {
          ...state.expenseSignatures,
          [ensured.id]: expenseSignature,
        },
        loading: true,
      };
    });

    try {
      // Import sync service dynamically
      const firebaseId = await billchopService.sync.expenses.create(ensured);

      // Update with Firebase ID
      set((state) => {
        const expensesWithId = state.expenses.map((e) =>
          e.id === ensured.id ? { ...e, id: firebaseId } : e,
        );

        const ledger = { ...state.expenseLedger };
        if (ledger[ensured.id]) {
          ledger[firebaseId] = ledger[ensured.id];
          delete ledger[ensured.id];
        }

        const signatures = { ...state.expenseSignatures };
        if (signatures[ensured.id]) {
          signatures[firebaseId] = signatures[ensured.id];
          delete signatures[ensured.id];
        }

        return {
          expenses: expensesWithId,
          expenseLedger: ledger,
          expenseSignatures: signatures,
          loading: false,
        };
      });

      // Invalidate caches using centralized service
      try {
        await personalFinanceService.automation.invalidateOnExpenseChange(fbUser.id);
      } catch (cacheError) {
        const { devConsole } = require('../../utils/consoleCleanup');
        devConsole.warn('⚠️ Cache invalidation failed:', cacheError);
      }

      // Track onboarding action completion (first expense only)
      if (!ensured.isDraft) {
        try {
          // Check if this is the user's first expense (before adding to state)
          const expensesBefore = get().expenses.filter(e => 
            e.createdBy === fbUser.id && !e.isDraft
          );
          
          // Only track if this is the first expense
          if (expensesBefore.length === 0) {
            await markOnboardingActionComplete(fbUser.id, 'create-expense');
          }
        } catch (error) {
          console.warn('⚠️ Failed to track onboarding action:', error);
        }
      }
    } catch (error) {
      // Revert on error
      const revertedExpenses = get().expenses.filter((e) => e.id !== ensured.id);
      const { balances, expenseLedger } = rebuildFromExpenses(revertedExpenses);
      set({
        expenses: revertedExpenses,
        balances,
        expenseLedger,
        loading: false,
      });
      console.error("❌ Failed to add expense:", error);
      throw error;
    }
  },

  /**
   * Update an existing expense
   */
  updateExpense: async (expenseId, updates) => {
    const fbUser = getAuthStore().getState().getCurrentUser();
    if (!fbUser) {
      throw new Error("Authentication required");
    }

    const prevExpenses = get().expenses;
    const existingExpense = prevExpenses.find((e) => e.id === expenseId);
    if (!existingExpense) {
      throw new Error("Expense not found");
    }

    const previousEdges =
      get().expenseLedger[expenseId] ?? computeExpenseEdges(existingExpense);
    const updatedExpense: Expense = { ...existingExpense, ...updates };
    const nextEdges = computeExpenseEdges(updatedExpense);

    const nextSignature = computeExpenseSignature(updatedExpense);

    set((state) => {
      const expenseLedger: ExpenseLedger = { ...state.expenseLedger };
      if (nextEdges.length > 0) {
        expenseLedger[expenseId] = nextEdges;
      } else {
        delete expenseLedger[expenseId];
      }

      const withoutOld = applyEdgesToBalances(state.balances, previousEdges, -1);
      const balances = applyEdgesToBalances(withoutOld, nextEdges, 1);

      const expenseSignatures = { ...state.expenseSignatures, [expenseId]: nextSignature };

      return {
        expenses: state.expenses.map((e) => (e.id === expenseId ? updatedExpense : e)),
        balances,
        expenseLedger,
        expenseSignatures,
        loading: true,
      };
    });

    try {
      await billchopService.sync.expenses.update(expenseId, updates);
      
      // Invalidate caches using centralized service
      try {
        const expense = get().expenses.find(e => e.id === expenseId);
        if (expense) {
          await personalFinanceService.automation.invalidateOnExpenseChange(fbUser.id);
        }
      } catch (cacheError) {
        const { devConsole } = require('../../utils/consoleCleanup');
        devConsole.warn('⚠️ Cache invalidation failed:', cacheError);
      }
      
      set({ loading: false });
    } catch (error) {
      // Revert on error
      const { balances, expenseLedger, expenseSignatures } = rebuildFromExpenses(prevExpenses);
      set({
        expenses: prevExpenses,
        balances,
        expenseLedger,
        expenseSignatures,
        loading: false,
      });
      console.error("❌ Failed to update expense:", error);
      throw error;
    }
  },

  /**
   * Delete an expense
   */
  deleteExpense: async (expenseId) => {
    const fbUser = getAuthStore().getState().getCurrentUser();
    if (!fbUser) {
      throw new Error("Authentication required");
    }

    const prevExpenses = get().expenses;
    const expenseToDelete = get().expenses.find(e => e.id === expenseId);
    const previousEdges =
      get().expenseLedger[expenseId] ?? (expenseToDelete ? computeExpenseEdges(expenseToDelete) : []);
    
    // Optimistic update
    set((state) => {
      const filteredExpenses = state.expenses.filter((e) => e.id !== expenseId);
      const expenseLedger: ExpenseLedger = { ...state.expenseLedger };
      delete expenseLedger[expenseId];
      const expenseSignatures = { ...state.expenseSignatures };
      delete expenseSignatures[expenseId];

      return {
        expenses: filteredExpenses,
        balances: applyEdgesToBalances(state.balances, previousEdges, -1),
        expenseLedger,
        expenseSignatures,
        loading: true,
      };
    });

    try {
      await billchopService.sync.expenses.delete(expenseId);
      
      // Invalidate caches using centralized service
      try {
        if (expenseToDelete) {
          await personalFinanceService.automation.invalidateOnExpenseChange(fbUser.id);
        }
      } catch (cacheError) {
        const { devConsole } = require('../../utils/consoleCleanup');
        devConsole.warn('⚠️ Cache invalidation failed:', cacheError);
      }
      
      set({ loading: false });
    } catch (error) {
      // Revert on error
      const { balances, expenseLedger, expenseSignatures } = rebuildFromExpenses(prevExpenses);
      set({
        expenses: prevExpenses,
        balances,
        expenseLedger,
        expenseSignatures,
        loading: false,
      });
      console.error("❌ Failed to delete expense:", error);
      throw error;
    }
  },

  /**
   * Publish a draft expense
   */
  publishDraftExpense: async (expenseId) => {
    const fbUser = getAuthStore().getState().getCurrentUser();
    if (!fbUser) {
      throw new Error("Authentication required");
    }

    const expense = get().expenses.find((e) => e.id === expenseId);
    if (!expense) {
      throw new Error("Expense not found");
    }

    set((state) => ({
      expenses: state.expenses.map((e) => (e.id === expenseId ? { ...e, isDraft: false } : e)),
    }));

    // Track onboarding action if this is the user's first published expense
    try {
      const publishedExpenses = get().expenses.filter(
        (e) => e.createdBy === fbUser.id && !e.isDraft && e.id !== expenseId
      );
      
      // Only track if this is the first published expense
      if (publishedExpenses.length === 0) {
        await markOnboardingActionComplete(fbUser.id, 'create-expense');
      }
    } catch (error) {
      console.warn('⚠️ Failed to track onboarding action:', error);
    }
  },

  /**
   * Update balance manually (rarely needed)
   */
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

  /**
   * Settle a balance between two users
   * 
   * Creates a transaction record and updates balances.
   */
  settleBalance: async (fromUserId, toUserId, amount) => {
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

    const settledAt = new Date();

    // ✅ CRITICAL: Mark related expenses as settled for reliability scoring
    // Find expenses between these two users that haven't been settled yet
    const state = get();
    const relatedExpenses = state.expenses.filter(exp => {
      if (exp.isDraft || exp.status === 'settled') return false;
      // Check if expense involves both users
      const involvesFrom = exp.paidBy === fromUserId || exp.splitBetween.includes(fromUserId);
      const involvesTo = exp.paidBy === toUserId || exp.splitBetween.includes(toUserId);
      return involvesFrom && involvesTo;
    });

    // Calculate new balances first to determine if expenses should be marked as settled
    const newBalances = state.balances.map((b) => {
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
    });

    // Check if balance is fully settled
    const fromUserBalance = newBalances.find(b => b.userId === fromUserId);
    const toUserBalance = newBalances.find(b => b.userId === toUserId);
    const isFullySettled = 
      (!fromUserBalance?.owes[toUserId] || fromUserBalance.owes[toUserId] <= 0) &&
      (!toUserBalance?.owedBy[fromUserId] || toUserBalance.owedBy[fromUserId] <= 0);

    // Optimistic update
    set((state) => ({
      transactions: [...state.transactions, transaction],
      expenses: state.expenses.map(exp => {
        // Mark expenses as settled if they're related to this settlement and balance is fully settled
        if (relatedExpenses.some(re => re.id === exp.id) && isFullySettled) {
          return {
            ...exp,
            status: 'settled' as const,
            settledAt: settledAt,
          };
        }
        return exp;
      }),
      balances: newBalances,
    }));

    try {
      await billchopService.sync.settlements.create(transaction);
      console.log('✅ Settlement synced');
      
      // ✅ CRITICAL: Update expenses in Firestore to mark them as settled
      if (relatedExpenses.length > 0 && isFullySettled) {
        try {
          const { doc, updateDoc, serverTimestamp } = await import('firebase/firestore');
          const { getFirestore } = await import('../../lib/firebase');
          const db = getFirestore();
          
          await Promise.all(relatedExpenses.map(exp => {
            const expenseRef = doc(db, 'expenses', exp.id);
            return updateDoc(expenseRef, {
              status: 'settled',
              settledAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }).catch(err => {
              console.warn(`⚠️ Failed to mark expense ${exp.id} as settled:`, err);
            });
          }));
        } catch (error) {
          console.warn('⚠️ Failed to update expenses in Firestore:', error);
        }
      }
      
      // Invalidate analytics and insights caches for both users using centralized service
      try {
        await Promise.all([
          personalFinanceService.automation.invalidateUserCaches(fromUserId),
          personalFinanceService.automation.invalidateUserCaches(toUserId),
        ]);
      } catch (cacheError) {
        const { devConsole } = require('../../utils/consoleCleanup');
        devConsole.warn('⚠️ Cache invalidation failed for settlement:', cacheError);
      }
      
      // Update trust metrics
      try {
        await Promise.all([
          advancedFeaturesService.reliability.trust.recalculateUserScore(fromUserId),
          advancedFeaturesService.reliability.trust.recalculateUserScore(toUserId),
        ]);
      } catch (trustError) {
        console.warn('⚠️ Trust metrics update failed:', trustError);
      }
    } catch (error) {
      // Revert on error
      set((state) => ({
        transactions: state.transactions.filter(t => t.id !== transaction.id),
        expenses: state.expenses, // Revert expense changes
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
      console.error('❌ Failed to sync settlement:', error);
      throw error;
    }
  },

  /**
   * Recalculate all balances from expenses
   */
  recalculateBalances: () => {
    set((state) => {
      const { balances, expenseLedger, expenseSignatures } = rebuildFromExpenses(state.expenses);
      return {
        balances,
        expenseLedger,
        expenseSignatures,
      };
    });
  },

  /**
   * Get balance for a specific user
   */
  getUserBalance: (userId) => get().balances.find((b) => b.userId === userId) || null,

  /**
   * Get total amount owed to user
   */
  getTotalOwed: (userId) => {
    const balance = get().getUserBalance(userId);
    if (!balance) return 0;
    return Object.values(balance.owedBy).reduce((sum, amount) => sum + amount, 0);
  },

  /**
   * Get total amount user owes
   */
  getTotalOwing: (userId) => {
    const balance = get().getUserBalance(userId);
    if (!balance) return 0;
    return Object.values(balance.owes).reduce((sum, amount) => sum + amount, 0);
  },

  /**
   * Get detailed balance breakdown
   */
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

  /**
   * Subscribe to expense updates using ListenerManager
   * 
   * Optimized with debouncing and lazy loading.
   */
  subscribeToExpenses: (userId: string) => {
    return listenerManager.subscribe('shared-expenses', (incomingExpenses: Expense[]) => {
      const nextExpenses = Array.isArray(incomingExpenses) ? incomingExpenses : [];
      const prevState = get();
      const prevExpenses = prevState.expenses;
      const prevSignatures = prevState.expenseSignatures;

      const prevMap = new Map(prevExpenses.map((expense) => [expense.id, expense]));
      const nextMap = new Map(nextExpenses.map((expense) => [expense.id, expense]));

      const nextSignatures: ExpenseSignatureMap = {};
      const removed: Expense[] = [];
      const added: Expense[] = [];
      const updated: Array<{ prev: Expense; next: Expense }> = [];

      prevExpenses.forEach((prevExpense) => {
        if (!nextMap.has(prevExpense.id)) {
          removed.push(prevExpense);
        }
      });

      let dataChanged = removed.length > 0;

      nextExpenses.forEach((nextExpense) => {
        const signature = computeExpenseSignature(nextExpense);
        nextSignatures[nextExpense.id] = signature;

        const prevExpense = prevMap.get(nextExpense.id);
        if (!prevExpense) {
          added.push(nextExpense);
          dataChanged = true;
          return;
        }

        const prevSignature =
          prevSignatures[nextExpense.id] ?? computeExpenseSignature(prevExpense);
        if (prevSignature !== signature) {
          updated.push({ prev: prevExpense, next: nextExpense });
          dataChanged = true;
        }
      });

      const orderChanged =
        !dataChanged &&
        prevExpenses.length === nextExpenses.length &&
        prevExpenses.some((prevExpense, index) => prevExpense.id !== nextExpenses[index]?.id);

      if (!dataChanged && !orderChanged) {
        return;
      }

      if (!dataChanged && orderChanged) {
        set({
          expenses: nextExpenses,
          expenseSignatures: nextSignatures,
        });
        return;
      }

      let balances = prevState.balances;
      let balancesChanged = false;
      const ledger: ExpenseLedger = { ...prevState.expenseLedger };

      removed.forEach((expense) => {
        const edges = ledger[expense.id] ?? computeExpenseEdges(expense);
        if (edges.length > 0) {
          balances = applyEdgesToBalances(balances, edges, -1);
          balancesChanged = true;
        }
        delete ledger[expense.id];
      });

      updated.forEach(({ prev, next }) => {
        const previousEdges = ledger[next.id] ?? computeExpenseEdges(prev);
        if (previousEdges.length > 0) {
          balances = applyEdgesToBalances(balances, previousEdges, -1);
          balancesChanged = true;
        }

        const nextEdges = computeExpenseEdges(next);
        if (nextEdges.length > 0) {
          balances = applyEdgesToBalances(balances, nextEdges, 1);
          balancesChanged = true;
          ledger[next.id] = nextEdges;
        } else {
          delete ledger[next.id];
        }
      });

      added.forEach((expense) => {
        const edges = computeExpenseEdges(expense);
        if (edges.length > 0) {
          ledger[expense.id] = edges;
          balances = applyEdgesToBalances(balances, edges, 1);
          balancesChanged = true;
        } else {
          delete ledger[expense.id];
        }
      });

      const nextState: Partial<SharedExpenseState> = {
        expenses: nextExpenses,
        expenseLedger: ledger,
        expenseSignatures: nextSignatures,
      };

      if (balancesChanged) {
        nextState.balances = balances;
      }

      set(nextState);
    }, {
      debounce: true,
      debounceDelay: 500,
      priority: 'critical'
    });
  },

  /**
   * Subscribe to settlement updates
   */
  subscribeToSettlements: (userId: string) => {
    return listenerManager.subscribe('settlements', (transactions: Transaction[]) => {
      set({ transactions });
    }, {
      debounce: true,
      debounceDelay: 300,
      priority: 'important'
    });
  },
}));

export default useSharedExpenseStore;

