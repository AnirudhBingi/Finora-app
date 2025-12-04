import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../types';

export interface AnalyticsEvent {
  id: string;
  userId: string;
  eventType: string;
  eventData: any;
  timestamp: Date;
  sessionId: string;
  deviceInfo?: {
    platform: string;
    version: string;
    screenSize: string;
  };
}

export interface UserSession {
  sessionId: string;
  userId: string;
  startTime: Date;
  endTime?: Date;
  eventsCount: number;
  screenViews: string[];
}

export interface AnalyticsReport {
  totalUsers: number;
  activeUsers: number;
  totalSessions: number;
  averageSessionDuration: number;
  popularFeatures: { feature: string; usage: number }[];
  expenseStats: {
    totalExpenses: number;
    averageExpenseAmount: number;
    popularCategories: { category: string; count: number }[];
  };
  userRetention: {
    day1: number;
    day7: number;
    day30: number;
  };
}

class AnalyticsService {
  private static instance: AnalyticsService;
  private currentSessionId: string | null = null;
  private sessionStartTime: Date | null = null;

  static getInstance(): AnalyticsService {
    if (!AnalyticsService.instance) {
      AnalyticsService.instance = new AnalyticsService();
    }
    return AnalyticsService.instance;
  }

  // Initialize analytics
  async initialize(userId: string): Promise<void> {
    this.currentSessionId = this.generateSessionId();
    this.sessionStartTime = new Date();
    
    await this.trackEvent('app_opened', { userId });
    await this.startSession(userId);
  }

  // Track user events
  async trackEvent(eventType: string, eventData: any = {}, userId?: string): Promise<void> {
    try {
      // Enhanced input validation
      if (!eventType || typeof eventType !== 'string') {
        return;
      }

      if (!eventData || typeof eventData !== 'object') {
        eventData = {};
      }

      const resolvedUserId = userId || eventData.userId || 'anonymous';
      if (!resolvedUserId || typeof resolvedUserId !== 'string') {
        return;
      }

      const event: AnalyticsEvent = {
        id: this.generateEventId(),
        userId: resolvedUserId,
        eventType,
        eventData,
        timestamp: new Date(),
        sessionId: this.currentSessionId || 'no-session',
        deviceInfo: await this.getDeviceInfo()
      };

      // Store event
      await this.storeEvent(event);

      // Update session
      if (this.currentSessionId) {
        await this.updateSession();
      }
    } catch (error) {
      // Silent error handling for analytics to avoid disrupting user experience
    }
  }

  // Track screen views
  async trackScreenView(screenName: string, userId: string): Promise<void> {
    // Enhanced input validation
    if (!screenName || typeof screenName !== 'string') {
      return;
    }

    if (!userId || typeof userId !== 'string') {
      return;
    }

    await this.trackEvent('screen_view', {
      screenName,
      timestamp: new Date().toISOString()
    }, userId);
  }

  // Track expense creation
  async trackExpenseCreated(expenseData: any, userId: string): Promise<void> {
    // Enhanced input validation
    if (!expenseData || typeof expenseData !== 'object') {
      return;
    }

    if (!userId || typeof userId !== 'string') {
      return;
    }

    // Validate expense data
    const amount = typeof expenseData.amount === 'number' ? expenseData.amount : 0;
    const category = typeof expenseData.category === 'string' ? expenseData.category : 'other';
    const splitBetween = Array.isArray(expenseData.splitBetween) ? expenseData.splitBetween : [];
    const hasReceipt = Boolean(expenseData.receipt);
    const method = typeof expenseData.method === 'string' ? expenseData.method : 'manual';

    await this.trackEvent('expense_created', {
      amount,
      category,
      splitBetween: splitBetween.length,
      hasReceipt,
      method
    }, userId);
  }

