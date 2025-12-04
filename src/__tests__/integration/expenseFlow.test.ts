/**
 * Integration Tests: Expense Flow
 * Tests: Create → Split → Settle
 */

// Mock Firebase
const mockOnAuthStateChanged = jest.fn((callback) => {
  // Return unsubscribe function
  return jest.fn();
});

jest.mock('../../lib/firebase', () => ({
  getFirebaseApp: jest.fn(),
  getAuth: jest.fn(() => ({
    currentUser: null,
    onAuthStateChanged: mockOnAuthStateChanged,
  })),
  getFirestore: jest.fn(() => ({
    collection: jest.fn(),
    doc: jest.fn(),
  })),
}));

// Mock billchopService - MUST use factory function for proper hoisting
// Create shared mocks that can be accessed in tests
const mockSyncExpenses = {
  create: jest.fn().mockResolvedValue('exp123'),
  update: jest.fn().mockResolvedValue(undefined),
  delete: jest.fn().mockResolvedValue(undefined),
};
const mockSyncSettlements = {
  create: jest.fn().mockResolvedValue('settle123'),
};

jest.mock('../../services/facade/billchopService', () => {
  // Create mocks inside factory to ensure they're in scope
  const mockExpenses = {
    create: jest.fn().mockResolvedValue('exp123'),
    update: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn().mockResolvedValue(undefined),
  };
  const mockSettlements = {
    create: jest.fn().mockResolvedValue('settle123'),
  };
  
  return {
    billchopService: {
      expenses: {
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      settlements: {
        create: jest.fn(),
      },
      sync: {
        expenses: mockExpenses,
        settlements: mockSettlements,
      },
    },
    __esModule: true,
    default: {
      expenses: {
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      settlements: {
        create: jest.fn(),
      },
      sync: {
        expenses: mockExpenses,
        settlements: mockSettlements,
      },
    },
  };
});

import { useSharedExpenseStore } from '../../state/stores/useSharedExpenseStore';
import { Expense } from '../../types';

describe('Expense Flow Integration', () => {
  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    // Reset expense store
    useSharedExpenseStore.setState({
      expenses: [],
      balances: [],
      transactions: [],
      expenseLedger: {},
      expenseSignatures: {},
      loading: false,
    });
    // Set up authenticated user for tests
    const { useAuthStore } = require('../../state/useAuthStore');
    useAuthStore.setState({
      isAuthenticated: true,
      currentUser: {
        id: 'user1',
        email: 'test@example.com',
        name: 'Test User',
      },
    });
  });

  describe('Create Expense', () => {
    it('should create an expense with equal split', async () => {
      const expense: Partial<Expense> = {
        amount: 100,
        description: 'Test Expense',
        paidBy: 'user1',
        splitBetween: ['user1', 'user2', 'user3'],
        splitMethod: 'equal',
        category: 'food',
        date: new Date(),
        participants: ['user1', 'user2', 'user3'],
      };

      // Mock billchopService - get from mocked module
      const { billchopService } = require('../../services/facade/billchopService');
      billchopService.sync.expenses.create.mockResolvedValue('exp123');

      await useSharedExpenseStore.getState().addExpense(expense as Expense);

      // addExpense doesn't return a value, it updates state
      // Verify the expense was added to state
      const expenses = useSharedExpenseStore.getState().expenses;
      expect(expenses.length).toBeGreaterThan(0);
      // Verify sync was called
      const { billchopService } = require('../../services/facade/billchopService');
      expect(billchopService.sync.expenses.create).toHaveBeenCalled();
    });

    it('should calculate correct split amounts for equal split', () => {
      const expense: Expense = {
        id: 'exp1',
        amount: 90,
        description: 'Dinner',
        paidBy: 'user1',
        splitBetween: ['user1', 'user2', 'user3'],
        splitMethod: 'equal',
        category: 'food',
        date: new Date(),
        participants: ['user1', 'user2', 'user3'],
      };

      // Add expense to store
      useSharedExpenseStore.setState({
        expenses: [expense],
      });

      // Rebuild balances
      useSharedExpenseStore.getState().recalculateBalances();

      const balances = useSharedExpenseStore.getState().balances;
      
      // user1 paid $90, split 3 ways = $30 each
      // user2 and user3 each owe $30
      const user2Balance = balances.find(b => b.userId === 'user2');
      const user3Balance = balances.find(b => b.userId === 'user3');
      expect(user2Balance?.owes['user1']).toBe(30);
      expect(user3Balance?.owes['user1']).toBe(30);
    });
  });

  describe('Split Expense', () => {
    it('should handle percentage split correctly', () => {
      const expense: Expense = {
        id: 'exp2',
        amount: 100,
        description: 'Lunch',
        paidBy: 'user1',
        splitBetween: ['user1', 'user2'],
        splitMethod: 'percentage',
        splitPercentages: { user1: 60, user2: 40 },
        category: 'food',
        date: new Date(),
        participants: ['user1', 'user2'],
      };

      useSharedExpenseStore.setState({
        expenses: [expense],
      });

      useSharedExpenseStore.getState().recalculateBalances();

      const balances = useSharedExpenseStore.getState().balances;
      
      // user1 paid $100, user2 owes 40% = $40
      const user2Balance = balances.find(b => b.userId === 'user2');
      expect(user2Balance?.owes['user1']).toBe(40);
    });

    it('should handle custom split amounts', () => {
      const expense: Expense = {
        id: 'exp3',
        amount: 100,
        description: 'Groceries',
        paidBy: 'user1',
        splitBetween: ['user1', 'user2'],
        splitMethod: 'custom',
        splitAmounts: { user1: 70, user2: 30 },
        category: 'food',
        date: new Date(),
        participants: ['user1', 'user2'],
      };

      useSharedExpenseStore.setState({
        expenses: [expense],
      });

      useSharedExpenseStore.getState().recalculateBalances();

      const balances = useSharedExpenseStore.getState().balances;
      
      const user2Balance = balances.find(b => b.userId === 'user2');
      expect(user2Balance?.owes['user1']).toBe(30);
    });
  });

  describe('Settle Balance', () => {
    it('should settle a balance between two users', async () => {
      // Setup: user2 owes user1 $50
      const expense: Expense = {
        id: 'exp1',
        amount: 100,
        description: 'Dinner',
        paidBy: 'user1',
        splitBetween: ['user1', 'user2'],
        splitMethod: 'equal',
        category: 'food',
        date: new Date(),
        participants: ['user1', 'user2'],
      };

      useSharedExpenseStore.setState({
        expenses: [expense],
      });

      useSharedExpenseStore.getState().recalculateBalances();

      // Verify balance exists
      const balancesBefore = useSharedExpenseStore.getState().balances;
      const user2BalanceBefore = balancesBefore.find(b => b.userId === 'user2');
      expect(user2BalanceBefore?.owes['user1']).toBe(50);

      // Mock settlement - get from mocked module
      const { billchopService } = require('../../services/facade/billchopService');
      billchopService.sync.settlements.create.mockResolvedValue({
        id: 'settle1',
        fromUserId: 'user2',
        toUserId: 'user1',
        amount: 50,
        status: 'completed',
      });

      // Settle balance
      await useSharedExpenseStore.getState().settleBalance('user2', 'user1', 50);

      // After settlement, balance should be reduced
      const balancesAfter = useSharedExpenseStore.getState().balances;        
      const user2BalanceAfter = balancesAfter.find(b => b.userId === 'user2');
      // After settling $100, user2 should owe $0 (was $100, settled $100)
      // The balance entry might be removed if it's 0, so check it's undefined or 0
      expect(user2BalanceAfter?.owes['user1']).toBeUndefined();
    });

    it('should handle partial settlement', async () => {
      // Setup: user2 owes user1 $100
      const expense: Expense = {
        id: 'exp1',
        amount: 200,
        description: 'Expensive Dinner',
        paidBy: 'user1',
        splitBetween: ['user1', 'user2'],
        splitMethod: 'equal',
        category: 'food',
        date: new Date(),
        participants: ['user1', 'user2'],
      };

      useSharedExpenseStore.setState({
        expenses: [expense],
      });

      useSharedExpenseStore.getState().recalculateBalances();

      const balancesBefore = useSharedExpenseStore.getState().balances;
      const user2BalanceBefore = balancesBefore.find(b => b.userId === 'user2');
      expect(user2BalanceBefore?.owes['user1']).toBe(100);

      // Settle partial amount ($50) - use the shared mock
      mockSyncSettlements.create.mockResolvedValue({
        id: 'settle1',
        fromUserId: 'user2',
        toUserId: 'user1',
        amount: 50,
        status: 'completed',
      });

      await useSharedExpenseStore.getState().settleBalance('user2', 'user1', 50);

      const balancesAfter = useSharedExpenseStore.getState().balances;
      const user2BalanceAfter = balancesAfter.find(b => b.userId === 'user2');
      expect(user2BalanceAfter?.owes['user1']).toBe(50); // Remaining balance
    });
  });

  describe('Complete Expense Flow', () => {
    it('should complete full flow: create → split → settle', async () => {
      // 1. Create expense
      const expense: Expense = {
        id: 'exp1',
        amount: 90,
        description: 'Group Dinner',
        paidBy: 'user1',
        splitBetween: ['user1', 'user2', 'user3'],
        splitMethod: 'equal',
        category: 'food',
        date: new Date(),
        participants: ['user1', 'user2', 'user3'],
      };

      useSharedExpenseStore.setState({
        expenses: [expense],
      });

      // 2. Verify split
      useSharedExpenseStore.getState().recalculateBalances();
      const balances = useSharedExpenseStore.getState().balances;
      const user2Balance = balances.find(b => b.userId === 'user2');
      const user3Balance = balances.find(b => b.userId === 'user3');
      expect(user2Balance?.owes['user1']).toBe(30);
      expect(user3Balance?.owes['user1']).toBe(30);

      // 3. Settle balance - use the shared mock
      mockSyncSettlements.create.mockResolvedValue({
        id: 'settle1',
        fromUserId: 'user2',
        toUserId: 'user1',
        amount: 30,
        status: 'completed',
      });

      await useSharedExpenseStore.getState().settleBalance('user2', 'user1', 30);

      const balancesAfter = useSharedExpenseStore.getState().balances;
      const user2BalanceAfter = balancesAfter.find(b => b.userId === 'user2');
      const user3BalanceAfter = balancesAfter.find(b => b.userId === 'user3');
      expect(user2BalanceAfter?.owes['user1']).toBe(0);
      expect(user3BalanceAfter?.owes['user1']).toBe(30); // user3 still owes
    });
  });
});

