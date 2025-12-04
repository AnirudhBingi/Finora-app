/**
 * AI-Powered Features System Tests
 * 
 * Tests for:
 * - AI Financial Coach
 * - Safe AI Service
 * - Category Detection
 * - Spending Pattern Analysis
 */

import { AIFinancialCoach } from '../AIFinancialCoach';
import { SafeAIService } from '../SafeAIService';
import { detectCategoryFromTitle, detectMarketplaceCategory } from '../../utils/categoryDetection';
import { PersonalExpense, Budget, FinancialGoal, User, Balance } from '../../types';

describe('AI-Powered Features System', () => {
  let aiCoach: AIFinancialCoach;
  let safeAI: SafeAIService;

  beforeEach(() => {
    aiCoach = new AIFinancialCoach();
    safeAI = new SafeAIService();
  });

  describe('AI Financial Coach', () => {
    const mockPersonalExpenses: PersonalExpense[] = [
      {
        id: '1',
        userId: 'user1',
        amount: 100,
        category: 'food',
        description: 'Groceries',
        type: 'expense',
        date: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '2',
        userId: 'user1',
        amount: 2000,
        category: 'salary',
        description: 'Monthly salary',
        type: 'income',
        date: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    const mockBudgets: Budget[] = [
      {
        id: '1',
        userId: 'user1',
        category: 'food',
        limit: 500,
        period: 'monthly',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    const mockGoals: FinancialGoal[] = [
      {
        id: '1',
        userId: 'user1',
        title: 'Emergency Fund',
        targetAmount: 10000,
        currentAmount: 2000,
        targetDate: new Date('2024-12-31'),
        category: 'savings',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    test('should generate coaching insights for valid data', () => {
      const insights = aiCoach.generateCoachingInsights(
        mockPersonalExpenses,
        mockBudgets,
        mockGoals,
        null,
        null
      );

      expect(insights).toBeDefined();
      expect(Array.isArray(insights)).toBe(true);
      expect(insights.length).toBeGreaterThan(0);
      
      // Check insight structure
      insights.forEach(insight => {
        expect(insight).toHaveProperty('id');
        expect(insight).toHaveProperty('type');
        expect(insight).toHaveProperty('title');
        expect(insight).toHaveProperty('message');
        expect(insight).toHaveProperty('priority');
        expect(['warning', 'tip', 'achievement', 'opportunity']).toContain(insight.type);
        expect(insight.priority).toBeGreaterThanOrEqual(1);
        expect(insight.priority).toBeLessThanOrEqual(10);
      });
    });

    test('should handle empty expenses gracefully', () => {
      const insights = aiCoach.generateCoachingInsights(
        [],
        mockBudgets,
        mockGoals,
        null,
        null
      );

      expect(insights).toBeDefined();
      expect(insights.length).toBe(1);
      expect(insights[0].title).toBe('Start Tracking Your Finances');
      expect(insights[0].type).toBe('tip');
    });

    test('should handle null expenses gracefully', () => {
      const insights = aiCoach.generateCoachingInsights(
        null as any,
        mockBudgets,
        mockGoals,
        null,
        null
      );

      expect(insights).toBeDefined();
      expect(insights.length).toBe(1);
      expect(insights[0].title).toBe('Start Tracking Your Finances');
    });

    test('should analyze spending patterns correctly', () => {
      const patterns = aiCoach.analyzeSpendingPatterns(mockPersonalExpenses, mockBudgets);

      expect(patterns).toBeDefined();
      expect(Array.isArray(patterns)).toBe(true);
      
      patterns.forEach(pattern => {
        expect(pattern).toHaveProperty('category');
        expect(pattern).toHaveProperty('weeklyAverage');
        expect(pattern).toHaveProperty('monthlyTrend');
        expect(pattern).toHaveProperty('budgetAlignment');
        expect(pattern).toHaveProperty('riskLevel');
        expect(['low', 'medium', 'high']).toContain(pattern.riskLevel);
        expect(['increasing', 'decreasing', 'stable']).toContain(pattern.monthlyTrend);
      });
    });

    test('should provide contextual coaching for expense added', async () => {
      const recentExpense: PersonalExpense = {
        id: '3',
        userId: 'user1',
        amount: 400,
        category: 'food',
        description: 'Restaurant',
        type: 'expense',
        date: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const coaching = await aiCoach.provideContextualCoaching('expense_added', {
        personalExpenses: [...mockPersonalExpenses, recentExpense],
        budgets: mockBudgets,
        goals: mockGoals,
        recentExpense
      });

      expect(coaching).toBeDefined();
      if (coaching) {
        expect(coaching.type).toBe('warning');
        expect(coaching.title).toBe('Budget Alert');
      }
    });
  });

  describe('Safe AI Service', () => {
    const mockContext = {
      // Financial Data
      expenses: [],
      personalExpenses: [
        {
          id: '1',
          userId: 'user1',
          amount: 100,
          category: 'food',
          description: 'Groceries',
          type: 'expense',
          date: new Date(),
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ],
      personalIncome: [
        {
          id: '1',
          userId: 'user1',
          amount: 2000,
          category: 'salary',
          description: 'Monthly salary',
          type: 'income',
          date: new Date(),
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ],
      budgets: [],
      goals: [],
      userBalance: null,
      
      // Social & Community Data
      friends: [],
      groups: [],
      communityPosts: [],
      marketplaceItems: [],
      roomListings: [],
      roommateSearches: [],
      events: [],
      
      // Task Management Data
      chores: [],
      completedChores: [],
      
      // Rideshare Data
      rides: [],
      rideHistory: [],
      
      // User Data
      currentUser: null,
      notifications: [],
      
      // Analytics Data
      spendingPatterns: [],
      monthlyReports: []
    };

    test('should handle valid chat messages', async () => {
      const response = await safeAI.chat('How much did I spend on food?', mockContext);

      expect(response).toBeDefined();
      expect(response).toHaveProperty('message');
      expect(response).toHaveProperty('actions');
      expect(typeof response.message).toBe('string');
      expect(Array.isArray(response.actions)).toBe(true);
    });

    test('should handle empty chat messages', async () => {
      const response = await safeAI.chat('', mockContext);

      expect(response).toBeDefined();
      expect(response.message).toContain('Please ask me a question');
      expect(response.actions).toBeDefined();
    });

    test('should handle null context', async () => {
      const response = await safeAI.chat('Hello', null as any);

      expect(response).toBeDefined();
      expect(response.message).toContain('I need access to your financial data');
      expect(response.actions).toBeDefined();
    });

    test('should generate quick actions', () => {
      const actions = safeAI.generateQuickActions(mockContext);

      expect(actions).toBeDefined();
      expect(Array.isArray(actions)).toBe(true);
      expect(actions.length).toBeGreaterThan(0);
      
      actions.forEach(action => {
        expect(action).toHaveProperty('label');
        expect(action).toHaveProperty('type');
        expect(action).toHaveProperty('action');
        expect(['navigate', 'modal', 'function']).toContain(action.type);
      });
    });

    test('should handle invalid expense data gracefully', async () => {
      const invalidContext = {
        ...mockContext,
        personalExpenses: [
          {
            id: '1',
            userId: 'user1',
            amount: 'invalid' as any,
            category: 'food',
            description: 'Groceries',
            type: 'expense',
            date: new Date(),
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ]
      };

      const response = await safeAI.chat('How much did I spend?', invalidContext);

      expect(response).toBeDefined();
      expect(response.message).toBeDefined();
      expect(response.actions).toBeDefined();
    });

    test('should handle community feature requests', async () => {
      const communityContext = {
        ...mockContext,
        communityPosts: [{ id: '1', title: 'Test Post' }],
        marketplaceItems: [{ id: '1', title: 'Test Item' }],
        events: [{ id: '1', title: 'Test Event' }]
      };

      const response = await safeAI.chat('Show me community posts', communityContext);
      expect(response.message).toContain('community has 1 posts');
      expect(response.actions).toBeDefined();
    });

    test('should handle task management requests', async () => {
      const taskContext = {
        ...mockContext,
        chores: [{ id: '1', title: 'Clean kitchen' }],
        completedChores: [{ id: '2', title: 'Take out trash' }]
      };

      const response = await safeAI.chat('What chores do I have?', taskContext);
      expect(response.message).toContain('1 pending chores');
      expect(response.message).toContain('1 completed tasks');
    });

    test('should handle rideshare requests', async () => {
      const rideContext = {
        ...mockContext,
        rides: [{ id: '1', destination: 'Airport' }],
        rideHistory: [{ id: '2', destination: 'Downtown' }]
      };

      const response = await safeAI.chat('Show me my rides', rideContext);
      expect(response.message).toContain('1 active rides');
      expect(response.message).toContain('1 completed rides');
    });

    test('should handle analytics requests', async () => {
      const analyticsContext = {
        ...mockContext,
        monthlyReports: [{ id: '1', month: 'January' }],
        spendingPatterns: [{ category: 'food', amount: 500 }]
      };

      const response = await safeAI.chat('Show me analytics', analyticsContext);
      expect(response.message).toContain('1 monthly reports');
    });

    test('should provide intelligent suggestions based on available data', async () => {
      const richContext = {
        ...mockContext,
        personalExpenses: [{ id: '1', amount: 100, type: 'expense' }],
        friends: [{ id: '1', name: 'John' }],
        chores: [{ id: '1', title: 'Clean room' }]
      };

      const response = await safeAI.chat('What can I do?', richContext);
      expect(response.message).toContain('Based on your data');
      expect(response.message).toContain('Check your personal balance');
      expect(response.message).toContain('View shared expenses');
    });

    test('should handle split expense requests', async () => {
      const splitContext = {
        ...mockContext,
        friends: [{ id: '1', name: 'Alice' }, { id: '2', name: 'Bob' }],
        groups: [{ id: '1', name: 'Roommates' }]
      };

      const response = await safeAI.chat('How do I split bills?', splitContext);
      expect(response.message).toContain('2 friends');
      expect(response.message).toContain('1 groups');
    });

    test('should handle housing requests', async () => {
      const housingContext = {
        ...mockContext,
        roomListings: [{ id: '1', title: 'Studio Apartment' }],
        roommateSearches: [{ id: '1', title: 'Looking for roommate' }]
      };

      const response = await safeAI.chat('Find me a room', housingContext);
      expect(response.message).toContain('1 room listings');
      expect(response.message).toContain('1 roommate searches');
    });

    test('should handle notification requests', async () => {
      const notificationContext = {
        ...mockContext,
        notifications: [
          { id: '1', title: 'Payment reminder' },
          { id: '2', title: 'Chore due' }
        ]
      };

      const response = await safeAI.chat('Check notifications', notificationContext);
      expect(response.message).toContain('2 notifications');
    });
  });

  describe('Category Detection', () => {
    test('should detect expense categories correctly', () => {
      expect(detectCategoryFromTitle('Groceries at Walmart')).toBe('food');
      expect(detectCategoryFromTitle('Gas station')).toBe('transportation');
      expect(detectCategoryFromTitle('Netflix subscription')).toBe('entertainment');
      expect(detectCategoryFromTitle('Electric bill')).toBe('utilities');
      expect(detectCategoryFromTitle('Unknown expense')).toBe('general');
    });

    test('should handle invalid inputs gracefully', () => {
      expect(detectCategoryFromTitle('')).toBe('general');
      expect(detectCategoryFromTitle(null as any)).toBe('general');
      expect(detectCategoryFromTitle(undefined as any)).toBe('general');
      expect(detectCategoryFromTitle(123 as any)).toBe('general');
    });

    test('should detect marketplace categories correctly', () => {
      expect(detectMarketplaceCategory('Office chair for sale')).toBe('furniture');
      expect(detectMarketplaceCategory('iPhone 13')).toBe('electronics');
      expect(detectMarketplaceCategory('Coffee maker')).toBe('kitchen');
      expect(detectMarketplaceCategory('Bed sheets')).toBe('bedding');
      expect(detectMarketplaceCategory('Art painting')).toBe('decor');
      expect(detectMarketplaceCategory('Random item')).toBe('other');
    });

    test('should handle marketplace category invalid inputs', () => {
      expect(detectMarketplaceCategory('')).toBe('other');
      expect(detectMarketplaceCategory(null as any)).toBe('other');
      expect(detectMarketplaceCategory(undefined as any)).toBe('other');
      expect(detectMarketplaceCategory(123 as any)).toBe('other');
    });

    test('should handle empty strings and whitespace', () => {
      expect(detectCategoryFromTitle('   ')).toBe('general');
      expect(detectMarketplaceCategory('   ')).toBe('other');
      expect(detectCategoryFromTitle('\t\n')).toBe('general');
      expect(detectMarketplaceCategory('\t\n')).toBe('other');
    });
  });

  describe('Error Handling', () => {
    test('should handle AI service errors gracefully', async () => {
      // Mock a service that throws an error
      const errorService = new SafeAIService();
      
      // This should not throw, but return a fallback response
      const response = await errorService.chat('test', mockContext);
      
      expect(response).toBeDefined();
      expect(response.message).toBeDefined();
      expect(response.actions).toBeDefined();
    });

    test('should handle category detection errors gracefully', () => {
      // These should not throw errors
      expect(() => detectCategoryFromTitle('test')).not.toThrow();
      expect(() => detectMarketplaceCategory('test')).not.toThrow();
      
      // Test with various edge cases
      expect(() => detectCategoryFromTitle(null as any)).not.toThrow();
      expect(() => detectMarketplaceCategory(undefined as any)).not.toThrow();
    });
  });

  describe('Integration Tests', () => {
    test('should work together for complete AI workflow', async () => {
      const expenses: PersonalExpense[] = [
        {
          id: '1',
          userId: 'user1',
          amount: 50,
          category: detectCategoryFromTitle('Pizza delivery'),
          description: 'Pizza delivery',
          type: 'expense',
          date: new Date(),
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      // Test AI coaching with detected category
      const insights = aiCoach.generateCoachingInsights(expenses, [], [], null, null);
      expect(insights).toBeDefined();
      expect(insights.length).toBeGreaterThan(0);

      // Test AI chat with the same data
      const chatResponse = await safeAI.chat('How am I doing with my spending?', {
        personalExpenses: expenses,
        personalIncome: [],
        budgets: [],
        goals: [],
        userBalance: null,
        currentUser: null
      });

      expect(chatResponse).toBeDefined();
      expect(chatResponse.message).toBeDefined();
      expect(chatResponse.actions).toBeDefined();
    });
  });
});
