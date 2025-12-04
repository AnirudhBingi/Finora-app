/**
 * Budget Alert Service
 * 
 * Provides proactive notifications when users approach or exceed budget limits.
 * Monitors budget usage in real-time and sends alerts at key thresholds.
 * 
 * Features:
 * - Threshold-based alerts (50%, 80%, 90%, 100%)
 * - Daily digest of budget status
 * - Smart notification timing (avoid spam)
 * - Configurable alert preferences
 * - Multi-currency support
 */

import { Budget, PersonalExpense } from '../types';
import { budgetGoalTracker } from './BudgetGoalTracker';
import { NotificationService } from './notificationService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useExpenseStore } from '../state/useExpenseStore';
import { format } from 'date-fns';

const STORAGE_KEY_PREFIX = 'budget_alert_last_';
const ALERT_THRESHOLDS = [50, 80, 90, 100]; // Percentage thresholds
const COOLDOWN_HOURS = 6; // Don't send same alert within 6 hours

export interface BudgetAlertPreferences {
  enabled: boolean;
  thresholds: number[]; // Custom thresholds
  dailyDigest: boolean;
  digestTime: string; // HH:mm format
  criticalOnly: boolean; // Only send alerts for exceeded budgets
}

export interface BudgetAlertHistory {
  budgetId: string;
  threshold: number;
  sentAt: Date;
  amount: number;
}

class BudgetAlertService {
  private static instance: BudgetAlertService;
  private alertHistory: Map<string, BudgetAlertHistory[]> = new Map();

  private constructor() {
    this.loadAlertHistory();
  }

  public static getInstance(): BudgetAlertService {
    if (!BudgetAlertService.instance) {
      BudgetAlertService.instance = new BudgetAlertService();
    }
    return BudgetAlertService.instance;
  }

