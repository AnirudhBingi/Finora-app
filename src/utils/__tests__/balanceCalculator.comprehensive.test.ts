/**
 * Comprehensive Balance Calculator Tests
 * 
 * Tests for all balance calculation algorithms including:
 * - Individual amount calculations
 * - Friend balances
 * - Group balances
 * - Total balance aggregation
 * - Edge cases and error handling
 */

import {
  calculateIndividualAmounts,
  calculateFriendBalances,
  calculateGroupBalances,
  calculateTotalBalances,
  validateExpenseData,
  getAllUsersInExpenses
} from '../balanceCalculator';
import { Expense, User, Group, Balance } from '../../types';

describe('Balance Calculator - Comprehensive Tests', () => {
  // Mock data
  const mockUsers: User[] = [
    {
      id: 'user_1',
      name: 'Alice',
      email: 'alice@test.com',
      createdAt: new Date(),
      preferences: { currency: 'USD', language: 'en', notifications: { email: true, sms: false, push: true } }
    },
    {
      id: 'user_2',
      name: 'Bob',
      email: 'bob@test.com',
      createdAt: new Date(),
      preferences: { currency: 'USD', language: 'en', notifications: { email: true, sms: false, push: true } }
    },
    {
      id: 'user_3',
      name: 'Charlie',
      email: 'charlie@test.com',
      createdAt: new Date(),
      preferences: { currency: 'USD', language: 'en', notifications: { email: true, sms: false, push: true } }
    }
  ];

  const mockGroup: Group = {
    id: 'group_1',
    name: 'Apartment A',
    members: ['user_1', 'user_2', 'user_3'],
    createdBy: 'user_1',
    createdAt: new Date(),
    type: 'apartment'
  };

  describe('Individual Amount Calculations', () => {
    test('should calculate equal split correctly', () => {
      const expense: Expense = {
        id: 'exp_1',
        createdBy: 'user_1',
        title: 'Groceries',
        amount: 90,
        currency: 'USD',
        category: 'groceries',
        paidBy: 'user_1',
        splitBetween: ['user_1', 'user_2', 'user_3'],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false,
        splitMethod: 'equal'
      };

      const amounts = calculateIndividualAmounts(expense);

      expect(amounts['user_1']).toBe(30);
      expect(amounts['user_2']).toBe(30);
      expect(amounts['user_3']).toBe(30);
    });

    test('should calculate percentage split correctly', () => {
      const expense: Expense = {
        id: 'exp_2',
        createdBy: 'user_1',
        title: 'Rent',
        amount: 1000,
        currency: 'USD',
        category: 'rent',
        paidBy: 'user_1',
        splitBetween: ['user_1', 'user_2', 'user_3'],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false,
        splitMethod: 'percentage',
        splitPercentages: {
          'user_1': 50,  // $500
          'user_2': 30,  // $300
          'user_3': 20   // $200
        }
      };

      const amounts = calculateIndividualAmounts(expense);

      expect(amounts['user_1']).toBe(500);
      expect(amounts['user_2']).toBe(300);
      expect(amounts['user_3']).toBe(200);
    });

    test('should calculate custom split correctly', () => {
      const expense: Expense = {
        id: 'exp_3',
        createdBy: 'user_1',
        title: 'Restaurant',
        amount: 80,
        currency: 'USD',
        category: 'food',
        paidBy: 'user_1',
        splitBetween: ['user_1', 'user_2', 'user_3'],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false,
        splitMethod: 'custom',
        splitAmounts: {
          'user_1': 35,  // Ordered more
          'user_2': 25,  // Standard meal
          'user_3': 20   // Just appetizer
        }
      };

      const amounts = calculateIndividualAmounts(expense);

      expect(amounts['user_1']).toBe(35);
      expect(amounts['user_2']).toBe(25);
      expect(amounts['user_3']).toBe(20);
    });

    test('should default to equal split when method not specified', () => {
      const expense: Expense = {
        id: 'exp_4',
        createdBy: 'user_1',
        title: 'Utilities',
        amount: 150,
        currency: 'USD',
        category: 'utilities',
        paidBy: 'user_1',
        splitBetween: ['user_1', 'user_2'],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false
        // No splitMethod specified
      };

      const amounts = calculateIndividualAmounts(expense);

      expect(amounts['user_1']).toBe(75);
      expect(amounts['user_2']).toBe(75);
    });

    test('should handle empty splitBetween array gracefully', () => {
      const expense: Expense = {
        id: 'exp_5',
        createdBy: 'user_1',
        title: 'Test',
        amount: 100,
        currency: 'USD',
        category: 'other',
        paidBy: 'user_1',
        splitBetween: [], // Empty array
        date: new Date(),
        createdAt: new Date(),
        isDraft: false
      };

      const amounts = calculateIndividualAmounts(expense);

      expect(Object.keys(amounts)).toHaveLength(0);
    });
  });

  describe('Friend Balance Calculations', () => {
    test('should calculate friend balance from direct expenses', () => {
      const expenses: Expense[] = [
        {
          id: 'exp_1',
          createdBy: 'user_1',
          title: 'Lunch',
          amount: 40,
          currency: 'USD',
          category: 'food',
          paidBy: 'user_1', // Alice paid
          splitBetween: ['user_1', 'user_2'], // Split with Bob
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'equal'
        }
      ];

      const friendBalances = calculateFriendBalances(
        expenses,
        [mockUsers[1]], // Bob
        [],
        'user_1' // Alice's perspective
      );

      expect(friendBalances).toHaveLength(1);
      expect(friendBalances[0].friendId).toBe('user_2');
      expect(friendBalances[0].balance).toBe(20); // Bob owes Alice $20
      expect(friendBalances[0].expenseCount).toBe(1);
    });

    test('should calculate friend balance from group expenses', () => {
      const expenses: Expense[] = [
        {
          id: 'exp_1',
          createdBy: 'user_1',
          title: 'Utilities',
          amount: 300,
          currency: 'USD',
          category: 'utilities',
          paidBy: 'user_1',
          splitBetween: ['user_1', 'user_2', 'user_3'],
          groupId: 'group_1',
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'equal'
        }
      ];

      const friendBalances = calculateFriendBalances(
        expenses,
        [mockUsers[1]], // Bob
        [mockGroup],
        'user_1' // Alice's perspective
      );

      expect(friendBalances).toHaveLength(1);
      expect(friendBalances[0].balance).toBe(100); // Bob owes Alice $100
    });

    test('should net out mutual expenses', () => {
      const expenses: Expense[] = [
        {
          id: 'exp_1',
          createdBy: 'user_1',
          title: 'Lunch',
          amount: 60, // Alice paid $60
          currency: 'USD',
          category: 'food',
          paidBy: 'user_1',
          splitBetween: ['user_1', 'user_2'],
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'equal'
        },
        {
          id: 'exp_2',
          createdBy: 'user_2',
          title: 'Coffee',
          amount: 20, // Bob paid $20
          currency: 'USD',
          category: 'food',
          paidBy: 'user_2',
          splitBetween: ['user_1', 'user_2'],
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'equal'
        }
      ];

      const friendBalances = calculateFriendBalances(
        expenses,
        [mockUsers[1]], // Bob
        [],
        'user_1' // Alice's perspective
      );

      // Alice paid $60, split in half = Bob owes $30
      // Bob paid $20, split in half = Alice owes $10
      // Net: Bob owes Alice $20
      expect(friendBalances[0].balance).toBe(20);
    });

    test('should calculate rideshare expenses correctly', () => {
      const expenses: Expense[] = [
        {
          id: 'exp_1',
          createdBy: 'user_1',
          title: 'Uber to airport',
          amount: 60,
          currency: 'USD',
          category: 'transportation',
          paidBy: 'user_1',
          splitBetween: ['user_1', 'user_2'],
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'equal'
        }
      ];

      const friendBalances = calculateFriendBalances(
        expenses,
        [mockUsers[1]], // Bob
        [],
        'user_1' // Alice's perspective
      );

      expect(friendBalances[0].balance).toBe(30); // Bob owes Alice $30
    });

    test('should not include draft expenses', () => {
      const expenses: Expense[] = [
        {
          id: 'exp_1',
          createdBy: 'user_1',
          title: 'Draft Expense',
          amount: 100,
          currency: 'USD',
          category: 'other',
          paidBy: 'user_1',
          splitBetween: ['user_1', 'user_2'],
          date: new Date(),
          createdAt: new Date(),
          isDraft: true // Draft
        }
      ];

      const friendBalances = calculateFriendBalances(
        expenses,
        [mockUsers[1]],
        [],
        'user_1'
      );

      expect(friendBalances).toHaveLength(0);
    });
  });

  describe('Group Balance Calculations', () => {
    test('should calculate group balances correctly', () => {
      const expenses: Expense[] = [
        {
          id: 'exp_1',
          createdBy: 'user_1',
          title: 'Rent',
          amount: 1500,
          currency: 'USD',
          category: 'rent',
          paidBy: 'user_1',
          splitBetween: ['user_1', 'user_2', 'user_3'],
          groupId: 'group_1',
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'equal'
        }
      ];

      const groupBalance = calculateGroupBalances(
        mockGroup,
        expenses,
        mockUsers,
        'user_1' // Alice's perspective
      );

      // Alice paid $1500, split 3 ways
      // Bob owes Alice $500
      // Charlie owes Alice $500
      // Total owed to Alice: $1000
      expect(groupBalance.totalOwed).toBe(1000);
      expect(groupBalance.totalOwing).toBe(0);
      expect(groupBalance.netBalance).toBe(1000);
    });

    test('should calculate balances with percentage split', () => {
      const expenses: Expense[] = [
        {
          id: 'exp_1',
          createdBy: 'user_1',
          title: 'Rent',
          amount: 1500,
          currency: 'USD',
          category: 'rent',
          paidBy: 'user_1',
          splitBetween: ['user_1', 'user_2', 'user_3'],
          groupId: 'group_1',
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'percentage',
          splitPercentages: {
            'user_1': 50,  // $750 (Alice has bigger room)
            'user_2': 30,  // $450
            'user_3': 20   // $300
          }
        }
      ];

      const groupBalance = calculateGroupBalances(
        mockGroup,
        expenses,
        mockUsers,
        'user_1'
      );

      // Alice paid $1500, owes herself $750
      // Bob owes Alice $450
      // Charlie owes Alice $300
      // Total owed to Alice: $750
      expect(groupBalance.totalOwed).toBe(750);
      expect(groupBalance.totalOwing).toBe(0);
      expect(groupBalance.netBalance).toBe(750);
    });

    test('should calculate detailed balances per member', () => {
      const expenses: Expense[] = [
        {
          id: 'exp_1',
          createdBy: 'user_1',
          title: 'Groceries',
          amount: 120,
          currency: 'USD',
          category: 'groceries',
          paidBy: 'user_1',
          splitBetween: ['user_1', 'user_2', 'user_3'],
          groupId: 'group_1',
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'equal'
        }
      ];

      const groupBalance = calculateGroupBalances(
        mockGroup,
        expenses,
        mockUsers,
        'user_1'
      );

      // Each person owes $40
      expect(groupBalance.detailedBalances['user_2']).toBe(40);
      expect(groupBalance.detailedBalances['user_3']).toBe(40);
    });

    test('should handle multiple expenses in a group', () => {
      const expenses: Expense[] = [
        {
          id: 'exp_1',
          createdBy: 'user_1',
          title: 'Groceries',
          amount: 90,
          currency: 'USD',
          category: 'groceries',
          paidBy: 'user_1',
          splitBetween: ['user_1', 'user_2', 'user_3'],
          groupId: 'group_1',
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'equal'
        },
        {
          id: 'exp_2',
          createdBy: 'user_2',
          title: 'Utilities',
          amount: 150,
          currency: 'USD',
          category: 'utilities',
          paidBy: 'user_2',
          splitBetween: ['user_1', 'user_2', 'user_3'],
          groupId: 'group_1',
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'equal'
        }
      ];

      const groupBalance = calculateGroupBalances(
        mockGroup,
        expenses,
        mockUsers,
        'user_1'
      );

      // Alice paid $90, split 3 ways = others owe her $60
      // Bob paid $150, split 3 ways = Alice owes Bob $50
      // Net: Alice should receive $10
      expect(groupBalance.totalOwed).toBe(60);
      expect(groupBalance.totalOwing).toBe(50);
      expect(groupBalance.netBalance).toBe(10);
    });
  });

  describe('Total Balance Aggregation', () => {
    test('should aggregate group and friend balances', () => {
      const groupBalances = [
        {
          groupId: 'group_1',
          groupName: 'Apartment A',
          members: ['user_1', 'user_2', 'user_3'],
          totalOwed: 100,
          totalOwing: 50,
          netBalance: 50,
          detailedBalances: {}
        },
        {
          groupId: 'group_2',
          groupName: 'Trip to NY',
          members: ['user_1', 'user_4'],
          totalOwed: 200,
          totalOwing: 100,
          netBalance: 100,
          detailedBalances: {}
        }
      ];

      const friendBalances = [
        {
          friendId: 'user_5',
          friendName: 'Dave',
          balance: 30,
          lastTransaction: new Date(),
          expenseCount: 2
        },
        {
          friendId: 'user_6',
          friendName: 'Eve',
          balance: -20, // You owe Eve $20
          lastTransaction: new Date(),
          expenseCount: 1
        }
      ];

      const totalBalance = calculateTotalBalances(groupBalances, friendBalances);

      // Total owed: $100 + $200 + $30 = $330
      // Total owing: $50 + $100 + $20 = $170
      // Net: $160
      expect(totalBalance.totalOwed).toBe(330);
      expect(totalBalance.totalOwing).toBe(170);
      expect(totalBalance.netBalance).toBe(160);
    });

    test('should handle empty balances', () => {
      const totalBalance = calculateTotalBalances([], []);

      expect(totalBalance.totalOwed).toBe(0);
      expect(totalBalance.totalOwing).toBe(0);
      expect(totalBalance.netBalance).toBe(0);
    });
  });

  describe('Expense Validation', () => {
    test('should validate complete expense', () => {
      const expense: Expense = {
        id: 'exp_1',
        createdBy: 'user_1',
        title: 'Valid Expense',
        amount: 50,
        currency: 'USD',
        category: 'food',
        paidBy: 'user_1',
        splitBetween: ['user_1', 'user_2'],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false
      };

      const isValid = validateExpenseData(expense);
      expect(isValid).toBe(true);
    });

    test('should reject expense with missing title', () => {
      const expense: Expense = {
        id: 'exp_1',
        createdBy: 'user_1',
        title: '', // Empty title
        amount: 50,
        currency: 'USD',
        category: 'food',
        paidBy: 'user_1',
        splitBetween: ['user_1', 'user_2'],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false
      };

      const isValid = validateExpenseData(expense);
      expect(isValid).toBe(false);
    });

    test('should reject expense with zero amount', () => {
      const expense: Expense = {
        id: 'exp_1',
        createdBy: 'user_1',
        title: 'Test',
        amount: 0, // Zero amount
        currency: 'USD',
        category: 'food',
        paidBy: 'user_1',
        splitBetween: ['user_1', 'user_2'],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false
      };

      const isValid = validateExpenseData(expense);
      expect(isValid).toBe(false);
    });

    test('should reject expense with negative amount', () => {
      const expense: Expense = {
        id: 'exp_1',
        createdBy: 'user_1',
        title: 'Test',
        amount: -50, // Negative
        currency: 'USD',
        category: 'food',
        paidBy: 'user_1',
        splitBetween: ['user_1', 'user_2'],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false
      };

      const isValid = validateExpenseData(expense);
      expect(isValid).toBe(false);
    });

    test('should reject expense with empty splitBetween', () => {
      const expense: Expense = {
        id: 'exp_1',
        createdBy: 'user_1',
        title: 'Test',
        amount: 50,
        currency: 'USD',
        category: 'food',
        paidBy: 'user_1',
        splitBetween: [], // Empty
        date: new Date(),
        createdAt: new Date(),
        isDraft: false
      };

      const isValid = validateExpenseData(expense);
      expect(isValid).toBe(false);
    });
  });

  describe('Utility Functions', () => {
    test('should get all unique users from expenses', () => {
      const expenses: Expense[] = [
        {
          id: 'exp_1',
          createdBy: 'user_1',
          title: 'Test 1',
          amount: 50,
          currency: 'USD',
          category: 'food',
          paidBy: 'user_1',
          splitBetween: ['user_1', 'user_2', 'user_3'],
          date: new Date(),
          createdAt: new Date(),
          isDraft: false
        },
        {
          id: 'exp_2',
          createdBy: 'user_2',
          title: 'Test 2',
          amount: 30,
          currency: 'USD',
          category: 'food',
          paidBy: 'user_2',
          splitBetween: ['user_2', 'user_4'],
          date: new Date(),
          createdAt: new Date(),
          isDraft: false
        }
      ];

      const users = getAllUsersInExpenses(expenses);

      expect(users).toContain('user_1');
      expect(users).toContain('user_2');
      expect(users).toContain('user_3');
      expect(users).toContain('user_4');
      expect(users).toHaveLength(4); // Unique only
    });
  });

  describe('Edge Cases & Error Handling', () => {
    test('should handle expense with single participant', () => {
      const expense: Expense = {
        id: 'exp_1',
        createdBy: 'user_1',
        title: 'Solo expense',
        amount: 50,
        currency: 'USD',
        category: 'food',
        paidBy: 'user_1',
        splitBetween: ['user_1'], // Only one person
        date: new Date(),
        createdAt: new Date(),
        isDraft: false,
        splitMethod: 'equal'
      };

      const amounts = calculateIndividualAmounts(expense);

      expect(amounts['user_1']).toBe(50); // Pays full amount
    });

    test('should handle very small amounts', () => {
      const expense: Expense = {
        id: 'exp_1',
        createdBy: 'user_1',
        title: 'Coffee',
        amount: 0.01, // 1 cent
        currency: 'USD',
        category: 'food',
        paidBy: 'user_1',
        splitBetween: ['user_1', 'user_2', 'user_3'],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false,
        splitMethod: 'equal'
      };

      const amounts = calculateIndividualAmounts(expense);

      // 0.01 / 3 = 0.00333...
      expect(amounts['user_1']).toBeCloseTo(0.00333, 5);
    });

    test('should handle very large amounts', () => {
      const expense: Expense = {
        id: 'exp_1',
        createdBy: 'user_1',
        title: 'Car Purchase',
        amount: 25000,
        currency: 'USD',
        category: 'transportation',
        paidBy: 'user_1',
        splitBetween: ['user_1', 'user_2'],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false,
        splitMethod: 'equal'
      };

      const amounts = calculateIndividualAmounts(expense);

      expect(amounts['user_1']).toBe(12500);
      expect(amounts['user_2']).toBe(12500);
    });

    test('should handle percentage that does not add up to 100%', () => {
      const expense: Expense = {
        id: 'exp_1',
        createdBy: 'user_1',
        title: 'Test',
        amount: 100,
        currency: 'USD',
        category: 'other',
        paidBy: 'user_1',
        splitBetween: ['user_1', 'user_2'],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false,
        splitMethod: 'percentage',
        splitPercentages: {
          'user_1': 40,  // Only 70% total
          'user_2': 30
        }
      };

      const amounts = calculateIndividualAmounts(expense);

      // Should still calculate based on specified percentages
      expect(amounts['user_1']).toBe(40);
      expect(amounts['user_2']).toBe(30);
      // Note: In production, you might want to validate this adds to 100%
    });

    test('should handle missing splitPercentages for a user', () => {
      const expense: Expense = {
        id: 'exp_1',
        createdBy: 'user_1',
        title: 'Test',
        amount: 100,
        currency: 'USD',
        category: 'other',
        paidBy: 'user_1',
        splitBetween: ['user_1', 'user_2', 'user_3'],
        date: new Date(),
        createdAt: new Date(),
        isDraft: false,
        splitMethod: 'percentage',
        splitPercentages: {
          'user_1': 50,
          'user_2': 50
          // user_3 missing
        }
      };

      const amounts = calculateIndividualAmounts(expense);

      expect(amounts['user_1']).toBe(50);
      expect(amounts['user_2']).toBe(50);
      expect(amounts['user_3']).toBe(0); // Defaults to 0
    });
  });

  describe('Complex Scenarios', () => {
    test('should handle circular group expenses', () => {
      const expenses: Expense[] = [
        {
          id: 'exp_1',
          createdBy: 'user_1',
          title: 'Groceries',
          amount: 90,
          currency: 'USD',
          category: 'groceries',
          paidBy: 'user_1',
          splitBetween: ['user_1', 'user_2', 'user_3'],
          groupId: 'group_1',
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'equal'
        },
        {
          id: 'exp_2',
          createdBy: 'user_2',
          title: 'Utilities',
          amount: 120,
          currency: 'USD',
          category: 'utilities',
          paidBy: 'user_2',
          splitBetween: ['user_1', 'user_2', 'user_3'],
          groupId: 'group_1',
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'equal'
        },
        {
          id: 'exp_3',
          createdBy: 'user_3',
          title: 'Internet',
          amount: 60,
          currency: 'USD',
          category: 'utilities',
          paidBy: 'user_3',
          splitBetween: ['user_1', 'user_2', 'user_3'],
          groupId: 'group_1',
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'equal'
        }
      ];

      const groupBalance = calculateGroupBalances(
        mockGroup,
        expenses,
        mockUsers,
        'user_1'
      );

      // Alice paid $90, owes $30 from each other expense
      // Alice owes: $40 (Bob) + $20 (Charlie) = $60
      // Others owe Alice: $30 (Bob) + $30 (Charlie) = $60
      // Net: $0
      expect(groupBalance.totalOwed).toBe(60);
      expect(groupBalance.totalOwing).toBe(60);
      expect(groupBalance.netBalance).toBe(0);
    });

    test('should handle mixed split methods in same group', () => {
      const expenses: Expense[] = [
        {
          id: 'exp_1',
          createdBy: 'user_1',
          title: 'Rent (percentage)',
          amount: 1500,
          currency: 'USD',
          category: 'rent',
          paidBy: 'user_1',
          splitBetween: ['user_1', 'user_2', 'user_3'],
          groupId: 'group_1',
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'percentage',
          splitPercentages: {
            'user_1': 50,
            'user_2': 30,
            'user_3': 20
          }
        },
        {
          id: 'exp_2',
          createdBy: 'user_2',
          title: 'Groceries (equal)',
          amount: 90,
          currency: 'USD',
          category: 'groceries',
          paidBy: 'user_2',
          splitBetween: ['user_1', 'user_2', 'user_3'],
          groupId: 'group_1',
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'equal'
        }
      ];

      const groupBalance = calculateGroupBalances(
        mockGroup,
        expenses,
        mockUsers,
        'user_1'
      );

      // Rent: Alice paid $1500, owes herself $750, Bob owes $450, Charlie owes $300
      // Groceries: Bob paid $90, split 3 ways, Alice owes $30
      // Net for Alice: +$750 (rent) - $30 (groceries) = +$720
      expect(groupBalance.totalOwed).toBe(750);
      expect(groupBalance.totalOwing).toBe(30);
      expect(groupBalance.netBalance).toBe(720);
    });
  });

  describe('Performance Tests', () => {
    test('should calculate balances for large number of expenses quickly', () => {
      // Generate 1000 expenses
      const expenses: Expense[] = [];
      for (let i = 0; i < 1000; i++) {
        expenses.push({
          id: `exp_${i}`,
          createdBy: 'user_1',
          title: `Expense ${i}`,
          amount: Math.random() * 100,
          currency: 'USD',
          category: 'other',
          paidBy: i % 2 === 0 ? 'user_1' : 'user_2',
          splitBetween: ['user_1', 'user_2'],
          date: new Date(),
          createdAt: new Date(),
          isDraft: false,
          splitMethod: 'equal'
        });
      }

      const startTime = Date.now();
      const friendBalances = calculateFriendBalances(
        expenses,
        [mockUsers[1]],
        [],
        'user_1'
      );
      const duration = Date.now() - startTime;

      expect(friendBalances).toBeDefined();
      expect(duration).toBeLessThan(500); // Should complete in < 500ms
    });
  });
});

