/**
 * Goal Auto-Progress Service
 * 
 * Automatically allocates income to financial goals based on user preferences.
 * Supports multiple allocation strategies and smart recommendations.
 * 
 * Features:
 * - Automatic income allocation to goals
 * - Percentage-based contribution rules
 * - Priority-based allocation
 * - Manual override capability
 * - Progress notifications
 */

import { FinancialGoal, PersonalExpense } from '../types';
import { useExpenseStore } from '../state/useExpenseStore';
import { NotificationService } from './notificationService';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY_PREFIX = 'goal_auto_rules_';

export interface GoalAutoRule {
  goalId: string;
  enabled: boolean;
  allocationPercentage: number; // % of income to allocate (0-100)
  incomeCategories: string[]; // Which income categories to use (empty = all)
  minIncomeAmount?: number; // Only allocate if income is above this amount
  maxMonthlyContribution?: number; // Cap monthly contributions
}

export interface GoalAllocationResult {
  goalId: string;
  goalTitle: string;
  amountAllocated: number;
  remainingToGoal: number;
  progressPercentage: number;
}

class GoalAutoProgressService {
  private static instance: GoalAutoProgressService;
  private autoRules: Map<string, GoalAutoRule> = new Map();

  private constructor() {
    this.loadAutoRules();
  }

  public static getInstance(): GoalAutoProgressService {
    if (!GoalAutoProgressService.instance) {
      GoalAutoProgressService.instance = new GoalAutoProgressService();
    }
    return GoalAutoProgressService.instance;
  }

  /**
   * Load auto rules from storage
   */
  private async loadAutoRules(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const ruleKeys = keys.filter(k => k.startsWith(STORAGE_KEY_PREFIX));

      for (const key of ruleKeys) {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          const goalId = key.replace(STORAGE_KEY_PREFIX, '');
          const rule = JSON.parse(data);
          this.autoRules.set(goalId, rule);
        }
      }

