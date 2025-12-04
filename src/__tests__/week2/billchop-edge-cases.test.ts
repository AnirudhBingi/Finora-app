/**
 * Week 2: BillChop Edge Cases Testing
 * Tests edge cases for expense splitting and balance calculations
 */

import { calculateIndividualAmounts, calculateGroupBalances, calculateFriendBalances } from '../../utils/balanceCalculator';
import { Expense, User, Group } from '../../types';

describe('BillChop Edge Cases', () => {
  const mockUsers: User[] = [
    { id: 'user1', name: 'User 1', email: 'user1@test.com' },
    { id: 'user2', name: 'User 2', email: 'user2@test.com' },
    { id: 'user3', name: 'User 3', email: 'user3@test.com' },
    { id: 'user4', name: 'User 4', email: 'user4@test.com' },
    { id: 'user5', name: 'User 5', email: 'user5@test.com' },
    { id: 'user6', name: 'User 6', email: 'user6@test.com' },
    { id: 'user7', name: 'User 7', email: 'user7@test.com' },
    { id: 'user8', name: 'User 8', email: 'user8@test.com' },
    { id: 'user9', name: 'User 9', email: 'user9@test.com' },
    { id: 'user10', name: 'User 10', email: 'user10@test.com' },
    { id: 'user11', name: 'User 11', email: 'user11@test.com' },
  ];

  describe('Zero Amount Expenses', () => {
    it('should handle zero amount expense gracefully', () => {
      const expense: Expense = {
        id: 'exp1',
        amount: 0,
        splitMethod: 'equal',
        splitBetween: ['user1', 'user2'],
        paidBy: 'user1',
        description: 'Zero expense',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2'],
      };

      const result = calculateIndividualAmounts(expense);
      expect(result).toEqual({
        user1: 0,
        user2: 0,
      });
    });

    it('should not create balance entries for zero amount expenses', () => {
      const expenses: Expense[] = [{
        id: 'exp1',
        amount: 0,
        splitMethod: 'equal',
        splitBetween: ['user1', 'user2'],
        paidBy: 'user1',
        description: 'Zero expense',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2'],
      }];

      const group: Group = {
        id: 'group1',
        name: 'Test Group',
        members: ['user1', 'user2'],
        createdBy: 'user1',
        createdAt: new Date(),
        currency: 'USD',
      };

      const result = calculateGroupBalances(group, expenses, mockUsers, 'user1');
      expect(result.totalOwed).toBe(0);
      expect(result.totalOwing).toBe(0);
      expect(result.netBalance).toBe(0);
    });
  });

  describe('Negative Balances', () => {
    it('should handle negative balances correctly (user owes more than they paid)', () => {
      const expenses: Expense[] = [
        {
          id: 'exp1',
          amount: 100,
          splitMethod: 'equal',
          splitBetween: ['user1', 'user2'],
          paidBy: 'user1',
          description: 'Dinner',
          date: new Date(),
          category: 'food',
          participants: ['user1', 'user2'],
          groupId: 'group1', // Required for calculateGroupBalances
        },
        {
          id: 'exp2',
          amount: 200,
          splitMethod: 'equal',
          splitBetween: ['user1', 'user2'],
          paidBy: 'user2',
          description: 'Lunch',
          date: new Date(),
          category: 'food',
          participants: ['user1', 'user2'],
          groupId: 'group1', // Required for calculateGroupBalances
        },
      ];

      const group: Group = {
        id: 'group1',
        name: 'Test Group',
        members: ['user1', 'user2'],
        createdBy: 'user1',
        createdAt: new Date(),
        currency: 'USD',
      };

      const result = calculateGroupBalances(group, expenses, mockUsers, 'user1');
      // Exp1: user1 paid $100, user2 owes $50
      // Exp2: user2 paid $200, user1 owes $100
      // Net: user1 owes user2 $50 (negative balance)
      expect(result.totalOwed).toBe(50);
      expect(result.totalOwing).toBe(100);
      expect(result.netBalance).toBe(-50);
    });
  });

  describe('Large Groups (10+ People)', () => {
    it('should handle expense split among 10 people correctly', () => {
      const largeGroupMembers = mockUsers.slice(0, 10).map(u => u.id);
      const expense: Expense = {
        id: 'exp1',
        amount: 1000,
        splitMethod: 'equal',
        splitBetween: largeGroupMembers,
        paidBy: 'user1',
        description: 'Large group dinner',
        date: new Date(),
        category: 'food',
        participants: largeGroupMembers,
      };

      const result = calculateIndividualAmounts(expense);
      
      // Each person should owe $100 (1000 / 10)
      expect(Object.keys(result)).toHaveLength(10);
      Object.values(result).forEach(amount => {
        expect(amount).toBe(100);
      });
    });

    it('should calculate balances correctly for large group', () => {
      const largeGroupMembers = mockUsers.slice(0, 10).map(u => u.id);
      const expenses: Expense[] = [{
        id: 'exp1',
        amount: 1000,
        splitMethod: 'equal',
        splitBetween: largeGroupMembers,
        paidBy: 'user1',
        description: 'Large group dinner',
        date: new Date(),
        category: 'food',
        participants: largeGroupMembers,
        groupId: 'group1', // Required for calculateGroupBalances
      }];

      const group: Group = {
        id: 'group1',
        name: 'Large Group',
        members: largeGroupMembers,
        createdBy: 'user1',
        createdAt: new Date(),
        currency: 'USD',
      };

      const result = calculateGroupBalances(group, expenses, mockUsers, 'user1');
      
      // user1 paid $1000, 9 others owe $100 each = $900 total owed
      expect(result.totalOwed).toBe(900);
      expect(result.totalOwing).toBe(0);
      expect(result.netBalance).toBe(900);
      expect(Object.keys(result.detailedBalances)).toHaveLength(9);
    });

    it('should handle percentage split with large group', () => {
      const largeGroupMembers = mockUsers.slice(0, 10).map(u => u.id);
      const percentages: Record<string, number> = {};
      largeGroupMembers.forEach((userId, index) => {
        percentages[userId] = 10; // Each person pays 10%
      });

      const expense: Expense = {
        id: 'exp1',
        amount: 1000,
        splitMethod: 'percentage',
        splitPercentages: percentages,
        splitBetween: largeGroupMembers,
        paidBy: 'user1',
        description: 'Large group with percentages',
        date: new Date(),
        category: 'food',
        participants: largeGroupMembers,
      };

      const result = calculateIndividualAmounts(expense);
      
      // Each person should owe $100 (10% of $1000)
      expect(Object.keys(result)).toHaveLength(10);
      Object.values(result).forEach(amount => {
        expect(amount).toBe(100);
      });
    });
  });

  describe('Decimal Precision', () => {
    it('should handle amounts that do not divide evenly', () => {
      const expense: Expense = {
        id: 'exp1',
        amount: 100,
        splitMethod: 'equal',
        splitBetween: ['user1', 'user2', 'user3'],
        paidBy: 'user1',
        description: 'Uneven split',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2', 'user3'],
      };

      const result = calculateIndividualAmounts(expense);
      
      // 100 / 3 = 33.333...
      // Should round to 2 decimal places
      const total = Object.values(result).reduce((sum, amount) => sum + amount, 0);
      expect(total).toBeCloseTo(100, 2);
    });

    it('should handle percentage split with decimals', () => {
      const expense: Expense = {
        id: 'exp1',
        amount: 99.99,
        splitMethod: 'percentage',
        splitPercentages: { user1: 33.33, user2: 33.33, user3: 33.34 },
        splitBetween: ['user1', 'user2', 'user3'],
        paidBy: 'user1',
        description: 'Decimal percentages',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2', 'user3'],
      };

      const result = calculateIndividualAmounts(expense);
      const total = Object.values(result).reduce((sum, amount) => sum + amount, 0);
      expect(total).toBeCloseTo(99.99, 2);
    });
  });

  describe('Single Participant', () => {
    it('should handle expense with only payer (no split)', () => {
      const expense: Expense = {
        id: 'exp1',
        amount: 100,
        splitMethod: 'equal',
        splitBetween: ['user1'],
        paidBy: 'user1',
        description: 'Solo expense',
        date: new Date(),
        category: 'food',
        participants: ['user1'],
      };

      const result = calculateIndividualAmounts(expense);
      expect(result).toEqual({
        user1: 100,
      });
    });
  });

  describe('Rideshare Edge Cases', () => {
    it('should handle give_ride with multiple passengers', () => {
      const expense: Expense = {
        id: 'exp1',
        amount: 50,
        splitMethod: 'equal',
        splitBetween: ['user2', 'user3', 'user4'],
        paidBy: 'user1',
        description: 'Ride',
        date: new Date(),
        category: 'transport',
        participants: ['user1', 'user2', 'user3', 'user4'],
        isRideShare: true,
        rideDetails: {
          rideType: 'give_ride',
          origin: 'A',
          destination: 'B',
        },
      };

      const result = calculateIndividualAmounts(expense);
      
      // Each passenger owes full amount
      expect(result).toEqual({
        user2: 50,
        user3: 50,
        user4: 50,
      });
    });

    it('should handle split_ride with driver in splitBetween', () => {
      const expense: Expense = {
        id: 'exp1',
        amount: 100,
        splitMethod: 'equal',
        splitBetween: ['user1', 'user2', 'user3'],
        paidBy: 'user1',
        description: 'Split ride',
        date: new Date(),
        category: 'transport',
        participants: ['user1', 'user2', 'user3'],
        isRideShare: true,
        rideDetails: {
          rideType: 'split_ride',
          origin: 'A',
          destination: 'B',
        },
      };

      const result = calculateIndividualAmounts(expense);
      
      // Split equally: 100 / 3 = 33.33 each
      const total = Object.values(result).reduce((sum, amount) => sum + amount, 0);
      expect(total).toBeCloseTo(100, 2);
      expect(result.user1).toBeCloseTo(33.33, 2);
      expect(result.user2).toBeCloseTo(33.33, 2);
      expect(result.user3).toBeCloseTo(33.33, 2);
    });

    it('should handle split_ride with driver NOT in splitBetween', () => {
      const expense: Expense = {
        id: 'exp1',
        amount: 100,
        splitMethod: 'equal',
        splitBetween: ['user2', 'user3'],
        paidBy: 'user1',
        description: 'Split ride (driver not paying)',
        date: new Date(),
        category: 'transport',
        participants: ['user1', 'user2', 'user3'],
        isRideShare: true,
        rideDetails: {
          rideType: 'split_ride',
          origin: 'A',
          destination: 'B',
        },
      };

      const result = calculateIndividualAmounts(expense);
      
      // Split among driver + 2 passengers = 3 people, but only 2 in splitBetween
      // So: 100 / 3 = 33.33 each for user2 and user3
      const total = Object.values(result).reduce((sum, amount) => sum + amount, 0);
      expect(total).toBeCloseTo(66.67, 2);
      expect(result.user2).toBeCloseTo(33.33, 2);
      expect(result.user3).toBeCloseTo(33.33, 2);
    });
  });

  describe('Custom Split Validation', () => {
    it('should handle custom split where amounts sum to less than total', () => {
      const expense: Expense = {
        id: 'exp1',
        amount: 100,
        splitMethod: 'custom',
        splitAmounts: { user1: 30, user2: 30 },
        splitBetween: ['user1', 'user2'],
        paidBy: 'user1',
        description: 'Custom split (under)',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2'],
      };

      const result = calculateIndividualAmounts(expense);
      expect(result).toEqual({
        user1: 30,
        user2: 30,
      });
      // Note: This is a data integrity issue - amounts don't sum to total
      // Should be caught by data integrity checker
    });

    it('should handle custom split where amounts sum to more than total', () => {
      const expense: Expense = {
        id: 'exp1',
        amount: 100,
        splitMethod: 'custom',
        splitAmounts: { user1: 60, user2: 60 },
        splitBetween: ['user1', 'user2'],
        paidBy: 'user1',
        description: 'Custom split (over)',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2'],
      };

      const result = calculateIndividualAmounts(expense);
      expect(result).toEqual({
        user1: 60,
        user2: 60,
      });
      // Note: This is a data integrity issue - amounts exceed total
      // Should be caught by data integrity checker
    });
  });

  describe('Percentage Split Validation', () => {
    it('should handle percentage split where percentages sum to less than 100%', () => {
      const expense: Expense = {
        id: 'exp1',
        amount: 100,
        splitMethod: 'percentage',
        splitPercentages: { user1: 40, user2: 40 },
        splitBetween: ['user1', 'user2'],
        paidBy: 'user1',
        description: 'Percentage split (under)',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2'],
      };

      const result = calculateIndividualAmounts(expense);
      expect(result).toEqual({
        user1: 40,
        user2: 40,
      });
      // Note: Only 80% allocated, remaining 20% unaccounted
    });

    it('should handle percentage split where percentages sum to more than 100%', () => {
      const expense: Expense = {
        id: 'exp1',
        amount: 100,
        splitMethod: 'percentage',
        splitPercentages: { user1: 60, user2: 60 },
        splitBetween: ['user1', 'user2'],
        paidBy: 'user1',
        description: 'Percentage split (over)',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2'],
      };

      const result = calculateIndividualAmounts(expense);
      expect(result).toEqual({
        user1: 60,
        user2: 60,
      });
      // Note: 120% allocated, exceeds total
    });
  });
});

