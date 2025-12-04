import { BudgetGoalTracker } from '../BudgetGoalTracker';
import { AIFinancialCoach } from '../AIFinancialCoach';
import { Budget, FinancialGoal, PersonalExpense, Expense, Transaction } from '../../types';

describe('Personal Finance Management System', () => {
  const mockBudget: Budget = {
    id: '1',
    userId: 'user1',
    category: 'food',
    limit: 500,
    currency: 'USD',
    period: 'monthly',
    isActive: true,
    isHomeCountry: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPersonalExpense: PersonalExpense = {
    id: '1',
    userId: 'user1',
    title: 'Lunch',
    description: 'Restaurant meal',
    amount: 25,
    currency: 'USD',
    category: 'food',
    type: 'expense',
    date: new Date(),
    isHomeCountry: false,
    createdAt: new Date(),
  };

  const mockSplitExpense: Expense = {
    id: '2',
    title: 'Dinner with friends',
    description: 'Split dinner',
    amount: 100,
    currency: 'USD',
    category: 'food',
    paidBy: 'user1',
    splitBetween: ['user1', 'user2'],
    date: new Date(),
    createdAt: new Date(),
    isDraft: false,
    splitMethod: 'equal',
    isRideShare: false,
  };

  describe('BudgetGoalTracker', () => {
    const tracker = new BudgetGoalTracker();

    it('should calculate budget usage correctly', () => {
      const usage = tracker.calculateBudgetUsage(
        mockBudget,
        [mockPersonalExpense],
        [mockSplitExpense],
        [],
        'user1'
      );

      expect(usage.totalSpent).toBe(75); // 25 personal + 50 split share
      expect(usage.remainingAmount).toBe(425); // 500 - 75
      expect(usage.usagePercentage).toBe(15); // 75/500 * 100
      expect(usage.isExceeded).toBe(false);
    });

    it('should handle currency conversion', () => {
      const budgetINR: Budget = {
        ...mockBudget,
        currency: 'INR',
        limit: 41500, // ~500 USD
      };

      const usage = tracker.calculateBudgetUsage(
        budgetINR,
        [mockPersonalExpense],
        [],
        [],
        'user1'
      );

      expect(usage.totalSpent).toBeCloseTo(2075, 0); // 25 USD converted to INR
      expect(usage.remainingAmount).toBeCloseTo(39425, 0);
    });

    it('should handle invalid amounts gracefully', () => {
      const invalidExpense: PersonalExpense = {
        ...mockPersonalExpense,
        amount: NaN,
      };

      const usage = tracker.calculateBudgetUsage(
        mockBudget,
        [invalidExpense],
        [],
        [],
        'user1'
      );

      expect(usage.totalSpent).toBe(0);
      expect(usage.remainingAmount).toBe(500);
    });
  });

  describe('AIFinancialCoach', () => {
    const coach = new AIFinancialCoach();

    it('should analyze spending patterns correctly', () => {
      const patterns = coach.analyzeSpendingPatterns([mockPersonalExpense], [mockBudget]);

      expect(patterns).toHaveLength(1);
      expect(patterns[0].category).toBe('food');
      expect(patterns[0].weeklyAverage).toBe(25);
      expect(patterns[0].budgetAlignment).toBe(5); // 25/500 * 100
      expect(patterns[0].riskLevel).toBe('low');
    });

    it('should generate coaching insights for low savings rate', () => {
      const income: PersonalExpense = {
        ...mockPersonalExpense,
        type: 'income',
        amount: 100,
      };

      const insights = coach.generateCoachingInsights(
        [income, mockPersonalExpense],
        [mockBudget],
        [],
        null,
        null
      );

      const savingsInsight = insights.find(i => i.id === 'savings_rate_low');
      expect(savingsInsight).toBeDefined();
      expect(savingsInsight?.type).toBe('opportunity');
    });

    it('should handle empty data gracefully', () => {
      const insights = coach.generateCoachingInsights([], [], [], null, null);

      expect(insights).toHaveLength(1);
      expect(insights[0].id).toBe('no-data');
      expect(insights[0].type).toBe('tip');
    });
  });
});
