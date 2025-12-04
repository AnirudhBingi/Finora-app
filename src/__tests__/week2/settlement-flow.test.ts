/**
 * Week 2: Settlement Flow Integration Tests
 * Tests: Create Expense → Verify Balance → Settle → Verify Balance Updated
 */

// Mock Firebase
const mockOnAuthStateChanged = jest.fn((callback) => {
  callback({ uid: 'user1', email: 'user1@test.com' });
  return jest.fn();
});

jest.mock('../../lib/firebase', () => ({
  getFirebaseApp: jest.fn(),
  getAuth: jest.fn(() => ({
    currentUser: { uid: 'user1', email: 'user1@test.com' },
    onAuthStateChanged: mockOnAuthStateChanged,
  })),
  getFirestore: jest.fn(() => ({
    collection: jest.fn(),
    doc: jest.fn(),
  })),
}));

// Mock billchopService - MUST use factory function for proper hoisting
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

// Mock other services
jest.mock('../../services/facade/personalFinanceService', () => ({
  personalFinanceService: {
    automation: {
      invalidateOnExpenseChange: jest.fn().mockResolvedValue(undefined),
    },
  },
}));

jest.mock('../../services/facade/advancedFeaturesService', () => ({
  advancedFeaturesService: {
    analytics: {
      trackExpenseCreated: jest.fn(),
    },
  },
}));

import { useSharedExpenseStore } from '../../state/stores/useSharedExpenseStore';
import { Expense } from '../../types';