      console.log(`[GoalAutoProgress] Loaded ${this.autoRules.size} auto-allocation rules`);
    } catch (error) {
      console.warn('[GoalAutoProgress] Failed to load auto rules:', error);
    }
  }

  /**
   * Save auto rule
   */
  public async setAutoRule(goalId: string, rule: GoalAutoRule): Promise<void> {
    try {
      this.autoRules.set(goalId, rule);
      const key = STORAGE_KEY_PREFIX + goalId;
      await AsyncStorage.setItem(key, JSON.stringify(rule));
      console.log('[GoalAutoProgress] Auto rule saved for goal:', goalId);
    } catch (error) {
      console.warn('[GoalAutoProgress] Failed to save auto rule:', error);
    }
  }

  /**
   * Get auto rule for a goal
   */
  public getAutoRule(goalId: string): GoalAutoRule | null {
    return this.autoRules.get(goalId) || null;
  }

  /**
   * Remove auto rule
   */
  public async removeAutoRule(goalId: string): Promise<void> {
    try {
      this.autoRules.delete(goalId);
      const key = STORAGE_KEY_PREFIX + goalId;
      await AsyncStorage.removeItem(key);
      console.log('[GoalAutoProgress] Auto rule removed for goal:', goalId);
    } catch (error) {
      console.warn('[GoalAutoProgress] Failed to remove auto rule:', error);
    }
  }

  /**
   * Process income and allocate to goals automatically
   */
  public async processIncomeForGoals(
    userId: string,
    income: PersonalExpense
  ): Promise<GoalAllocationResult[]> {
    if (income.type !== 'income') {
      return []; // Only process income, not expenses
    }

    try {
      console.log('[GoalAutoProgress] Processing income for goals:', income.title);

      const { financialGoals, updateGoal } = useExpenseStore.getState();
      
      // Get user's active goals matching currency mode
      const activeGoals = financialGoals.filter(
        g => g.userId === userId && 
             g.isActive && 
             g.status === 'active' &&
             g.isHomeCountry === income.isHomeCountry &&
             !g.isCompleted
      );

      if (activeGoals.length === 0) {
        console.log('[GoalAutoProgress] No active goals found');
        return [];
      }

      const results: GoalAllocationResult[] = [];

      // Process each goal with auto-allocation rules
      for (const goal of activeGoals) {
        const rule = this.autoRules.get(goal.id);
        
        if (!rule || !rule.enabled) {
          continue; // Skip goals without auto-allocation enabled
        }

        // Check income category filter
        if (rule.incomeCategories.length > 0 && !rule.incomeCategories.includes(income.category)) {
          continue; // Income category doesn't match rule
        }

        // Check minimum income amount
        if (rule.minIncomeAmount && income.amount < rule.minIncomeAmount) {
          continue; // Income too small
        }

        // Calculate allocation amount
        let allocationAmount = (income.amount * rule.allocationPercentage) / 100;

        // Apply maximum monthly contribution cap if set
        if (rule.maxMonthlyContribution) {
          allocationAmount = Math.min(allocationAmount, rule.maxMonthlyContribution);
        }

        // Don't allocate more than what's needed to complete the goal
        const remainingToGoal = goal.targetAmount - goal.currentAmount;
        allocationAmount = Math.min(allocationAmount, remainingToGoal);

        if (allocationAmount <= 0) {
          continue; // Nothing to allocate
        }

        // Update goal progress
        const newCurrentAmount = goal.currentAmount + allocationAmount;
        const newProgress = (newCurrentAmount / goal.targetAmount) * 100;
        const isCompleted = newProgress >= 100;

        await updateGoal(goal.id, {
          currentAmount: newCurrentAmount,
          progress: newProgress,
          isCompleted,
          status: isCompleted ? 'completed' : 'active',
          updatedAt: new Date()
        });

        results.push({
          goalId: goal.id,
          goalTitle: goal.title,
          amountAllocated: allocationAmount,
          remainingToGoal: remainingToGoal - allocationAmount,
          progressPercentage: newProgress
        });

        console.log(`✅ [GoalAutoProgress] Allocated $${allocationAmount.toFixed(2)} to "${goal.title}"`);

        // Send notification if goal is completed
        if (isCompleted) {
          await this.sendGoalCompletedNotification(userId, goal, allocationAmount);
        } else if (newProgress >= 75 && goal.progress < 75) {
          // Send milestone notification at 75%
          await this.sendGoalMilestoneNotification(userId, goal, newProgress);
        }
      }

      // Send summary notification if any allocations were made
      if (results.length > 0) {
        await this.sendAllocationSummaryNotification(userId, income, results);
      }

      return results;
    } catch (error) {
      console.error('[GoalAutoProgress] Failed to process income for goals:', error);
      return [];
    }
  }

  /**
   * Send goal completed notification
   */
  private async sendGoalCompletedNotification(
    userId: string,
    goal: FinancialGoal,
    finalContribution: number
  ): Promise<void> {
    try {
      await NotificationService.sendNotification(
        userId,
        'system',
        '🎉 Goal Achieved!',
        `Congratulations! You've reached your "${goal.title}" goal of $${goal.targetAmount.toFixed(2)}!`,
        {
          type: 'goal_completed',
          goalId: goal.id,
          goalTitle: goal.title,
          targetAmount: goal.targetAmount,
          finalContribution
        }
      );
    } catch (error) {
      console.warn('[GoalAutoProgress] Failed to send completion notification:', error);
    }
  }

  /**
   * Send goal milestone notification
   */
  private async sendGoalMilestoneNotification(
    userId: string,
    goal: FinancialGoal,
    progress: number
  ): Promise<void> {
    try {
      await NotificationService.sendNotification(
        userId,
        'system',
        '🎯 Goal Milestone',
        `You're ${progress.toFixed(0)}% of the way to "${goal.title}"! Keep it up!`,
        {
          type: 'goal_milestone',
          goalId: goal.id,
          goalTitle: goal.title,
          progress
        }
      );
    } catch (error) {
      console.warn('[GoalAutoProgress] Failed to send milestone notification:', error);
    }
  }

  /**
   * Send allocation summary notification
   */
  private async sendAllocationSummaryNotification(
    userId: string,
    income: PersonalExpense,
    results: GoalAllocationResult[]
  ): Promise<void> {
    try {
      const totalAllocated = results.reduce((sum, r) => sum + r.amountAllocated, 0);
      const goalTitles = results.map(r => r.goalTitle).join(', ');

      await NotificationService.sendNotification(
        userId,
        'system',
        '💰 Income Allocated to Goals',
        `$${totalAllocated.toFixed(2)} from "${income.title}" was automatically allocated to: ${goalTitles}`,
        {
          type: 'goal_allocation',
          incomeId: income.id,
          incomeTitle: income.title,
          totalAllocated,
          goalCount: results.length
        }
      );
    } catch (error) {
      console.warn('[GoalAutoProgress] Failed to send summary notification:', error);
    }
  }

  /**
   * Get default auto rule for a new goal
   */
  public getDefaultAutoRule(goalId: string): GoalAutoRule {
    return {
      goalId,
      enabled: false,
      allocationPercentage: 20, // Default 20% of income
      incomeCategories: [], // All income categories
      minIncomeAmount: 100, // Only allocate if income >= $100
    };
  }

  /**
   * Get all auto rules for a user
   */
  public getUserAutoRules(userId: string): GoalAutoRule[] {
    const { financialGoals } = useExpenseStore.getState();
    const userGoals = financialGoals.filter(g => g.userId === userId);

    return userGoals
      .map(goal => this.autoRules.get(goal.id) || null)
      .filter(Boolean) as GoalAutoRule[];
  }

  /**
   * Enable smart auto-allocation for a goal (recommended percentages)
   */
  public async enableSmartAllocation(
    goalId: string,
    goal: FinancialGoal
  ): Promise<GoalAutoRule> {
    // Calculate smart percentage based on goal priority and target date
    let suggestedPercentage = 10; // Default

    if (goal.priority === 'high') {
      suggestedPercentage = 25;
    } else if (goal.priority === 'medium') {
      suggestedPercentage = 15;
    }

    // Adjust based on urgency (time to target date)
    const daysToTarget = Math.ceil(
      (new Date(goal.targetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );

    if (daysToTarget < 90) {
      suggestedPercentage += 10; // Increase allocation if target is soon
    }

    const rule: GoalAutoRule = {
      goalId,
      enabled: true,
      allocationPercentage: Math.min(suggestedPercentage, 50), // Cap at 50%
      incomeCategories: [], // All income
      minIncomeAmount: 50
    };

    await this.setAutoRule(goalId, rule);
    return rule;
  }
}

export const goalAutoProgressService = GoalAutoProgressService.getInstance();
export default goalAutoProgressService;

