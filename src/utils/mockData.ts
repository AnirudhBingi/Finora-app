import { User, Group, Expense, Chore, PersonalExpense, Transaction, Budget, FinancialGoal, RideShare } from '../types';

// No hardcoded users for production
export const mockUsers: User[] = [];

export const mockGroups: Group[] = [];

export const mockExpenses: Expense[] = [];

export const mockChores: Chore[] = [];

export const mockPersonalExpenses: PersonalExpense[] = [];

export const mockTransactions: Transaction[] = [];

export const mockBudgets: Budget[] = [];

export const mockFinancialGoals: FinancialGoal[] = [];

export const mockRideShares: RideShare[] = [];

// Mock data is now empty to prevent conflicts with real authentication
// All data should come from Firebase and user authentication