describe('Settlement Flow Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useSharedExpenseStore.setState({
      expenses: [],
      balances: [],
      transactions: [],
      expenseLedger: {},
      expenseSignatures: {},
      loading: false,
    });
    const { useAuthStore } = require('../../state/useAuthStore');
    useAuthStore.setState({
      isAuthenticated: true,
      currentUser: {
        id: 'user1',
        email: 'user1@test.com',
        name: 'User 1',
      },
    });
  });

  describe('Full Settlement Flow', () => {
    it('should create expense, verify balance, settle, and verify balance cleared', async () => {
      const store = useSharedExpenseStore.getState();

      // Step 1: Create expense
      const expense: Expense = {
        id: 'exp1',
        title: 'Dinner',
        amount: 100,
        currency: 'USD',
        splitMethod: 'equal',
        splitBetween: ['user1', 'user2'],
        paidBy: 'user1',
        description: 'Test dinner',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2'],
        createdBy: 'user1',
        createdAt: new Date(),
      };

      await store.addExpense(expense);

      // Step 2: Verify balance created
      const balancesAfterExpense = useSharedExpenseStore.getState().balances;
      const user2Balance = balancesAfterExpense.find(b => b.userId === 'user2');
      
      expect(user2Balance).toBeDefined();
      expect(user2Balance?.owes['user1']).toBe(50); // user2 owes user1 $50

      // Step 3: Settle full balance
      await store.settleBalance('user2', 'user1', 50);

      // Step 4: Verify balance cleared
      const balancesAfterSettlement = useSharedExpenseStore.getState().balances;
      const user2BalanceAfter = balancesAfterSettlement.find(b => b.userId === 'user2');
      
      // Balance should be removed if it nets to zero
      expect(user2BalanceAfter?.owes['user1']).toBeUndefined();

      // Verify settlement was synced
      const { billchopService } = require('../../services/facade/billchopService');
      expect(billchopService.sync.settlements.create).toHaveBeenCalledWith(
        expect.objectContaining({
          fromUserId: 'user2',
          toUserId: 'user1',
          amount: 50,
        })
      );
    });

    it('should handle partial settlement correctly', async () => {
      const store = useSharedExpenseStore.getState();

      // Create expense
      const expense: Expense = {
        id: 'exp1',
        title: 'Dinner',
        amount: 100,
        currency: 'USD',
        splitMethod: 'equal',
        splitBetween: ['user1', 'user2'],
        paidBy: 'user1',
        description: 'Test dinner',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2'],
        createdBy: 'user1',
        createdAt: new Date(),
      };

      await store.addExpense(expense);

      // Partial settlement ($30 of $50)
      await store.settleBalance('user2', 'user1', 30);

      // Verify remaining balance
      const balances = useSharedExpenseStore.getState().balances;
      const user2Balance = balances.find(b => b.userId === 'user2');
      
      expect(user2Balance?.owes['user1']).toBe(20); // $50 - $30 = $20 remaining
    });

    it('should handle over-settlement (settling more than owed)', async () => {
      const store = useSharedExpenseStore.getState();

      // Create expense
      const expense: Expense = {
        id: 'exp1',
        title: 'Dinner',
        amount: 100,
        currency: 'USD',
        splitMethod: 'equal',
        splitBetween: ['user1', 'user2'],
        paidBy: 'user1',
        description: 'Test dinner',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2'],
        createdBy: 'user1',
        createdAt: new Date(),
      };

      await store.addExpense(expense);

      // Over-settle ($60 when only $50 is owed)
      await store.settleBalance('user2', 'user1', 60);

      // Verify balance cleared (current behavior: over-settlement just clears the balance)
      const balances = useSharedExpenseStore.getState().balances;
      const user1Balance = balances.find(b => b.userId === 'user1');
      const user2Balance = balances.find(b => b.userId === 'user2');
      
      // Current behavior: over-settlement clears the balance (doesn't reverse)
      expect(user1Balance?.owedBy['user2']).toBeUndefined();
      expect(user2Balance?.owes['user1']).toBeUndefined();
    });
  });

  describe('Multiple Expenses Settlement', () => {
    it('should settle multiple expenses correctly', async () => {
      const store = useSharedExpenseStore.getState();

      // Create multiple expenses
      const expense1: Expense = {
        id: 'exp1',
        title: 'Dinner',
        amount: 100,
        currency: 'USD',
        splitMethod: 'equal',
        splitBetween: ['user1', 'user2'],
        paidBy: 'user1',
        description: 'Dinner',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2'],
        createdBy: 'user1',
        createdAt: new Date(),
      };

      const expense2: Expense = {
        id: 'exp2',
        title: 'Lunch',
        amount: 60,
        currency: 'USD',
        splitMethod: 'equal',
        splitBetween: ['user1', 'user2'],
        paidBy: 'user2',
        description: 'Lunch',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2'],
        createdBy: 'user2',
        createdAt: new Date(),
      };

      await store.addExpense(expense1);
      await store.addExpense(expense2);

      // Verify net balance
      // Exp1: user1 paid $100, user2 owes $50
      // Exp2: user2 paid $60, user1 owes $30
      // Net: user2 owes user1 $20
      const balancesBefore = useSharedExpenseStore.getState().balances;
      const user2BalanceBefore = balancesBefore.find(b => b.userId === 'user2');
      expect(user2BalanceBefore?.owes['user1']).toBe(20);

      // Settle the net balance
      await store.settleBalance('user2', 'user1', 20);

      // Verify balance cleared
      const balancesAfter = useSharedExpenseStore.getState().balances;
      const user2BalanceAfter = balancesAfter.find(b => b.userId === 'user2');
      expect(user2BalanceAfter?.owes['user1']).toBeUndefined();
    });
  });

  describe('Group Settlement', () => {
    it('should handle settlement within a group', async () => {
      const store = useSharedExpenseStore.getState();

      // Create group expense
      const expense: Expense = {
        id: 'exp1',
        title: 'Group Dinner',
        amount: 150,
        currency: 'USD',
        splitMethod: 'equal',
        splitBetween: ['user1', 'user2', 'user3'],
        paidBy: 'user1',
        description: 'Group dinner',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2', 'user3'],
        groupId: 'group1',
        createdBy: 'user1',
        createdAt: new Date(),
      };

      await store.addExpense(expense);

      // Verify balances
      const balances = useSharedExpenseStore.getState().balances;
      const user2Balance = balances.find(b => b.userId === 'user2');
      const user3Balance = balances.find(b => b.userId === 'user3');
      
      expect(user2Balance?.owes['user1']).toBe(50); // $150 / 3 = $50 each
      expect(user3Balance?.owes['user1']).toBe(50);

      // Settle with user2
      await store.settleBalance('user2', 'user1', 50);

      // Verify user2 balance cleared, user3 balance remains
      const balancesAfter = useSharedExpenseStore.getState().balances;
      const user2BalanceAfter = balancesAfter.find(b => b.userId === 'user2');
      const user3BalanceAfter = balancesAfter.find(b => b.userId === 'user3');
      
      expect(user2BalanceAfter?.owes['user1']).toBeUndefined();
      expect(user3BalanceAfter?.owes['user1']).toBe(50);
    });
  });

  describe('Settlement Edge Cases', () => {
    it('should handle settlement with zero amount', async () => {
      const store = useSharedExpenseStore.getState();

      // Create expense
      const expense: Expense = {
        id: 'exp1',
        title: 'Dinner',
        amount: 100,
        currency: 'USD',
        splitMethod: 'equal',
        splitBetween: ['user1', 'user2'],
        paidBy: 'user1',
        description: 'Test dinner',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2'],
        createdBy: 'user1',
        createdAt: new Date(),
      };

      await store.addExpense(expense);

      // Try to settle with zero amount
      await store.settleBalance('user2', 'user1', 0);

      // Balance should remain unchanged
      const balances = useSharedExpenseStore.getState().balances;
      const user2Balance = balances.find(b => b.userId === 'user2');
      expect(user2Balance?.owes['user1']).toBe(50);
    });

    it('should handle settlement when no balance exists', async () => {
      const store = useSharedExpenseStore.getState();

      // Try to settle when no expense exists
      // Current behavior: settleBalance only updates existing balances, doesn't create new ones
      await store.settleBalance('user2', 'user1', 50);

      // No balance entry should be created (function only updates existing balances)
      const balances = useSharedExpenseStore.getState().balances;
      const user1Balance = balances.find(b => b.userId === 'user1');
      const user2Balance = balances.find(b => b.userId === 'user2');
      
      // If no balance exists, settleBalance doesn't create one
      // This is expected behavior - settlements are for existing debts
      expect(user1Balance?.owes['user2']).toBeUndefined();
      expect(user2Balance?.owes['user1']).toBeUndefined();
      
      // But transaction should still be recorded
      const transactions = useSharedExpenseStore.getState().transactions;
      expect(transactions).toHaveLength(1);
      expect(transactions[0].amount).toBe(50);
    });
  });
});