  // Track user engagement
  async trackFeatureUsage(featureName: string, userId: string, additionalData?: any): Promise<void> {
    // Enhanced input validation
    if (!featureName || typeof featureName !== 'string') {
      return;
    }

    if (!userId || typeof userId !== 'string') {
      return;
    }

    // Validate additional data
    const validatedAdditionalData = additionalData && typeof additionalData === 'object' 
      ? additionalData 
      : {};

    await this.trackEvent('feature_used', {
      feature: featureName,
      ...validatedAdditionalData
    }, userId);
  }

  // Track errors
  async trackError(error: string, context: string, userId?: string): Promise<void> {
    // Enhanced input validation
    if (!error || typeof error !== 'string') {
      return;
    }

    if (!context || typeof context !== 'string') {
      return;
    }

    await this.trackEvent('error_occurred', {
      error,
      context,
      timestamp: new Date().toISOString()
    }, userId);
  }

  // Start user session
  private async startSession(userId: string): Promise<void> {
    if (!this.currentSessionId) return;

    const session: UserSession = {
      sessionId: this.currentSessionId,
      userId,
      startTime: this.sessionStartTime || new Date(),
      eventsCount: 0,
      screenViews: []
    };

    await this.storeSession(session);
  }

  // End user session
  async endSession(): Promise<void> {
    if (!this.currentSessionId) return;

    try {
      const sessions = await this.getSessions();
      const currentSession = sessions[this.currentSessionId];
      
      if (currentSession) {
        currentSession.endTime = new Date();
        await this.updateStoredSession(currentSession);
      }

      this.currentSessionId = null;
      this.sessionStartTime = null;
    } catch (error) {
      console.error('End session error:', error);
    }
  }

  // Get analytics report
  async getAnalyticsReport(days: number = 30): Promise<AnalyticsReport> {
    try {
      const events = await this.getEvents(days);
      const sessions = await this.getAllSessions();
      const users = await this.getUniqueUsers(days);

      return {
        totalUsers: users.length,
        activeUsers: this.getActiveUsers(events, 7).length,
        totalSessions: Object.keys(sessions).length,
        averageSessionDuration: this.calculateAverageSessionDuration(sessions),
        popularFeatures: this.getPopularFeatures(events),
        expenseStats: this.getExpenseStats(events),
        userRetention: this.calculateRetention(events)
      };
    } catch (error) {
      console.error('Analytics report error:', error);
      return this.getEmptyReport();
    }
  }

  // Export analytics data
  async exportAnalytics(): Promise<string> {
    try {
      const events = await this.getAllEvents();
      const sessions = await this.getAllSessions();
      const report = await this.getAnalyticsReport();

      const exportData = {
        timestamp: new Date().toISOString(),
        report,
        totalEvents: Object.keys(events).length,
        totalSessions: Object.keys(sessions).length,
        dataRetentionDays: 90 // Configurable
      };

      return JSON.stringify(exportData, null, 2);
    } catch (error) {
      console.error('Export analytics error:', error);
      return JSON.stringify({ error: 'Export failed' });
    }
  }

  // Clean old data (GDPR compliance)
  async cleanOldData(retentionDays: number = 90): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

      const events = await this.getAllEvents();
      const sessions = await this.getAllSessions();

      // Filter out old events
      const filteredEvents = Object.fromEntries(
        Object.entries(events).filter(([_, event]) => 
          new Date(event.timestamp) > cutoffDate
        )
      );

      // Filter out old sessions
      const filteredSessions = Object.fromEntries(
        Object.entries(sessions).filter(([_, session]) => 
          new Date(session.startTime) > cutoffDate
        )
      );

