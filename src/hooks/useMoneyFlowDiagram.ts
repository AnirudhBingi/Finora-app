/**
 * Money Flow Diagram Data Hook
 * Prepares data for Sankey-style money flow diagram
 * User-friendly name: "Money Flow" or "Where Your Money Goes"
 */

import { useMemo } from 'react';
import type { SankeyCashFlowData } from '../types/analytics';
import type { PersonalExpense, FinancialGoal } from '../types/expense';
import type { Expense } from '../types/expense';

/**
 * Generate money flow diagram data
 */
export function useMoneyFlowDiagram(
  personalExpenses: PersonalExpense[],
  sharedExpenses: Expense[],
  goals: FinancialGoal[],
  userId: string,
  currency: string = 'USD'
): {
  diagramData: SankeyCashFlowData | null;
  isLoading: boolean;
} {
  const diagramData = useMemo(() => {
    if (!userId) return null;
    
    // Calculate income
    const income = personalExpenses
      .filter(e => e.userId === userId && e.type === 'income')
      .reduce((sum, e) => sum + e.amount, 0);
    
    // Calculate expenses by category
    const categoryExpenses: Record<string, number> = {};
    
    // Personal expenses
    personalExpenses
      .filter(e => e.userId === userId && e.type === 'expense')
      .forEach(e => {
        const category = e.category || 'Other';
        categoryExpenses[category] = (categoryExpenses[category] || 0) + e.amount;
      });
    
    // Shared expenses (user's share)
    sharedExpenses
      .filter(e => e.splitBetween?.includes(userId) && !e.isDraft)
      .forEach(e => {
        const category = e.category || 'Shared';
        const userShare = e.amount / (e.splitBetween.length || 1);
        categoryExpenses[category] = (categoryExpenses[category] || 0) + userShare;
      });
    
    // Calculate total expenses
    const totalExpenses = Object.values(categoryExpenses).reduce((sum, val) => sum + val, 0);
    
    // Calculate savings
    const savings = income - totalExpenses;
    
    // Calculate goal contributions
    const goalContributions = goals
      .filter(g => g.userId === userId && g.isActive)
      .reduce((sum, g) => sum + g.currentAmount, 0);
    
    // Build nodes
    const nodes: SankeyCashFlowData['nodes'] = [];
    const links: SankeyCashFlowData['links'] = [];
    
    // Source node (Income)
    if (income > 0) {
      nodes.push({
        id: 'income',
        label: 'Income',
        value: income,
        type: 'source',
        currency,
      });
    }
    
    // Category nodes
    const topCategories = Object.entries(categoryExpenses)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5); // Top 5 categories
    
    topCategories.forEach(([category, amount], index) => {
      const nodeId = `category-${category}`;
      nodes.push({
        id: nodeId,
        label: category.charAt(0).toUpperCase() + category.slice(1),
        value: amount,
        type: 'category',
        currency,
      });
      
      // Link from income to category
      if (income > 0) {
        links.push({
          source: 'income',
          target: nodeId,
          value: amount,
          percentage: (amount / income) * 100,
        });
      }
    });
    
    // Savings node
    if (savings > 0) {
      nodes.push({
        id: 'savings',
        label: 'Savings',
        value: savings,
        type: 'savings',
        currency,
      });
      
      // Link from income to savings
      if (income > 0) {
        links.push({
          source: 'income',
          target: 'savings',
          value: savings,
          percentage: (savings / income) * 100,
        });
      }
    }
    
    // Goal nodes
    goals
      .filter(g => g.userId === userId && g.isActive && g.currentAmount > 0)
      .slice(0, 3) // Top 3 goals
      .forEach(goal => {
        const nodeId = `goal-${goal.id}`;
        nodes.push({
          id: nodeId,
          label: goal.title.length > 12 ? goal.title.substring(0, 10) + '...' : goal.title,
          value: goal.currentAmount,
          type: 'goal',
          currency,
        });
        
        // Link from savings to goal
        if (savings > 0) {
          links.push({
            source: 'savings',
            target: nodeId,
            value: goal.currentAmount,
            percentage: (goal.currentAmount / savings) * 100,
          });
        }
      });
    
    return {
      nodes,
      links,
      totalIncome: income,
      totalExpenses,
      totalSavings: savings,
      currency,
    };
  }, [personalExpenses, sharedExpenses, goals, userId, currency]);
  
  return {
    diagramData,
    isLoading: false,
  };
}

