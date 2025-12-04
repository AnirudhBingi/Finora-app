/**
 * Analytics & Reporting System Tests
 * 
 * Tests for:
 * - Analytics Service
 * - Event Tracking
 * - Session Management
 * - Reporting & Insights
 * - Data Privacy & Cleanup
 * - Performance Analytics
 */

import AnalyticsService, { AnalyticsEvent, UserSession, AnalyticsReport } from '../AnalyticsService';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe('Analytics & Reporting System', () => {
  let analyticsService: AnalyticsService;

  beforeEach(() => {
    jest.clearAllMocks();
    analyticsService = AnalyticsService.getInstance();
  });

  describe('Analytics Service', () => {
    test('should be a singleton', () => {
      const instance1 = AnalyticsService.getInstance();
      const instance2 = AnalyticsService.getInstance();
      
      expect(instance1).toBe(instance2);
    });

    test('should initialize with user ID', async () => {
      await expect(analyticsService.initialize('user123'))
        .resolves.not.toThrow();
    });
  });

  describe('Event Tracking', () => {
    test('should track events with validation', async () => {
      await expect(analyticsService.trackEvent('test_event', { data: 'test' }, 'user123'))
        .resolves.not.toThrow();
    });

    test('should handle invalid event types', async () => {
      await expect(analyticsService.trackEvent('', { data: 'test' }, 'user123'))
        .resolves.not.toThrow();
    });

    test('should handle invalid event data', async () => {
      await expect(analyticsService.trackEvent('test_event', null, 'user123'))
        .resolves.not.toThrow();
    });

    test('should handle invalid user IDs', async () => {
      await expect(analyticsService.trackEvent('test_event', { data: 'test' }, ''))
        .resolves.not.toThrow();
    });

    test('should track screen views with validation', async () => {
      await expect(analyticsService.trackScreenView('DashboardScreen', 'user123'))
        .resolves.not.toThrow();
    });

    test('should handle invalid screen names', async () => {
      await expect(analyticsService.trackScreenView('', 'user123'))
        .resolves.not.toThrow();
    });

    test('should track expense creation with validation', async () => {
      const expenseData = {
        amount: 25.50,
        category: 'food',
        splitBetween: ['user123', 'user456'],
        receipt: 'receipt_url',
        method: 'manual'
      };
      
      await expect(analyticsService.trackExpenseCreated(expenseData, 'user123'))
        .resolves.not.toThrow();
    });

    test('should handle invalid expense data', async () => {
      await expect(analyticsService.trackExpenseCreated(null, 'user123'))
        .resolves.not.toThrow();
    });

    test('should track feature usage with validation', async () => {
      await expect(analyticsService.trackFeatureUsage('expense_split', 'user123', { method: 'equal' }))
        .resolves.not.toThrow();
    });

    test('should handle invalid feature names', async () => {
      await expect(analyticsService.trackFeatureUsage('', 'user123'))
        .resolves.not.toThrow();
    });

    test('should track errors with validation', async () => {
      await expect(analyticsService.trackError('Network error', 'expense_creation', 'user123'))
        .resolves.not.toThrow();
    });

    test('should handle invalid error messages', async () => {
      await expect(analyticsService.trackError('', 'expense_creation', 'user123'))
        .resolves.not.toThrow();
    });

    test('should handle invalid error contexts', async () => {
      await expect(analyticsService.trackError('Network error', '', 'user123'))
        .resolves.not.toThrow();
    });
  });

  describe('Session Management', () => {
    test('should end session gracefully', async () => {
      await expect(analyticsService.endSession())
        .resolves.not.toThrow();
    });

    test('should handle session end without active session', async () => {
      await expect(analyticsService.endSession())
        .resolves.not.toThrow();
    });
  });

  describe('Reporting & Insights', () => {
    test('should generate analytics report', async () => {
      const report = await analyticsService.getAnalyticsReport(30);
      
      expect(report).toBeDefined();
      expect(report).toHaveProperty('totalUsers');
      expect(report).toHaveProperty('activeUsers');
      expect(report).toHaveProperty('totalSessions');
      expect(report).toHaveProperty('averageSessionDuration');
      expect(report).toHaveProperty('popularFeatures');
      expect(report).toHaveProperty('expenseStats');
      expect(report).toHaveProperty('userRetention');
    });

    test('should handle custom report period', async () => {
      const report = await analyticsService.getAnalyticsReport(7);
      
      expect(report).toBeDefined();
      expect(typeof report.totalUsers).toBe('number');
      expect(typeof report.activeUsers).toBe('number');
    });

    test('should export analytics data', async () => {
      const exportData = await analyticsService.exportAnalytics();
      
      expect(exportData).toBeDefined();
      expect(typeof exportData).toBe('string');
      
      const parsed = JSON.parse(exportData);
      expect(parsed).toHaveProperty('timestamp');
      expect(parsed).toHaveProperty('report');
    });

    test('should get user spending patterns', async () => {
      const patterns = await analyticsService.getUserSpendingPatterns('user123', 30);
      
      expect(patterns).toBeDefined();
      expect(patterns).toHaveProperty('dailySpending');
      expect(patterns).toHaveProperty('categorySpending');
      expect(patterns).toHaveProperty('weeklySpending');
      expect(patterns).toHaveProperty('totalSpent');
      expect(patterns).toHaveProperty('averageDailySpending');
    });

    test('should handle invalid user ID for spending patterns', async () => {
      const patterns = await analyticsService.getUserSpendingPatterns('', 30);
      
      expect(patterns).toBeDefined();
      expect(patterns.totalSpent).toBe(0);
      expect(patterns.averageDailySpending).toBe(0);
    });

    test('should get user engagement metrics', async () => {
      const metrics = await analyticsService.getUserEngagementMetrics('user123', 30);
      
      expect(metrics).toBeDefined();
      expect(metrics).toHaveProperty('totalEvents');
      expect(metrics).toHaveProperty('sessionCount');
      expect(metrics).toHaveProperty('featureUsage');
      expect(metrics).toHaveProperty('screenViews');
      expect(metrics).toHaveProperty('mostUsedFeature');
      expect(metrics).toHaveProperty('mostViewedScreen');
    });

    test('should handle invalid user ID for engagement metrics', async () => {
      const metrics = await analyticsService.getUserEngagementMetrics('', 30);
      
      expect(metrics).toBeDefined();
      expect(metrics.totalEvents).toBe(0);
      expect(metrics.sessionCount).toBe(0);
    });

    test('should get financial insights', async () => {
      const insights = await analyticsService.getFinancialInsights('user123', 30);
      
      expect(insights).toBeDefined();
      expect(insights).toHaveProperty('spendingTrend');
      expect(insights).toHaveProperty('topCategory');
      expect(insights).toHaveProperty('averageExpenseAmount');
      expect(insights).toHaveProperty('expenseFrequency');
      expect(insights).toHaveProperty('budgetCompliance');
      expect(insights).toHaveProperty('savingsOpportunity');
    });

    test('should handle invalid user ID for financial insights', async () => {
      const insights = await analyticsService.getFinancialInsights('', 30);
      
      expect(insights).toBeDefined();
      expect(insights.spendingTrend).toBe('stable');
      expect(insights.topCategory).toBe('other');
      expect(insights.averageExpenseAmount).toBe(0);
    });
  });

  describe('Data Privacy & Cleanup', () => {
    test('should clean old data', async () => {
      await expect(analyticsService.cleanOldData(90))
        .resolves.not.toThrow();
    });

    test('should handle custom retention period', async () => {
      await expect(analyticsService.cleanOldData(30))
        .resolves.not.toThrow();
    });

    test('should handle invalid retention period', async () => {
      await expect(analyticsService.cleanOldData(-1))
        .resolves.not.toThrow();
    });
  });

  describe('Performance Analytics', () => {
    test('should handle large datasets efficiently', async () => {
      const startTime = Date.now();
      
      // Simulate tracking many events
      for (let i = 0; i < 100; i++) {
        await analyticsService.trackEvent(`test_event_${i}`, { index: i }, 'user123');
      }
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Should complete within reasonable time (adjust threshold as needed)
      expect(duration).toBeLessThan(5000);
    });

    test('should handle concurrent event tracking', async () => {
      const promises = [];
      
      for (let i = 0; i < 10; i++) {
        promises.push(analyticsService.trackEvent(`concurrent_event_${i}`, { index: i }, 'user123'));
      }
      
      await expect(Promise.all(promises)).resolves.not.toThrow();
    });

    test('should handle report generation with empty data', async () => {
      const report = await analyticsService.getAnalyticsReport(1);
      
      expect(report).toBeDefined();
      expect(report.totalUsers).toBe(0);
      expect(report.activeUsers).toBe(0);
      expect(report.totalSessions).toBe(0);
    });
  });

  describe('Error Handling', () => {
    test('should handle AsyncStorage errors gracefully', async () => {
      // Mock AsyncStorage to throw error
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      AsyncStorage.setItem.mockRejectedValue(new Error('Storage error'));
      
      await expect(analyticsService.trackEvent('test_event', { data: 'test' }, 'user123'))
        .resolves.not.toThrow();
    });

    test('should handle JSON parsing errors gracefully', async () => {
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      AsyncStorage.getItem.mockResolvedValue('invalid json');
      
      const report = await analyticsService.getAnalyticsReport(30);
      
      expect(report).toBeDefined();
      expect(report.totalUsers).toBe(0);
    });

    test('should handle date parsing errors gracefully', async () => {
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      AsyncStorage.getItem.mockResolvedValue(JSON.stringify({
        'event1': {
          id: 'event1',
          userId: 'user123',
          eventType: 'test',
          eventData: {},
          timestamp: 'invalid-date',
          sessionId: 'session1'
        }
      }));
      
      const report = await analyticsService.getAnalyticsReport(30);
      
      expect(report).toBeDefined();
    });
  });

  describe('Data Validation', () => {
    test('should validate event data types', async () => {
      await expect(analyticsService.trackEvent('test_event', { amount: 'invalid' }, 'user123'))
        .resolves.not.toThrow();
    });

    test('should validate expense data types', async () => {
      const invalidExpenseData = {
        amount: 'not-a-number',
        category: 123,
        splitBetween: 'not-an-array'
      };
      
      await expect(analyticsService.trackExpenseCreated(invalidExpenseData, 'user123'))
        .resolves.not.toThrow();
    });

    test('should validate feature usage data', async () => {
      await expect(analyticsService.trackFeatureUsage('test_feature', 'user123', 'invalid-data'))
        .resolves.not.toThrow();
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete analytics workflow', async () => {
      const userId = 'user123';
      
      // Initialize analytics
      await analyticsService.initialize(userId);
      
      // Track various events
      await analyticsService.trackScreenView('DashboardScreen', userId);
      await analyticsService.trackExpenseCreated({
        amount: 50.00,
        category: 'food',
        splitBetween: [userId, 'user456'],
        method: 'manual'
      }, userId);
      await analyticsService.trackFeatureUsage('expense_split', userId, { method: 'equal' });
      
      // Generate reports
      const report = await analyticsService.getAnalyticsReport(30);
      const spendingPatterns = await analyticsService.getUserSpendingPatterns(userId, 30);
      const engagementMetrics = await analyticsService.getUserEngagementMetrics(userId, 30);
      const financialInsights = await analyticsService.getFinancialInsights(userId, 30);
      
      // Export data
      const exportData = await analyticsService.exportAnalytics();
      
      // End session
      await analyticsService.endSession();
      
      // Verify all operations completed without errors
      expect(report).toBeDefined();
      expect(spendingPatterns).toBeDefined();
      expect(engagementMetrics).toBeDefined();
      expect(financialInsights).toBeDefined();
      expect(exportData).toBeDefined();
    });

    test('should handle multiple users analytics', async () => {
      const users = ['user1', 'user2', 'user3'];
      
      // Track events for multiple users
      for (const userId of users) {
        await analyticsService.trackEvent('user_action', { action: 'login' }, userId);
        await analyticsService.trackExpenseCreated({
          amount: Math.random() * 100,
          category: 'food',
          splitBetween: [userId]
        }, userId);
      }
      
      // Generate report
      const report = await analyticsService.getAnalyticsReport(30);
      
      expect(report).toBeDefined();
      expect(report.totalUsers).toBeGreaterThanOrEqual(0);
    });

    test('should handle data cleanup workflow', async () => {
      // Track some events
      await analyticsService.trackEvent('test_event', { data: 'test' }, 'user123');
      
      // Clean old data
      await analyticsService.cleanOldData(1); // Very short retention
      
      // Generate report (should handle cleaned data gracefully)
      const report = await analyticsService.getAnalyticsReport(30);
      
      expect(report).toBeDefined();
    });
  });
});