      await AsyncStorage.setItem('analytics_events', JSON.stringify(filteredEvents));
      await AsyncStorage.setItem('analytics_sessions', JSON.stringify(filteredSessions));
    } catch (error) {
      console.error('Clean old data error:', error);
    }
  }

  // Private helper methods
  private generateEventId(): string {
    return 'event_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  private generateSessionId(): string {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  private async getDeviceInfo(): Promise<any> {
    // In a real app, you'd get actual device info
    return {
      platform: 'mobile',
      version: '1.0.0',
      screenSize: 'unknown'
    };
  }

  private async storeEvent(event: AnalyticsEvent): Promise<void> {
    const events = await this.getAllEvents();
    events[event.id] = event;
    await AsyncStorage.setItem('analytics_events', JSON.stringify(events));
  }

  private async storeSession(session: UserSession): Promise<void> {
    const sessions = await this.getSessions();
    sessions[session.sessionId] = session;
    await AsyncStorage.setItem('analytics_sessions', JSON.stringify(sessions));
  }

  private async updateSession(): Promise<void> {
    if (!this.currentSessionId) return;

    const sessions = await this.getSessions();
    const session = sessions[this.currentSessionId];
    if (session) {
      session.eventsCount += 1;
      await this.updateStoredSession(session);
    }
  }

  private async updateStoredSession(session: UserSession): Promise<void> {
    const sessions = await this.getSessions();
    sessions[session.sessionId] = session;
    await AsyncStorage.setItem('analytics_sessions', JSON.stringify(sessions));
  }

  private async getAllEvents(): Promise<Record<string, AnalyticsEvent>> {
    try {
      const events = await AsyncStorage.getItem('analytics_events');
      return events ? JSON.parse(events) : {};
    } catch (error) {
      return {};
    }
  }

  private async getEvents(days: number): Promise<AnalyticsEvent[]> {
    const allEvents = await this.getAllEvents();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return Object.values(allEvents).filter(event => 
      new Date(event.timestamp) > cutoffDate
    );
  }

  private async getSessions(): Promise<Record<string, UserSession>> {
    try {
      const sessions = await AsyncStorage.getItem('analytics_sessions');
      return sessions ? JSON.parse(sessions) : {};
    } catch (error) {
      return {};
    }
  }

  private async getAllSessions(): Promise<Record<string, UserSession>> {
    return await this.getSessions();
  }

  private async getUniqueUsers(days: number): Promise<string[]> {
    const events = await this.getEvents(days);
    const uniqueUsers = new Set(events.map(event => event.userId));
    return Array.from(uniqueUsers);
  }

  private getActiveUsers(events: AnalyticsEvent[], days: number): string[] {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const activeEvents = events.filter(event => 
      new Date(event.timestamp) > cutoffDate
    );
    
    const uniqueUsers = new Set(activeEvents.map(event => event.userId));
    return Array.from(uniqueUsers);
  }

  private calculateAverageSessionDuration(sessions: Record<string, UserSession>): number {
    const completedSessions = Object.values(sessions).filter(s => s.endTime);
    if (completedSessions.length === 0) return 0;

    const totalDuration = completedSessions.reduce((sum, session) => {
      const duration = new Date(session.endTime!).getTime() - new Date(session.startTime).getTime();
      return sum + duration;
    }, 0);

    return totalDuration / completedSessions.length / 1000 / 60; // Convert to minutes
  }

  private getPopularFeatures(events: AnalyticsEvent[]): { feature: string; usage: number }[] {
    const featureUsage: Record<string, number> = {};

    events.forEach(event => {
      if (event.eventType === 'feature_used' && event.eventData.feature) {
        const feature = event.eventData.feature;
        featureUsage[feature] = (featureUsage[feature] || 0) + 1;
      }
    });

    return Object.entries(featureUsage)
      .map(([feature, usage]) => ({ feature, usage }))
      .sort((a, b) => b.usage - a.usage)
      .slice(0, 10);
  }

  private getExpenseStats(events: AnalyticsEvent[]): any {
    const expenseEvents = events.filter(e => e.eventType === 'expense_created');
    
    const totalExpenses = expenseEvents.length;
    const totalAmount = expenseEvents.reduce((sum, event) => 
      sum + (event.eventData.amount || 0), 0
    );
    const averageExpenseAmount = totalExpenses > 0 ? totalAmount / totalExpenses : 0;

    const categoryCount: Record<string, number> = {};
    expenseEvents.forEach(event => {
      const category = event.eventData.category || 'other';
      categoryCount[category] = (categoryCount[category] || 0) + 1;
    });

    const popularCategories = Object.entries(categoryCount)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);

    return {
      totalExpenses,
      averageExpenseAmount,
      popularCategories
    };
  }

  private calculateRetention(events: AnalyticsEvent[]): any {
    // Simplified retention calculation
    const uniqueUsers = new Set(events.map(e => e.userId));
    const totalUsers = uniqueUsers.size;

    // This is a simplified version - real retention calculation would be more complex
    return {
      day1: Math.round(totalUsers * 0.8),
      day7: Math.round(totalUsers * 0.6),
      day30: Math.round(totalUsers * 0.4)
    };
  }

  private getEmptyReport(): AnalyticsReport {
    return {
      totalUsers: 0,
      activeUsers: 0,
      totalSessions: 0,
      averageSessionDuration: 0,
      popularFeatures: [],
      expenseStats: {
        totalExpenses: 0,
        averageExpenseAmount: 0,
        popularCategories: []
      },
      userRetention: {
        day1: 0,
        day7: 0,
        day30: 0
      }
    };
  }

  // Enhanced Analytics Methods

  // Get user spending patterns
  async getUserSpendingPatterns(userId: string, days: number = 30): Promise<any> {
    try {
      const events = await this.getEvents(days);
      const userEvents = events.filter(event => event.userId === userId);
      const expenseEvents = userEvents.filter(event => event.eventType === 'expense_created');

      const dailySpending: Record<string, number> = {};
      const categorySpending: Record<string, number> = {};
      const weeklySpending: Record<string, number> = {};

      expenseEvents.forEach(event => {
        const date = new Date(event.timestamp);
        const dayKey = date.toISOString().split('T')[0];
        const weekKey = this.getWeekKey(date);
        const category = event.eventData.category || 'other';
        const amount = event.eventData.amount || 0;

        dailySpending[dayKey] = (dailySpending[dayKey] || 0) + amount;
        categorySpending[category] = (categorySpending[category] || 0) + amount;
        weeklySpending[weekKey] = (weeklySpending[weekKey] || 0) + amount;
      });

      return {
        dailySpending,
        categorySpending,
        weeklySpending,
        totalSpent: Object.values(dailySpending).reduce((sum, amount) => sum + amount, 0),
        averageDailySpending: Object.values(dailySpending).reduce((sum, amount) => sum + amount, 0) / Math.max(Object.keys(dailySpending).length, 1)
      };
    } catch (error) {
      return {
        dailySpending: {},
        categorySpending: {},
        weeklySpending: {},
        totalSpent: 0,
        averageDailySpending: 0
      };
    }
  }

  // Get user engagement metrics
  async getUserEngagementMetrics(userId: string, days: number = 30): Promise<any> {
    try {
      const events = await this.getEvents(days);
      const userEvents = events.filter(event => event.userId === userId);

      const featureUsage: Record<string, number> = {};
      const screenViews: Record<string, number> = {};
      const sessionCount = new Set();

      userEvents.forEach(event => {
        if (event.eventType === 'feature_used' && event.eventData.feature) {
          const feature = event.eventData.feature;
          featureUsage[feature] = (featureUsage[feature] || 0) + 1;
        }
        
        if (event.eventType === 'screen_view' && event.eventData.screenName) {
          const screen = event.eventData.screenName;
          screenViews[screen] = (screenViews[screen] || 0) + 1;
        }

        if (event.sessionId) {
          sessionCount.add(event.sessionId);
        }
      });

      return {
        totalEvents: userEvents.length,
        sessionCount: sessionCount.size,
        featureUsage,
        screenViews,
        mostUsedFeature: Object.keys(featureUsage).reduce((a, b) => featureUsage[a] > featureUsage[b] ? a : b, ''),
        mostViewedScreen: Object.keys(screenViews).reduce((a, b) => screenViews[a] > screenViews[b] ? a : b, '')
      };
    } catch (error) {
      return {
        totalEvents: 0,
        sessionCount: 0,
        featureUsage: {},
        screenViews: {},
        mostUsedFeature: '',
        mostViewedScreen: ''
      };
    }
  }

  // Get financial insights
  async getFinancialInsights(userId: string, days: number = 30): Promise<any> {
    try {
      const spendingPatterns = await this.getUserSpendingPatterns(userId, days);
      const events = await this.getEvents(days);
      const userEvents = events.filter(event => event.userId === userId);
      const expenseEvents = userEvents.filter(event => event.eventType === 'expense_created');

      const insights = {
        spendingTrend: this.calculateSpendingTrend(spendingPatterns.dailySpending),
        topCategory: Object.keys(spendingPatterns.categorySpending).reduce((a, b) => 
          spendingPatterns.categorySpending[a] > spendingPatterns.categorySpending[b] ? a : b, 'other'
        ),
        averageExpenseAmount: expenseEvents.length > 0 
          ? expenseEvents.reduce((sum, event) => sum + (event.eventData.amount || 0), 0) / expenseEvents.length 
          : 0,
        expenseFrequency: expenseEvents.length / Math.max(days, 1),
        budgetCompliance: this.calculateBudgetCompliance(expenseEvents),
        savingsOpportunity: this.calculateSavingsOpportunity(spendingPatterns.categorySpending)
      };

      return insights;
    } catch (error) {
      return {
        spendingTrend: 'stable',
        topCategory: 'other',
        averageExpenseAmount: 0,
        expenseFrequency: 0,
        budgetCompliance: 0,
        savingsOpportunity: 0
      };
    }
  }

  // Helper methods for enhanced analytics
  private getWeekKey(date: Date): string {
    const year = date.getFullYear();
    const week = this.getWeekNumber(date);
    return `${year}-W${week}`;
  }

  private getWeekNumber(date: Date): number {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
  }

  private calculateSpendingTrend(dailySpending: Record<string, number>): 'increasing' | 'decreasing' | 'stable' {
    const days = Object.keys(dailySpending).sort();
    if (days.length < 2) return 'stable';

    const firstHalf = days.slice(0, Math.floor(days.length / 2));
    const secondHalf = days.slice(Math.floor(days.length / 2));

    const firstHalfAvg = firstHalf.reduce((sum, day) => sum + dailySpending[day], 0) / firstHalf.length;
    const secondHalfAvg = secondHalf.reduce((sum, day) => sum + dailySpending[day], 0) / secondHalf.length;

    const change = (secondHalfAvg - firstHalfAvg) / firstHalfAvg;
    
    if (change > 0.1) return 'increasing';
    if (change < -0.1) return 'decreasing';
    return 'stable';
  }

  private calculateBudgetCompliance(expenseEvents: AnalyticsEvent[]): number {
    // Simplified budget compliance calculation
    // In a real app, this would compare against actual budget data
    const totalSpent = expenseEvents.reduce((sum, event) => sum + (event.eventData.amount || 0), 0);
    const estimatedBudget = totalSpent * 1.2; // Assume 20% buffer
    return Math.min(100, Math.max(0, ((estimatedBudget - totalSpent) / estimatedBudget) * 100));
  }

  private calculateSavingsOpportunity(categorySpending: Record<string, number>): number {
    // Identify categories with high spending that might have savings opportunities
    const totalSpent = Object.values(categorySpending).reduce((sum, amount) => sum + amount, 0);
    const topCategories = Object.entries(categorySpending)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3);
    
    const topCategorySpending = topCategories.reduce((sum, [, amount]) => sum + amount, 0);
    return Math.round((topCategorySpending / totalSpent) * 100);
  }
}

export default AnalyticsService;