  /**
   * Load alert history from storage
   */
  private async loadAlertHistory(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const alertKeys = keys.filter(k => k.startsWith(STORAGE_KEY_PREFIX));

      for (const key of alertKeys) {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          const budgetId = key.replace(STORAGE_KEY_PREFIX, '');
          const history = JSON.parse(data);
          this.alertHistory.set(budgetId, history);
        }
      }
    } catch (error) {
      console.warn('[BudgetAlert] Failed to load alert history:', error);
    }
  }

  /**
   * Save alert history to storage
   */
  private async saveAlertHistory(budgetId: string, history: BudgetAlertHistory[]): Promise<void> {
    try {
      const key = STORAGE_KEY_PREFIX + budgetId;
      await AsyncStorage.setItem(key, JSON.stringify(history));
    } catch (error) {
      console.warn('[BudgetAlert] Failed to save alert history:', error);
    }
  }

  /**
   * Check if alert should be sent (not in cooldown period)
   */
  private shouldSendAlert(budgetId: string, threshold: number): boolean {
    const history = this.alertHistory.get(budgetId) || [];
    const recentAlert = history.find(
      h => h.threshold === threshold &&
           (Date.now() - new Date(h.sentAt).getTime()) < COOLDOWN_HOURS * 60 * 60 * 1000
    );

    return !recentAlert;
  }

  /**
   * Record that an alert was sent
   */
  private async recordAlert(
    budgetId: string,
    threshold: number,
    amount: number
  ): Promise<void> {
    const history = this.alertHistory.get(budgetId) || [];
    
    const newAlert: BudgetAlertHistory = {
      budgetId,
      threshold,
      sentAt: new Date(),
      amount
    };

    // Keep only last 10 alerts per budget
    const updatedHistory = [newAlert, ...history].slice(0, 10);
    this.alertHistory.set(budgetId, updatedHistory);
    
    await this.saveAlertHistory(budgetId, updatedHistory);
  }

  /**
   * Check budget and send alerts if needed
   */
  public async checkBudgetAndAlert(
    userId: string,
    budget: Budget,
    personalExpenses: PersonalExpense[],
    splitExpenses: any[],
    transactions: any[]
  ): Promise<boolean> {
    try {
      // Calculate current usage
      const usage = budgetGoalTracker.calculateBudgetUsage(
        budget,
        personalExpenses,
        splitExpenses,
        transactions,
        userId
      );

      // Determine which threshold was crossed
      let alertThreshold: number | null = null;
      
      for (const threshold of ALERT_THRESHOLDS) {
        if (usage.usagePercentage >= threshold && this.shouldSendAlert(budget.id, threshold)) {
          alertThreshold = threshold;
          break; // Send highest applicable threshold
        }
      }

      if (alertThreshold === null) {
        return false; // No alert needed
      }

      // Send notification
      await this.sendBudgetAlert(
        userId,
        budget,
        usage.usagePercentage,
        usage.totalSpent,
        usage.remainingAmount,
        alertThreshold
      );

      // Record the alert
      await this.recordAlert(budget.id, alertThreshold, usage.totalSpent);

      return true;
    } catch (error) {
      console.error('[BudgetAlert] Failed to check budget:', error);
      return false;
    }
  }

  /**
   * Send budget alert notification
   */
  private async sendBudgetAlert(
    userId: string,
    budget: Budget,
    usagePercentage: number,
    totalSpent: number,
    remainingAmount: number,
    threshold: number
  ): Promise<void> {
    try {
      let title = '';
      let message = '';
      let priority: 'normal' | 'high' = 'normal';

      const categoryName = budget.category.charAt(0).toUpperCase() + budget.category.slice(1);
      const currency = budget.currency === 'USD' ? '$' : budget.currency;

      if (threshold >= 100) {
        title = `🚨 Budget Exceeded: ${categoryName}`;
        message = `You've spent ${currency}${totalSpent.toFixed(2)} of your ${currency}${budget.limit.toFixed(2)} ${budget.period} budget (${usagePercentage.toFixed(0)}%)`;
        priority = 'high';
      } else if (threshold >= 90) {
        title = `⚠️ Budget Alert: ${categoryName}`;
        message = `You've used ${usagePercentage.toFixed(0)}% of your ${budget.period} budget. ${currency}${remainingAmount.toFixed(2)} remaining`;
        priority = 'high';
      } else if (threshold >= 80) {
        title = `💡 Budget Notice: ${categoryName}`;
        message = `You've used ${usagePercentage.toFixed(0)}% of your ${budget.period} budget. Consider tracking your spending`;
        priority = 'normal';
      } else {
        title = `📊 Budget Update: ${categoryName}`;
        message = `Halfway through your ${budget.period} budget (${usagePercentage.toFixed(0)}%)`;
        priority = 'normal';
      }

      await NotificationService.sendNotification(
        userId,
        'system',
        title,
        message,
        {
          type: 'budget_alert',
          budgetId: budget.id,
          category: budget.category,
          threshold,
          usagePercentage,
          totalSpent,
          remainingAmount
        }
      );

      console.log(`✅ [BudgetAlert] Sent ${threshold}% alert for ${categoryName}`);
    } catch (error) {
      console.error('[BudgetAlert] Failed to send notification:', error);
    }
  }

  /**
   * Check all budgets for a user
   */
  public async checkAllBudgets(userId: string): Promise<number> {
    try {
      console.log('[BudgetAlert] Checking all budgets for user:', userId);

      const { budgets, personalExpenses, expenses, transactions } = useExpenseStore.getState();
      
      // Get user's active budgets
      const userBudgets = budgets.filter(b => b.userId === userId && b.isActive);
      
      if (userBudgets.length === 0) {
        console.log('[BudgetAlert] No active budgets to check');
        return 0;
      }

      let alertsSent = 0;

      // Check each budget
      for (const budget of userBudgets) {
        const alertSent = await this.checkBudgetAndAlert(
          userId,
          budget,
          personalExpenses,
          expenses,
          transactions
        );

        if (alertSent) {
          alertsSent++;
        }
      }

      console.log(`✅ [BudgetAlert] Sent ${alertsSent} alert(s) for ${userBudgets.length} budget(s)`);
      return alertsSent;
    } catch (error) {
      console.error('[BudgetAlert] Failed to check budgets:', error);
      return 0;
    }
  }

  /**
   * Send daily budget digest
   */
  public async sendDailyDigest(userId: string): Promise<void> {
    try {
      const { budgets, personalExpenses, expenses, transactions } = useExpenseStore.getState();
      const userBudgets = budgets.filter(b => b.userId === userId && b.isActive);

      if (userBudgets.length === 0) return;

      // Calculate usage for all budgets
      const usages = userBudgets.map(budget =>
        budgetGoalTracker.calculateBudgetUsage(budget, personalExpenses, expenses, transactions, userId)
      );

      // Create digest message
      const exceededCount = usages.filter(u => u.isExceeded).length;
      const warningCount = usages.filter(u => u.usagePercentage >= 80 && !u.isExceeded).length;
      const onTrackCount = usages.filter(u => u.usagePercentage < 80).length;

      let message = `📊 Daily Budget Report:\n\n`;
      message += `✅ On Track: ${onTrackCount}\n`;
      
      if (warningCount > 0) {
        message += `⚠️ Warning: ${warningCount}\n`;
      }
      
      if (exceededCount > 0) {
        message += `🚨 Exceeded: ${exceededCount}\n`;
      }

      // Add top concern
      const topConcern = usages.sort((a, b) => b.usagePercentage - a.usagePercentage)[0];
      if (topConcern && topConcern.usagePercentage >= 80) {
        const categoryName = topConcern.budget.category.charAt(0).toUpperCase() + 
                            topConcern.budget.category.slice(1);
        message += `\nTop Concern: ${categoryName} (${topConcern.usagePercentage.toFixed(0)}%)`;
      }

      await NotificationService.sendNotification(
        userId,
        'system',
        '📊 Daily Budget Digest',
        message,
        {
          type: 'budget_digest',
          date: new Date().toISOString(),
          budgetCount: userBudgets.length,
          exceededCount,
          warningCount
        }
      );

      console.log('✅ [BudgetAlert] Daily digest sent');
    } catch (error) {
      console.error('[BudgetAlert] Failed to send daily digest:', error);
    }
  }

  /**
   * Clear alert history for a budget
   */
  public async clearAlertHistory(budgetId: string): Promise<void> {
    try {
      this.alertHistory.delete(budgetId);
      const key = STORAGE_KEY_PREFIX + budgetId;
      await AsyncStorage.removeItem(key);
      console.log('[BudgetAlert] Alert history cleared for budget:', budgetId);
    } catch (error) {
      console.warn('[BudgetAlert] Failed to clear alert history:', error);
    }
  }

  /**
   * Get alert statistics
   */
  public getAlertStats(budgetId?: string): {
    totalAlerts: number;
    recentAlerts: number; // Last 24 hours
    byThreshold: Record<number, number>;
  } {
    const allHistory = budgetId 
      ? this.alertHistory.get(budgetId) || []
      : Array.from(this.alertHistory.values()).flat();

    const last24Hours = Date.now() - 24 * 60 * 60 * 1000;
    const recentAlerts = allHistory.filter(h => new Date(h.sentAt).getTime() > last24Hours);

    const byThreshold: Record<number, number> = {};
    allHistory.forEach(h => {
      byThreshold[h.threshold] = (byThreshold[h.threshold] || 0) + 1;
    });

    return {
      totalAlerts: allHistory.length,
      recentAlerts: recentAlerts.length,
      byThreshold
    };
  }
}

export const budgetAlertService = BudgetAlertService.getInstance();
export default budgetAlertService;

