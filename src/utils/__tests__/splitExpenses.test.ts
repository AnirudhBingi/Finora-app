import { calculateIndividualAmounts } from '../balanceCalculator';
import { Expense } from '../../types';

describe('Split Expenses System', () => {
  const mockExpense: Expense = {
    id: '1',
    title: 'Test Expense',
    description: 'Test Description',
    amount: 100,
    currency: 'USD',
    category: 'food',
    paidBy: 'user1',
    splitBetween: ['user1', 'user2', 'user3'],
    date: new Date(),
    createdAt: new Date(),
    isDraft: false,
    splitMethod: 'equal',
    isRideShare: false,
  };

  describe('calculateIndividualAmounts', () => {
    it('should calculate equal split correctly', () => {
      const result = calculateIndividualAmounts(mockExpense);
      
      expect(result['user1']).toBe(33.33);
      expect(result['user2']).toBe(33.33);
      expect(result['user3']).toBe(33.34);
    });

    it('should calculate percentage split correctly', () => {
      const percentageExpense: Expense = {
        ...mockExpense,
        splitMethod: 'percentage',
        splitPercentages: {
          'user1': 50,
          'user2': 30,
          'user3': 20,
        },
      };

      const result = calculateIndividualAmounts(percentageExpense);
      
      expect(result['user1']).toBe(50);
      expect(result['user2']).toBe(30);
      expect(result['user3']).toBe(20);
    });

    it('should calculate custom split correctly', () => {
      const customExpense: Expense = {
        ...mockExpense,
        splitMethod: 'custom',
        splitAmounts: {
          'user1': 40,
          'user2': 35,
          'user3': 25,
        },
      };

      const result = calculateIndividualAmounts(customExpense);
      
      expect(result['user1']).toBe(40);
      expect(result['user2']).toBe(35);
      expect(result['user3']).toBe(25);
    });

    it('should handle missing split data gracefully', () => {
      const incompleteExpense: Expense = {
        ...mockExpense,
        splitMethod: 'percentage',
        splitPercentages: {
          'user1': 50,
          // Missing user2 and user3 percentages
        },
      };

      const result = calculateIndividualAmounts(incompleteExpense);
      
      expect(result['user1']).toBe(50);
      expect(result['user2']).toBe(0);
      expect(result['user3']).toBe(0);
    });
  });
});
