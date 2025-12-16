/**
 * Group Spending Analytics Hook
 * Analyzes billchop/group spending patterns and behaviors
 * User-friendly name: "Group Spending" or "Billchop Analytics"
 */

import { useMemo } from 'react';
import type { BillchopAnalytics } from '../types/analytics';
import type { Expense } from '../types/expense';
import type { Group } from '../types/group';

interface ExpenseData {
  amount: number;
  date: Date;
  groupId?: string;
  category?: string;
  userId: string;
  paidBy: string;
  splitBetween: string[];
}

/**
 * Calculate group spending analytics
 */
export function useGroupSpendingAnalytics(
  expenses: Expense[],
  groups: Group[],
  userId: string
): {
  analytics: BillchopAnalytics | null;
  isLoading: boolean;
} {
  const analytics = useMemo(() => {
    if (!userId) return null;
    
    // Filter user's expenses
    const userExpenses = expenses.filter(e => 
      e.splitBetween?.includes(userId) && !e.isDraft
    );
    
    if (userExpenses.length === 0) {
      return {
        groupSpending: [],
        paymentBehavior: [],
        settlementOptimization: {
          recommendedSettlements: [],
          cashFlowImpact: 0,
          debtReductionTimeline: new Date(),
          totalTransactions: 0,
        },
        groupHealth: [],
      };
    }
    
    // Group spending by group
    const groupSpendingMap: Record<string, ExpenseData[]> = {};
    userExpenses.forEach(exp => {
      const groupId = exp.groupId || 'no-group';
      if (!groupSpendingMap[groupId]) {
        groupSpendingMap[groupId] = [];
      }
      groupSpendingMap[groupId].push({
        amount: exp.amount / (exp.splitBetween.length || 1),
        date: new Date(exp.date),
        groupId: exp.groupId,
        category: exp.category,
        userId: userId,
        paidBy: exp.paidBy,
        splitBetween: exp.splitBetween || [],
      });
    });
    
    // Calculate group spending stats
    const groupSpending = Object.entries(groupSpendingMap).map(([groupId, groupExpenses]) => {
      const totalSpent = groupExpenses.reduce((sum, e) => sum + e.amount, 0);
      const averageExpense = totalSpent / groupExpenses.length;
      
      // Category breakdown
      const categoryBreakdown: Record<string, number> = {};
      groupExpenses.forEach(exp => {
        const category = exp.category || 'uncategorized';
        categoryBreakdown[category] = (categoryBreakdown[category] || 0) + exp.amount;
      });
      
      // Calculate trend (simplified - compare first half vs second half)
      const sorted = [...groupExpenses].sort((a, b) => a.date.getTime() - b.date.getTime());
      const midpoint = Math.floor(sorted.length / 2);
      const firstHalf = sorted.slice(0, midpoint).reduce((sum, e) => sum + e.amount, 0) / Math.max(midpoint, 1);
      const secondHalf = sorted.slice(midpoint).reduce((sum, e) => sum + e.amount, 0) / Math.max(sorted.length - midpoint, 1);
      
      const trend = secondHalf > firstHalf * 1.1 ? 'increasing' :
                   secondHalf < firstHalf * 0.9 ? 'decreasing' : 'stable';
      const trendPercentage = firstHalf > 0 
        ? ((secondHalf - firstHalf) / firstHalf) * 100 
        : 0;
      
      const group = groups.find(g => g.id === groupId);
      
      return {
        groupId,
        groupName: group?.name || 'No Group',
        totalSpent,
        userShare: totalSpent,
        averageExpense,
        expenseCount: groupExpenses.length,
        categoryBreakdown,
        trend,
        trendPercentage,
      };
    });
    
    // Payment behavior (simplified - would need settlement data for accurate analysis)
    const paymentBehavior = [{
      userId,
      userName: 'You', // Would need to get from user store
      averageDaysToSettle: 7, // Placeholder
      onTimePercentage: 85, // Placeholder
      reliabilityScore: 80, // Placeholder
      paymentPattern: 'on-time' as const,
    }];
    
    // Settlement optimization (simplified)
    const settlementOptimization = {
      recommendedSettlements: [] as Array<{
        fromUserId: string;
        toUserId: string;
        amount: number;
        priority: 'high' | 'medium' | 'low';
        reason: string;
      }>,
      cashFlowImpact: 0,
      debtReductionTimeline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      totalTransactions: 0,
    };
    
    // Group health
    const groupHealth = Object.entries(groupSpendingMap).map(([groupId, groupExpenses]) => {
      const group = groups.find(g => g.id === groupId);
      const activeMembers = group?.members?.length || groupExpenses[0]?.splitBetween?.length || 0;
      
      // Simple health score based on activity and consistency
      const activityScore = Math.min(100, (groupExpenses.length / 10) * 50);
      const consistencyScore = 50; // Placeholder
      const healthScore = Math.round((activityScore + consistencyScore) / 2);
      
      return {
        groupId,
        groupName: group?.name || 'No Group',
        healthScore,
        activeMembers,
        averageSettlementTime: 7, // Placeholder
        financialStability: healthScore >= 70 ? 'stable' as const :
                           healthScore >= 50 ? 'moderate' as const : 'unstable' as const,
      };
    });
    
    return {
      groupSpending,
      paymentBehavior,
      settlementOptimization,
      groupHealth,
    };
  }, [expenses, groups, userId]);
  
  return {
    analytics,
    isLoading: false,
  };
}

