/**
 * What If Scenarios Hook
 * Calculates impact of changes on financial health and goals
 * User-friendly name: "What If Scenarios" or "Try Different Scenarios"
 */

import { useMemo } from 'react';
import type { Scenario } from '../types/analytics';
import type { PersonalExpense, Budget, FinancialGoal } from '../types/expense';
import type { Expense } from '../types/expense';

interface ScenarioInputs {
  personalExpenses: PersonalExpense[];
  budgets: Budget[];
  goals: FinancialGoal[];
  sharedExpenses: Expense[];
  userId: string;
  currentHealthScore: number;
  currentSavings: number;
  currentCashFlow: number;
}

/**
 * Calculate scenario impact
 */
export function useWhatIfScenarios(
  inputs: ScenarioInputs,
  scenarioChanges: {
    income?: number; // Percentage change
    expenses?: Record<string, number>; // Category -> percentage change
    billchop?: number; // Percentage change
    savings?: number; // Percentage change
  }
): {
  scenarios: Scenario[];
  isLoading: boolean;
} {
  const { personalExpenses, budgets, goals, sharedExpenses, userId, currentHealthScore, currentSavings, currentCashFlow } = inputs;
  
  const scenarios = useMemo(() => {
    const result: Scenario[] = [];
    
    // Calculate current baseline
    const userExpenses = personalExpenses.filter(e => e.userId === userId);
    const currentIncome = userExpenses
      .filter(e => e.type === 'income')
      .reduce((sum, e) => sum + e.amount, 0);
    const currentExpenses = userExpenses
      .filter(e => e.type === 'expense')
      .reduce((sum, e) => sum + e.amount, 0);
    
    // Calculate billchop spending
    const billchopSpending = sharedExpenses
      .filter(e => e.splitBetween?.includes(userId) && !e.isDraft)
      .reduce((sum, e) => sum + (e.amount / (e.splitBetween.length || 1)), 0);
    
    // Scenario 1: Income increase
    if (scenarioChanges.income) {
      const newIncome = currentIncome * (1 + scenarioChanges.income / 100);
      const newSavings = newIncome - currentExpenses;
      const savingsChange = newSavings - currentSavings;
      const healthScoreChange = Math.min(20, (savingsChange / Math.max(currentIncome, 1)) * 100);
      
      // Calculate goal impact
      const goalImpacts = goals
        .filter(g => g.userId === userId && g.isActive && g.status === 'active')
        .map(goal => {
          const monthlyContribution = (newSavings - currentSavings) / 12;
          const monthsToComplete = goal.targetAmount > goal.currentAmount
            ? (goal.targetAmount - goal.currentAmount) / Math.max(monthlyContribution, 1)
            : 0;
          const currentMonthsToComplete = goal.targetAmount > goal.currentAmount
            ? (goal.targetAmount - goal.currentAmount) / Math.max((currentSavings / 12), 1)
            : 0;
          
          return {
            goalId: goal.id,
            currentCompletionDate: new Date(Date.now() + currentMonthsToComplete * 30 * 24 * 60 * 60 * 1000),
            newCompletionDate: new Date(Date.now() + monthsToComplete * 30 * 24 * 60 * 60 * 1000),
            changeInMonths: currentMonthsToComplete - monthsToComplete,
          };
        });
      
      result.push({
        id: 'scenario-income-increase',
        name: `Income Increase ${scenarioChanges.income > 0 ? '+' : ''}${scenarioChanges.income}%`,
        description: `What if your income ${scenarioChanges.income > 0 ? 'increases' : 'decreases'} by ${Math.abs(scenarioChanges.income)}%?`,
        changes: {
          income: scenarioChanges.income,
        },
        impact: {
          healthScore: Math.min(100, Math.max(0, currentHealthScore + healthScoreChange)),
          healthScoreChange,
          goals: goalImpacts,
          savings: newSavings,
          savingsChange,
          cashFlow: newIncome - currentExpenses - billchopSpending,
          cashFlowChange: (newIncome - currentExpenses - billchopSpending) - currentCashFlow,
        },
        confidence: 75,
      });
    }
    
    // Scenario 2: Expense reduction
    if (scenarioChanges.expenses && Object.keys(scenarioChanges.expenses).length > 0) {
      let expenseReduction = 0;
      Object.entries(scenarioChanges.expenses).forEach(([category, percentageChange]) => {
        const categoryExpenses = userExpenses
          .filter(e => e.type === 'expense' && e.category === category)
          .reduce((sum, e) => sum + e.amount, 0);
        expenseReduction += categoryExpenses * (percentageChange / 100);
      });
      
      const newExpenses = currentExpenses - expenseReduction;
      const newSavings = currentIncome - newExpenses;
      const savingsChange = newSavings - currentSavings;
      const healthScoreChange = Math.min(15, (savingsChange / Math.max(currentIncome, 1)) * 100);
      
      const goalImpacts = goals
        .filter(g => g.userId === userId && g.isActive && g.status === 'active')
        .map(goal => {
          const monthlyContribution = (newSavings - currentSavings) / 12;
          const monthsToComplete = goal.targetAmount > goal.currentAmount
            ? (goal.targetAmount - goal.currentAmount) / Math.max(monthlyContribution, 1)
            : 0;
          const currentMonthsToComplete = goal.targetAmount > goal.currentAmount
            ? (goal.targetAmount - goal.currentAmount) / Math.max((currentSavings / 12), 1)
            : 0;
          
          return {
            goalId: goal.id,
            currentCompletionDate: new Date(Date.now() + currentMonthsToComplete * 30 * 24 * 60 * 60 * 1000),
            newCompletionDate: new Date(Date.now() + monthsToComplete * 30 * 24 * 60 * 60 * 1000),
            changeInMonths: currentMonthsToComplete - monthsToComplete,
          };
        });
      
      const categoryNames = Object.keys(scenarioChanges.expenses).join(', ');
      result.push({
        id: 'scenario-expense-reduction',
        name: `Reduce ${categoryNames} Spending`,
        description: `What if you reduce spending on ${categoryNames} by ${Object.values(scenarioChanges.expenses)[0]}%?`,
        changes: {
          expenses: scenarioChanges.expenses,
        },
        impact: {
          healthScore: Math.min(100, Math.max(0, currentHealthScore + healthScoreChange)),
          healthScoreChange,
          goals: goalImpacts,
          savings: newSavings,
          savingsChange,
          cashFlow: currentIncome - newExpenses - billchopSpending,
          cashFlowChange: (currentIncome - newExpenses - billchopSpending) - currentCashFlow,
        },
        confidence: 70,
      });
    }
    
    // Scenario 3: Billchop reduction
    if (scenarioChanges.billchop) {
      const newBillchopSpending = billchopSpending * (1 - scenarioChanges.billchop / 100);
      const billchopReduction = billchopSpending - newBillchopSpending;
      const newSavings = currentSavings + billchopReduction;
      const savingsChange = billchopReduction;
      const healthScoreChange = Math.min(10, (billchopReduction / Math.max(currentIncome, 1)) * 100);
      
      const goalImpacts = goals
        .filter(g => g.userId === userId && g.isActive && g.status === 'active')
        .map(goal => {
          const monthlyContribution = billchopReduction / 12;
          const monthsToComplete = goal.targetAmount > goal.currentAmount
            ? (goal.targetAmount - goal.currentAmount) / Math.max(monthlyContribution, 1)
            : 0;
          const currentMonthsToComplete = goal.targetAmount > goal.currentAmount
            ? (goal.targetAmount - goal.currentAmount) / Math.max((currentSavings / 12), 1)
            : 0;
          
          return {
            goalId: goal.id,
            currentCompletionDate: new Date(Date.now() + currentMonthsToComplete * 30 * 24 * 60 * 60 * 1000),
            newCompletionDate: new Date(Date.now() + monthsToComplete * 30 * 24 * 60 * 60 * 1000),
            changeInMonths: currentMonthsToComplete - monthsToComplete,
          };
        });
      
      result.push({
        id: 'scenario-billchop-reduction',
        name: `Reduce Billchop Spending ${scenarioChanges.billchop}%`,
        description: `What if you reduce shared expenses by ${scenarioChanges.billchop}%?`,
        changes: {
          billchop: scenarioChanges.billchop,
        },
        impact: {
          healthScore: Math.min(100, Math.max(0, currentHealthScore + healthScoreChange)),
          healthScoreChange,
          goals: goalImpacts,
          savings: newSavings,
          savingsChange,
          cashFlow: currentIncome - currentExpenses - newBillchopSpending,
          cashFlowChange: (currentIncome - currentExpenses - newBillchopSpending) - currentCashFlow,
        },
        confidence: 65,
      });
    }
    
    return result;
  }, [personalExpenses, budgets, goals, sharedExpenses, userId, currentHealthScore, currentSavings, currentCashFlow, scenarioChanges]);
  
  return {
    scenarios,
    isLoading: false,
  };
}

