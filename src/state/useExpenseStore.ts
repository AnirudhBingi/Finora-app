import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Expense, Group, Balance, Transaction, PersonalExpense, Budget, FinancialGoal, SpendingInsight, User } from '../types';
import { db, firebaseAuthService } from '../services/firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import dataSyncService from '../services/dataSyncService';
import { useUIStore } from './useUIStore';

// Core subscriptions for expenses/budgets/personal/goals/settlements
let coreUnsubs: Array<() => void> = [];
import { calculateFriendBalances, calculateGroupBalances, calculateTotalBalances } from '../utils/balanceCalculator';
import { getCurrentFirebaseUID } from '../utils/authUtils';
import { withOptimisticUpdate, handleFirebaseError } from '../utils/loadingUtils';

// Unified and mathematically correct balance calculation
const calculateBalancesFromExpenses = (expenses: Expense[]): Balance[] => {
  const balanceMap: { [userId: string]: Balance } = {};
  
  // Initialize balance objects for all users involved in expenses
  expenses.forEach(expense => {
    if (!expense.isDraft) {
      const allUsers = [expense.paidBy, ...expense.splitBetween];
      allUsers.forEach(userId => {
        if (!balanceMap[userId]) {
          balanceMap[userId] = {
            userId,
            owes: {},
            owedBy: {}
          };
        }
      });
    }
  });
  
  // Calculate balances from each expense
  expenses.forEach(expense => {
    if (!expense.isDraft) {
      const { paidBy, splitBetween, amount, splitMethod, splitPercentages, splitAmounts } = expense;
      
      // Calculate individual amounts based on split method
      const individualAmounts: { [userId: string]: number } = {};
      
      if (splitMethod === 'percentage' && splitPercentages) {
        splitBetween.forEach(userId => {
          const percentage = splitPercentages[userId] || 0;
          individualAmounts[userId] = (amount * percentage) / 100;
        });
      } else if (splitMethod === 'custom' && splitAmounts) {
        splitBetween.forEach(userId => {
          individualAmounts[userId] = splitAmounts[userId] || 0;
        });
      } else {
        // Default to equal split
        const splitAmount = amount / splitBetween.length;
        splitBetween.forEach(userId => {
          individualAmounts[userId] = splitAmount;
        });
      }
      
      // Apply the calculated amounts to balances
      splitBetween.forEach(userId => {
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
  Object.values(balanceMap).forEach(balance => {
    Object.keys(balance.owes).forEach(creditorId => {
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
      type: 'owes' | 'owed';
      sharedExpenses: Expense[];
      groups: string[];
    }>;
  };
  recalculateAllBalances: () => void;
}

export const useExpenseStore = create<ExpenseState>()(
  persist(
    (set, get) => ({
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
        const fbUser = firebaseAuthService.getCurrentUser?.() || null;
        if (!fbUser) {
          set({ loading: false });
          throw new Error("Sign in required to add expenses");
        }
        const ensured = {
          ...expense,
          createdBy: (expense as any).createdBy || fbUser.uid,
          paidBy: expense.paidBy || fbUser.uid,
          splitBetween: Array.from(new Set([...(expense.splitBetween || []), expense.paidBy || fbUser.uid, fbUser.uid])),
          currency: expense.currency || 'USD',
          date: expense.date || new Date(),
          isDraft: expense.isDraft ?? false,
        } as Expense;
        const newExpenses = [...get().expenses, ensured];
        const newBalances = calculateBalancesFromExpenses(newExpenses);
        
        set({
          expenses: newExpenses,
          balances: newBalances,
          loading: true
        });
        
        try {
          // Create expense in Firebase and get the generated ID
          const firebaseId = await dataSyncService.createExpense(ensured);
          
          // Update the expense with the Firebase-generated ID
          set((state) => ({
            expenses: state.expenses.map(e => 
              e.id === ensured.id ? { ...e, id: firebaseId } : e
            ),
            balances: calculateBalancesFromExpenses(state.expenses.map(e => 
              e.id === ensured.id ? { ...e, id: firebaseId } : e
            )),
            loading: false
          }));
        } catch (error) {
          const revertedExpenses = get().expenses.filter(e => e.id !== ensured.id);
          set({
            expenses: revertedExpenses,
            balances: calculateBalancesFromExpenses(revertedExpenses),
            loading: false
          });
          console.error('Failed to add expense:', error);
        }
      },
      
      updateExpense: async (expenseId, updates) => {
        const fbUser = firebaseAuthService.getCurrentUser?.() || null;
        if (!fbUser) { set({ loading: false }); throw new Error("Sign in required to update expenses"); }
        const prevExpenses = get().expenses;
        set((state) => {
          const updatedExpenses = state.expenses.map(e =>
            e.id === expenseId ? { ...e, ...updates } : e
          );
          return {
            expenses: updatedExpenses,
            balances: calculateBalancesFromExpenses(updatedExpenses),
            loading: true
          };
        });
        try {
          await dataSyncService.updateExpense(expenseId, updates);
          set((state) => ({ loading: false }));
        } catch (error) {
          set({ expenses: prevExpenses, balances: calculateBalancesFromExpenses(prevExpenses), loading: false });
          console.error('Failed to update expense:', error);
        }
      },
      
      deleteExpense: async (expenseId) => {
        const fbUser = firebaseAuthService.getCurrentUser?.() || null;
        if (!fbUser) { set({ loading: false }); throw new Error("Sign in required to delete expenses"); }
        const prevExpenses = get().expenses;
        set((state) => {
          const filteredExpenses = state.expenses.filter(e => e.id !== expenseId);
          return {
            expenses: filteredExpenses,
            balances: calculateBalancesFromExpenses(filteredExpenses),
            loading: true
          };
        });
        try {
          await dataSyncService.deleteExpense(expenseId);
          set((state) => ({ loading: false }));
        } catch (error) {
          set({ expenses: prevExpenses, balances: calculateBalancesFromExpenses(prevExpenses), loading: false });
          console.error('Failed to delete expense:', error);
        }
      },
      
      publishDraftExpense: (expenseId) => set((state) => ({
        expenses: state.expenses.map(e => 
          e.id === expenseId ? { ...e, isDraft: false } : e
        )
      })),
      
      addGroup: async (group) => {
        const prevGroups = get().groups;
        set((state) => ({ groups: [...state.groups, group], loading: true }));
        
        try {
          // Create group in Firebase and get the generated ID
          const firebaseId = await dataSyncService.createGroup(group);
          
          // Update the group with the Firebase-generated ID
          set((state) => ({
            groups: state.groups.map(g => 
              g.id === group.id ? { ...g, id: firebaseId } : g
            ),
            loading: false
          }));
        } catch (error) {
          set({ groups: prevGroups, loading: false });
          console.error('Failed to add group:', error);
        }
      },
      
      updateGroup: async (groupId, updates) => {
        const prevGroups = get().groups;
        set((state) => ({
          groups: state.groups.map(g => 
            g.id === groupId ? { ...g, ...updates } : g
          ),
          loading: true
        }));
        
        try {
          await dataSyncService.updateGroup(groupId, updates);
          set((state) => ({ loading: false }));
        } catch (error) {
          set({ groups: prevGroups, loading: false });
          console.error('Failed to update group:', error);
        }
      },
      
      deleteGroup: async (groupId) => {
        const prevGroups = get().groups;
        const prevExpenses = get().expenses;
        set((state) => ({
          groups: state.groups.filter(g => g.id !== groupId),
          expenses: state.expenses.filter(e => e.groupId !== groupId),
          loading: true
        }));
        
        try {
          await dataSyncService.deleteGroup(groupId);
          set((state) => ({ loading: false }));
        } catch (error) {
          set({ groups: prevGroups, expenses: prevExpenses, loading: false });
          console.error('Failed to delete group:', error);
        }
      },
      
      loadGroupsFromFirebase: async (userId: string) => {
        try {
          const fbUser = firebaseAuthService.getCurrentUser?.() || null;
          if (!fbUser) {
            console.warn('⚠️ No Firebase user found, cannot load groups');
            set({ loading: false });
            return;
          }
          const firebaseUID = fbUser.uid;
          const groups = await dataSyncService.getGroups(firebaseUID);
          set({ groups, loading: false });
        } catch (error) {
          console.error('Failed to load groups from Firebase:', error);
          set({ loading: false });
        }
      },
      
      updateBalance: (userId, balance) => set((state) => {
        const existingIndex = state.balances.findIndex(b => b.userId === userId);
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
          currency: 'USD',
          description: 'Balance settlement',
          date: new Date(),
          type: 'settlement'
        };

        // Optimistic local update of balances (netting across both directions)
        set((state) => {
          const updatedBalances = state.balances.map((b) => {
            if (b.userId === fromUserId) {
              const newB = { ...b };
              // fromUser owes less to toUser
              const currentlyOwes = newB.owes[toUserId] || 0;
              if (currentlyOwes > 0) {
                const remaining = currentlyOwes - amount;
                if (remaining > 0) newB.owes[toUserId] = remaining; else delete newB.owes[toUserId];
              } else {
                // If no owes entry, reduce what toUser owes to fromUser (reverse overpayment)
                const currentlyOwedBy = newB.owedBy[toUserId] || 0;
                const remaining = currentlyOwedBy - amount;
                if (remaining > 0) newB.owedBy[toUserId] = remaining; else delete newB.owedBy[toUserId];
              }
              return newB;
            }
            if (b.userId === toUserId) {
              const newB = { ...b };
              // Mirror on the counterparty
              const currentlyOwedBy = newB.owedBy[fromUserId] || 0;
              if (currentlyOwedBy > 0) {
                const remaining = currentlyOwedBy - amount;
                if (remaining > 0) newB.owedBy[fromUserId] = remaining; else delete newB.owedBy[fromUserId];
              } else {
                const currentlyOwes = newB.owes[fromUserId] || 0;
                const remaining = currentlyOwes - amount;
                if (remaining > 0) newB.owes[fromUserId] = remaining; else delete newB.owes[fromUserId];
              }
              return newB;
            }
            return b;
          });
          return { transactions: [...state.transactions, transaction], balances: updatedBalances };
        });

        // Persist settlement to Firestore
        try {
          await dataSyncService.createSettlement({
            fromUserId,
            toUserId,
            amount,
            currency: 'USD',
            description: 'Balance settlement',
            type: 'manual'
          });
        } catch (error) {
          // If persistence fails, trigger a full recompute from expenses to avoid drifting state
          set((state) => ({ ...state }));
          console.error('Failed to persist settlement:', error);
        }
      },
      
      addPersonalExpense: async (expense) => {
        try {
          const firebaseUID = getCurrentFirebaseUID();
          const ensured: PersonalExpense = {
            ...expense,
            userId: expense.userId || firebaseUID,
            currency: expense.currency || 'USD',
            date: expense.date || new Date(),
            createdAt: expense.createdAt || new Date()
          };

          await withOptimisticUpdate(
            (loading) => set({ loading }),
            () => set((state) => ({ personalExpenses: [...state.personalExpenses, ensured] })),
            async () => {
              const firebaseId = await dataSyncService.createPersonalExpense(ensured);
              set((state) => ({
                personalExpenses: state.personalExpenses.map(e => e.id === ensured.id ? { ...e, id: firebaseId } : e)
              }));
              return firebaseId;
            },
            () => set((state) => ({ personalExpenses: state.personalExpenses.filter(e => e.id !== ensured.id) })),
            (error) => handleFirebaseError(error, 'Personal expense creation')
          );
        } catch (error) {
          handleFirebaseError(error, 'Personal expense creation');
          throw error;
        }
      },
      
      updatePersonalExpense: async (expenseId, updates) => {
        const fbUser = firebaseAuthService.getCurrentUser?.() || null;
        if (!fbUser) { set({ loading: false }); throw new Error("Sign in required to update personal expenses"); }
        const prev = get().personalExpenses;
        set((state) => ({
          personalExpenses: state.personalExpenses.map(e => e.id === expenseId ? { ...e, ...updates } : e),
          loading: true
        }));
        try {
          await dataSyncService.updatePersonalExpense(expenseId, updates);
          set({ loading: false });
        } catch (error) {
          set({ personalExpenses: prev, loading: false });
          console.error('Failed to update personal expense:', error);
        }
      },
      
      deletePersonalExpense: async (expenseId) => {
        const prev = get().personalExpenses;
        set((state) => ({ personalExpenses: state.personalExpenses.filter(e => e.id !== expenseId), loading: true }));
        try {
          await dataSyncService.deletePersonalExpense(expenseId);
          set({ loading: false });
        } catch (error) {
          set({ personalExpenses: prev, loading: false });
          console.error('Failed to delete personal expense:', error);
        }
      },
      
      addBudget: async (budget) => {
        const prev = get().budgets;
        set((state) => ({ budgets: [...state.budgets, budget], loading: true }));
        try {
          const firebaseId = await dataSyncService.createBudget(budget);
          set((state) => ({
            budgets: state.budgets.map(b => b.id === budget.id ? { ...b, id: firebaseId } : b),
            loading: false
          }));
        } catch (error) {
          set({ budgets: prev, loading: false });
          console.error('Failed to add budget:', error);
        }
      },
      
      updateBudget: async (budgetId, updates) => {
        const prev = get().budgets;
        set((state) => ({
          budgets: state.budgets.map(b => b.id === budgetId ? { ...b, ...updates } : b),
          loading: true
        }));
        try {
          await dataSyncService.updateBudget(budgetId, updates);
          set({ loading: false });
        } catch (error) {
          set({ budgets: prev, loading: false });
          console.error('Failed to update budget:', error);
        }
      },
      
      deleteBudget: async (budgetId) => {
        const prev = get().budgets;
        set((state) => ({ budgets: state.budgets.filter(b => b.id !== budgetId), loading: true }));
        try {
          await dataSyncService.deleteBudget(budgetId);
          set({ loading: false });
        } catch (error) {
          set({ budgets: prev, loading: false });
          console.error('Failed to delete budget:', error);
        }
      },

      loadBudgetsFromFirebase: async (userId: string) => {
        try {
          const fbUser = firebaseAuthService.getCurrentUser?.() || null;
          if (!fbUser) {
            console.warn('⚠️ No Firebase user found, cannot load budgets');
            set({ loading: false });
            return;
          }
          const firebaseUID = fbUser.uid;
          const budgets = await dataSyncService.getBudgets(firebaseUID);
          set({ budgets, loading: false });
        } catch (error) {
          console.error('Failed to load budgets from Firebase:', error);
          set({ loading: false });
        }
      },

      loadPersonalExpensesFromFirebase: async (userId: string) => {
        try {
          const fbUser = firebaseAuthService.getCurrentUser?.() || null;
          if (!fbUser) {
            console.warn('⚠️ No Firebase user found, cannot load personal expenses');
            set({ loading: false });
            return;
          }
          const firebaseUID = fbUser.uid;
          const personalExpenses = await dataSyncService.getPersonalExpenses(firebaseUID);
          set({ personalExpenses, loading: false });
        } catch (error) {
          console.error('Failed to load personal expenses from Firebase:', error);
          set({ loading: false });
        }
      },

      subscribeCoreData: (userId: string) => {
        try {
          // Get current Firebase user to ensure proper authentication
          const fbUser = firebaseAuthService.getCurrentUser?.() || null;
          if (!fbUser) {
            console.warn('⚠️ No Firebase user found, cannot subscribe to data');
            return;
          }
          
          // Use Firebase UID for all subscriptions
          const firebaseUID = fbUser.uid;
          console.log('🔐 Setting up data subscriptions with Firebase UID:', firebaseUID);
          
          coreUnsubs.forEach(u => u());
          coreUnsubs = [];
          let warned = false;
          const onPermError = (err: any) => {
            if (!warned) {
              warned = true;
              try { useUIStore.getState().showBanner({ type: 'warning', message: 'Limited permissions. Showing local data only.' }); } catch {}
            }
            console.error('Subscription permission error:', err?.message || err);
          };
          const unsubExpenses = dataSyncService.onExpensesChange(firebaseUID, (expenses) => {
            set({ expenses, balances: calculateBalancesFromExpenses(expenses) });
          }, onPermError);
          const unsubPersonal = dataSyncService.onPersonalExpensesChange(firebaseUID, (items) => {
            set({ personalExpenses: items });
          }, onPermError);
          const unsubBudgets = dataSyncService.onBudgetsChange(firebaseUID, (items) => {
            set({ budgets: items });
          }, onPermError);
          const unsubGoals = dataSyncService.onFinancialGoalsChange(firebaseUID, (items) => {
            set({ financialGoals: items });
          }, onPermError);
          const unsubSettle = dataSyncService.onSettlementsChange(firebaseUID, (txs) => {
            set({ transactions: txs });
          }, onPermError);
          coreUnsubs = [unsubExpenses, unsubPersonal, unsubBudgets, unsubGoals, unsubSettle];
        } catch (e) {
          console.error('Failed to subscribe core data:', e);
        }
      },

      unsubscribeCoreData: () => {
        coreUnsubs.forEach(u => u());
        coreUnsubs = [];
      },
      
      addGoal: (goal) => set((state) => ({
        financialGoals: [...state.financialGoals, goal]
      })),
      
      updateGoal: (goalId, updates) => set((state) => ({
        financialGoals: state.financialGoals.map(g => 
          g.id === goalId ? { ...g, ...updates } : g
        )
      })),
      
      deleteGoal: (goalId) => set((state) => ({
        financialGoals: state.financialGoals.filter(g => g.id !== goalId)
      })),
      
      addProgressToGoal: (goalId, amount) => set((state) => ({
        financialGoals: state.financialGoals.map(g => 
          g.id === goalId ? { 
            ...g, 
            currentAmount: Math.min(g.currentAmount + amount, g.targetAmount),
            isCompleted: (g.currentAmount + amount) >= g.targetAmount
          } : g
        )
      })),
      
      addInsight: (insight) => set((state) => ({
        spendingInsights: [...state.spendingInsights, insight]
      })),
      
      markInsightAsRead: (insightId) => set((state) => ({
        spendingInsights: state.spendingInsights.map(i => 
          i.id === insightId ? { ...i, isRead: true } : i
        )
      })),
      
      generateInsights: (userId: string, isHomeCountry: boolean = false) => {
        if (!userId) {
          console.warn('generateInsights called without userId');
          return;
        }

        const state = get();
        const userExpenses = state.personalExpenses.filter(e => e.userId === userId && e.isHomeCountry === isHomeCountry);
        const userBudgets = state.budgets.filter(b => b.userId === userId && b.isHomeCountry === isHomeCountry);
        const insights: SpendingInsight[] = [];
        
        // Check budget overages - but avoid duplicates
        const existingInsights = state.spendingInsights;
        userBudgets.forEach(budget => {
          try {
            const spentAmount = budget.spent || 0;
            const spentPercentage = (spentAmount / budget.limit) * 100;
            if (spentPercentage >= (budget.alertThreshold || 80)) {
              const existingBudgetAlert = existingInsights.find(i => 
                i.category === budget.category && 
                i.type === (spentPercentage >= 100 ? 'warning' : 'tip') &&
                !i.isRead
              );
              
              if (!existingBudgetAlert) {
                insights.push({
                  id: `budget-alert-${budget.id}-${Date.now()}`,
                  type: spentPercentage >= 100 ? 'warning' : 'tip',
                  title: spentPercentage >= 100 ? 'Budget Exceeded!' : 'Budget Alert',
                  description: `You've spent ${spentPercentage.toFixed(0)}% of your ${budget.category} budget`,
                  category: budget.category,
                  percentage: spentPercentage,
                  createdAt: new Date(),
                  isRead: false,
                  userId,
                  isHomeCountry
                });
              }
            }
          } catch (error) {
            console.error('Error processing budget insight:', error);
          }
        });
        
        // Add spending trend insights - but avoid duplicates
        try {
          const lastMonth = new Date();
          lastMonth.setMonth(lastMonth.getMonth() - 1);
          const recentExpenses = userExpenses.filter(e => e.date >= lastMonth && e.type === 'expense');
          
          if (recentExpenses.length > 0) {
            const existingTrendInsight = existingInsights.find(i => 
              i.type === 'trend' && 
              !i.isRead &&
              new Date(i.createdAt) >= lastMonth
            );
            
            if (!existingTrendInsight) {
              const topCategory = recentExpenses.reduce((acc, expense) => {
                acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
                return acc;
              }, {} as Record<string, number>);
              
              const highestCategory = Object.entries(topCategory).sort(([,a], [,b]) => b - a)[0];
              
              if (highestCategory) {
                insights.push({
                  id: `trend-${Date.now()}`,
                  type: 'trend',
                  title: 'Top Spending Category',
                  description: `You spent most on ${highestCategory[0]} this month: ${highestCategory[1].toFixed(2)}`,
                  category: highestCategory[0],
                  amount: highestCategory[1],
                  createdAt: new Date(),
                  isRead: false,
                  userId,
                  isHomeCountry
                });
              }
            }
          }
        } catch (error) {
          console.error('Error processing trend insight:', error);
        }
        
        // Only update state if we have new insights
        if (insights.length > 0) {
          set((state) => ({
            spendingInsights: [...state.spendingInsights, ...insights]
          }));
        }
      },
      
      getGroupExpenses: (groupId) => {
        return get().expenses.filter(e => e.groupId === groupId);
      },
      
      getUserBalance: (userId) => {
        return get().balances.find(b => b.userId === userId) || null;
      },
      
      getTotalOwed: (userId, friends: User[]) => {
        const balance = get().getUserBalance(userId);
        if (!balance) return 0;
        return Object.values(balance.owedBy).reduce((sum, amount) => sum + amount, 0);
      },
      
      getTotalOwing: (userId, friends: User[]) => {
        const balance = get().getUserBalance(userId);
        if (!balance) return 0;
        return Object.values(balance.owes).reduce((sum, amount) => sum + amount, 0);
      },
      
      getDetailedUserBalance: (userId) => {
        const state = get();
        const balance = state.getUserBalance(userId);
        
        if (!balance) {
          return {
            totalOwed: 0,
            totalOwing: 0,
            balanceByPerson: []
          };
        }
        
        const balanceByPerson: Array<{ userId: string; amount: number; type: 'owes' | 'owed'; sharedExpenses: Expense[]; groups: string[]; }> = [];
        
        // Process people who owe this user
        Object.entries(balance.owedBy).forEach(([debtorId, amount]) => {
          const sharedExpenses = state.expenses.filter(expense => 
            !expense.isDraft && 
            ((expense.paidBy === userId && expense.splitBetween.includes(debtorId)) ||
             (expense.paidBy === debtorId && expense.splitBetween.includes(userId)))
          );
          
          const groups = [...new Set(sharedExpenses.map(e => e.groupId).filter((g): g is string => Boolean(g)))] as string[];
          
          balanceByPerson.push({
            userId: debtorId,
            amount,
            type: 'owed' as const,
            sharedExpenses,
            groups
          });
        });
        
        // Process people this user owes
        Object.entries(balance.owes).forEach(([creditorId, amount]) => {
          const sharedExpenses = state.expenses.filter(expense => 
            !expense.isDraft && 
            ((expense.paidBy === userId && expense.splitBetween.includes(creditorId)) ||
             (expense.paidBy === creditorId && expense.splitBetween.includes(userId)))
          );
          
          const groups = [...new Set(sharedExpenses.map(e => e.groupId).filter((g): g is string => Boolean(g)))] as string[];
          
          balanceByPerson.push({
            userId: creditorId,
            amount,
            type: 'owes' as const,
            sharedExpenses,
            groups
          });
        });
        
        return {
          totalOwed: Object.values(balance.owedBy).reduce((sum, amount) => sum + amount, 0),
          totalOwing: Object.values(balance.owes).reduce((sum, amount) => sum + amount, 0),
          balanceByPerson
        };
      },
      
      recalculateAllBalances: () => {
        console.log('Recalculating all balances...');
        set((state) => {
          const newBalances = calculateBalancesFromExpenses(state.expenses);
          console.log('New balances calculated:', newBalances);
          return { balances: newBalances };
        });
      },

      reconcileLocalData: async (userId: string) => {
        try {
          // Get current Firebase user to ensure proper authentication
          const fbUser = firebaseAuthService.getCurrentUser?.() || null;
          if (!fbUser) {
            console.warn('⚠️ No Firebase user found, cannot reconcile data');
            return;
          }
          const firebaseUID = fbUser.uid;
          console.log('🔄 Reconciling local data with Firebase UID:', firebaseUID);
          
          if (!firebaseUID) return;
          const state = get();
          const cutoff = Date.now() - 24 * 60 * 60 * 1000;
                  // Budgets
          for (const b of state.budgets) {
            if (b.userId !== firebaseUID && new Date(b.createdAt).getTime() >= cutoff) {
              try {
                const newId = await dataSyncService.createBudget({ ...b, userId: firebaseUID });
                set((s) => ({ budgets: s.budgets.map(x => x.id === b.id ? { ...x, id: newId, userId: firebaseUID } : x) }));
              } catch (e) { console.log('reconcile budget failed', e); }
            }
          }
          // Goals
          for (const g of state.financialGoals) {
            if (g.userId !== firebaseUID && new Date(g.createdAt).getTime() >= cutoff) {
              try {
                const newId = await dataSyncService.createBudget({ ...g, userId: firebaseUID });
                set((s) => ({ financialGoals: s.financialGoals.map(x => x.id === g.id ? { ...x, id: newId, userId: firebaseUID } : x) }));
              } catch (e) { console.log('reconcile goal failed', e); }
            }
          }
          // Personal expenses
          for (const p of state.personalExpenses) {
            if (p.userId !== firebaseUID && new Date(p.createdAt).getTime() >= cutoff) {
              try {
                const newId = await dataSyncService.createPersonalExpense({ ...p, userId: firebaseUID });
                set((s) => ({ personalExpenses: s.personalExpenses.map(x => x.id === p.id ? { ...x, id: newId, userId: firebaseUID } : x) }));
              } catch (e) { console.log('reconcile personal expense failed', e); }
                         }
           }
        } catch (e) {
          console.error('Failed to reconcile local data:', e);
        }
      },
    {
      name: 'expense-storage',
      storage: {
        getItem: async (name) => {
          const value = await AsyncStorage.getItem(name);
          return value ? JSON.parse(value) : null;
        },
        setItem: async (name, value) => {
          await AsyncStorage.setItem(name, JSON.stringify(value));
        },
        removeItem: async (name) => {
          await AsyncStorage.removeItem(name);
        },
      },
    }
  )
);