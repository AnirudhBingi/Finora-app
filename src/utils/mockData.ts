import { User, Group, Expense, Chore, PersonalExpense, Transaction, Budget, FinancialGoal, RideShare } from '../types';

/**
 * Test-only mock data helpers
 * 
 * These exports are only available in development builds.
 * In production, these will be empty arrays to prevent conflicts with real authentication.
 * All data should come from Firebase and user authentication.
 */

// No hardcoded users for production - empty arrays ensure no conflicts
export const mockUsers: User[] = __DEV__ ? [] : [];
export const mockGroups: Group[] = __DEV__ ? [] : [];
export const mockExpenses: Expense[] = __DEV__ ? [] : [];
export const mockChores: Chore[] = __DEV__ ? [] : [];
export const mockPersonalExpenses: PersonalExpense[] = __DEV__ ? [] : [];
export const mockTransactions: Transaction[] = __DEV__ ? [] : [];
export const mockBudgets: Budget[] = __DEV__ ? [] : [];
export const mockFinancialGoals: FinancialGoal[] = __DEV__ ? [] : [];
export const mockRideShares: RideShare[] = __DEV__ ? [] : [];