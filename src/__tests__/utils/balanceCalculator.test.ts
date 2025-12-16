import { calculateIndividualAmounts, calculateGroupBalances, calculateFriendBalances } from '../../utils/balanceCalculator';
import { Expense, User, Group } from '../../types';

describe('balanceCalculator', () => {
  describe('calculateIndividualAmounts', () => {
    it('should split equally for equal split method', () => {
      const expense: Expense = {
        id: 'exp1',
        amount: 100,
        splitMethod: 'equal',
        splitBetween: ['user1', 'user2', 'user3', 'user4'],
        paidBy: 'user1',
        description: 'Test expense',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2', 'user3', 'user4'],
      };

      const result = calculateIndividualAmounts(expense);
      
      expect(result).toEqual({
        user1: 25,
        user2: 25,
        user3: 25,
        user4: 25,
      });
    });

    it('should handle percentage split correctly', () => {
      const expense: Expense = {
        id: 'exp2',
        amount: 100,
        splitMethod: 'percentage',
        splitPercentages: { user1: 60, user2: 40 },
        splitBetween: ['user1', 'user2'],
        paidBy: 'user1',
        description: 'Test expense',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2'],
      };

      const result = calculateIndividualAmounts(expense);
      
      expect(result).toEqual({
        user1: 60,
        user2: 40,
      });
    });

    it('should handle custom split amounts', () => {
      const expense: Expense = {
        id: 'exp3',
        amount: 100,
        splitMethod: 'custom',
        splitAmounts: { user1: 70, user2: 30 },
        splitBetween: ['user1', 'user2'],
        paidBy: 'user1',
        description: 'Test expense',
        date: new Date(),
        category: 'food',
        participants: ['user1', 'user2'],
      };

      const result = calculateIndividualAmounts(expense);
      
      expect(result).toEqual({
        user1: 70,
        user2: 30,
      });
    });

    it('should handle rideshare split_ride type (equal split)', () => {
      const expense: Expense = {
        id: 'exp4',
        amount: 100,
        splitMethod: 'equal',
        splitBetween: ['user1', 'user2'],
        paidBy: 'user1',
        description: 'Ride',
        date: new Date(),
        category: 'transport',
        participants: ['user1', 'user2'],
        isRideShare: true,
        rideDetails: {
          rideType: 'split_ride',
          origin: 'A',
          destination: 'B',
        },
      };

      const result = calculateIndividualAmounts(expense);
      
      // Split equally: driver (user1) + passenger (user2) = 2 people, $50 each
      expect(result).toEqual({
        user1: 50,
        user2: 50,
      });
    });

    it('should handle rideshare give_ride type (full amount per passenger)', () => {
      const expense: Expense = {
        id: 'exp5',
        amount: 100,
        splitMethod: 'equal',
        splitBetween: ['user2', 'user3'],
        paidBy: 'user1',
        description: 'Ride',
        date: new Date(),
        category: 'transport',
        participants: ['user1', 'user2', 'user3'],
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
        user2: 100,
        user3: 100,
      });
    });

    it('should return empty object for invalid splitBetween', () => {
      const expense: Expense = {
        id: 'exp6',
        amount: 100,
        splitMethod: 'equal',
        splitBetween: [],
        paidBy: 'user1',
        description: 'Test expense',
        date: new Date(),
        category: 'food',
        participants: [],
      };

      const result = calculateIndividualAmounts(expense);
      
      expect(result).toEqual({});
    });
  });

  describe('calculateGroupBalances', () => {
    const mockUsers: User[] = [
      { id: 'user1', name: 'User 1', email: 'user1@test.com' },
      { id: 'user2', name: 'User 2', email: 'user2@test.com' },
      { id: 'user3', name: 'User 3', email: 'user3@test.com' },
    ];

    const mockGroup: Group = {
      id: 'group1',
      name: 'Test Group',
      members: ['user1', 'user2', 'user3'],
      createdBy: 'user1',
      createdAt: new Date(),
      currency: 'USD',
    };

    it('should calculate correct balances when user paid for others', () => {
      const expenses: Expense[] = [
        {
          id: 'exp1',
          amount: 90,
          splitMethod: 'equal',
          splitBetween: ['user1', 'user2', 'user3'],
          paidBy: 'user1',
          description: 'Dinner',
          date: new Date(),
          category: 'food',
          participants: ['user1', 'user2', 'user3'],
          groupId: 'group1',
        },
      ];

      const result = calculateGroupBalances(mockGroup, expenses, mockUsers, 'user1');

      expect(result.totalOwed).toBe(60); // user2 and user3 owe $30 each
      expect(result.totalOwing).toBe(0);
      expect(result.netBalance).toBe(60);
      expect(result.detailedBalances['user2']).toBe(30);
      expect(result.detailedBalances['user3']).toBe(30);
    });

    it('should calculate correct balances when user owes others', () => {
      const expenses: Expense[] = [
        {
          id: 'exp1',
          amount: 90,
          splitMethod: 'equal',
          splitBetween: ['user1', 'user2', 'user3'],
          paidBy: 'user2',
          description: 'Dinner',
          date: new Date(),
          category: 'food',
          participants: ['user1', 'user2', 'user3'],
          groupId: 'group1',
        },
      ];

      const result = calculateGroupBalances(mockGroup, expenses, mockUsers, 'user1');

      expect(result.totalOwed).toBe(0);
      expect(result.totalOwing).toBe(30); // user1 owes $30
      expect(result.netBalance).toBe(-30);
      expect(result.detailedBalances['user2']).toBe(-30);
    });

    it('should handle multiple expenses correctly', () => {
      const expenses: Expense[] = [
        {
          id: 'exp1',
          amount: 90,
          splitMethod: 'equal',
          splitBetween: ['user1', 'user2', 'user3'],
          paidBy: 'user1',
          description: 'Dinner',
          date: new Date(),
          category: 'food',
          participants: ['user1', 'user2', 'user3'],
          groupId: 'group1',
        },
        {
          id: 'exp2',
          amount: 60,
          splitMethod: 'equal',
          splitBetween: ['user1', 'user2'],
          paidBy: 'user2',
          description: 'Lunch',
          date: new Date(),
          category: 'food',
          participants: ['user1', 'user2'],
          groupId: 'group1',
        },
      ];

      const result = calculateGroupBalances(mockGroup, expenses, mockUsers, 'user1');

      // Exp1: user1 paid $90, others owe $30 each = $60 owed to user1
      // Exp2: user2 paid $60, user1 owes $30
      // Net: $60 - $30 = $30
      expect(result.totalOwed).toBe(60);
      expect(result.totalOwing).toBe(30);
      expect(result.netBalance).toBe(30);
    });
  });

  describe('calculateFriendBalances', () => {
    const mockUsers: User[] = [
      { id: 'user1', name: 'User 1', email: 'user1@test.com' },
      { id: 'user2', name: 'User 2', email: 'user2@test.com' },
    ];
    // Only include user2 as a friend (exclude user1 who is the current user)
    const mockFriends = [mockUsers[1]]; // Only user2

    it('should calculate balance between two friends', () => {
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
        },
      ];

      const result = calculateFriendBalances(expenses, mockFriends, [], 'user1');

      expect(result).toHaveLength(1);
      expect(result[0].friendId).toBe('user2');
      expect(result[0].balance).toBe(50); // user2 owes user1 $50
      expect(result[0].expenseCount).toBe(1);
    });

    it('should handle multiple expenses with same friend', () => {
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
        },
        {
          id: 'exp2',
          amount: 60,
          splitMethod: 'equal',
          splitBetween: ['user1', 'user2'],
          paidBy: 'user2',
          description: 'Lunch',
          date: new Date(),
          category: 'food',
          participants: ['user1', 'user2'],
        },
      ];

      const result = calculateFriendBalances(expenses, mockFriends, [], 'user1');

      expect(result).toHaveLength(1);
      // Exp1: user1 paid $100, user2 owes $50
      // Exp2: user2 paid $60, user1 owes $30
      // Net: $50 - $30 = $20
      expect(result[0].balance).toBe(20);
      expect(result[0].expenseCount).toBe(2);
    });
  });
});

