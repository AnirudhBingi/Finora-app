/**
 * @fileoverview Insights Store
 * 
 * Manages spending insights and financial recommendations.
 * Extracted from useExpenseStore.ts for modularity.
 * 
 * @module useInsightsStore
 * @version 2.0.0
 */

import { create } from "zustand";
import { SpendingInsight } from "../../types";
import { advancedFeaturesService } from "../../services/facade/advancedFeaturesService";
import { devConsole } from "../../utils/consoleCleanup";

interface InsightsState {
  spendingInsights: SpendingInsight[];
  
  addInsight: (insight: SpendingInsight) => void;
  markInsightAsRead: (insightId: string) => void;
  generateInsights: (userId: string, isHomeCountry?: boolean) => Promise<void>;
  clearInsights: () => void;
}

export const useInsightsStore = create<InsightsState>((set, get) => ({
  spendingInsights: [],

  addInsight: (insight) =>
    set((state) => ({
      spendingInsights: [...state.spendingInsights, insight],
    })),

  markInsightAsRead: (insightId) =>
    set((state) => ({
      spendingInsights: state.spendingInsights.map((i) => (i.id === insightId ? { ...i, isRead: true } : i)),
    })),

  generateInsights: async (userId, isHomeCountry = false) => {
    try {
      devConsole.log('[Insights] Generating insights for user:', userId);
      
      // Import personal finance store dynamically
      const { usePersonalFinanceStore } = await import('./usePersonalFinanceStore');
      const { personalExpenses } = usePersonalFinanceStore.getState();
      
      const userExpenses = personalExpenses.filter(
        e => e.userId === userId && e.isHomeCountry === isHomeCountry
      );

      if (userExpenses.length === 0) {
        devConsole.log('[Insights] No expenses found');
        return;
      }

      const totalIncome = userExpenses
        .filter(e => e.type === 'income')
        .reduce((sum, e) => sum + e.amount, 0);
      
      const totalExpenses = userExpenses
        .filter(e => e.type === 'expense')
        .reduce((sum, e) => sum + e.amount, 0);

      const insights: SpendingInsight[] = [];

      // Insight 1: Spending vs Income
      if (totalExpenses > totalIncome) {
        insights.push({
          id: `overspending_${Date.now()}`,
          type: 'warning',
          title: 'Spending More Than Income',
          description: `You're spending $${(totalExpenses - totalIncome).toFixed(2)} more than your income.`,
          category: 'general',
          amount: totalExpenses - totalIncome,
          createdAt: new Date(),
          isRead: false,
          userId,
          isHomeCountry
        });
      } else if (totalIncome > 0) {
        const savingsRate = ((totalIncome - totalExpenses) / totalIncome) * 100;
        if (savingsRate > 20) {
          insights.push({
            id: `good_savings_${Date.now()}`,
            type: 'achievement',
            title: 'Excellent Savings Rate',
            description: `You're saving ${savingsRate.toFixed(1)}% of your income!`,
            category: 'general',
            percentage: savingsRate,
            createdAt: new Date(),
            isRead: false,
            userId,
            isHomeCountry
          });
        }
      }

      // Insight 2: Top spending category
      const categoryTotals: Record<string, number> = {};
      userExpenses
        .filter(e => e.type === 'expense')
        .forEach(e => {
          categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
        });

      const topCategory = Object.entries(categoryTotals)
        .sort(([, a], [, b]) => b - a)[0];

      if (topCategory && totalExpenses > 0) {
        const [category, amount] = topCategory;
        const percentage = (amount / totalExpenses) * 100;
        
        if (percentage > 30) {
          insights.push({
            id: `top_category_${Date.now()}`,
            type: 'tip',
            title: `High ${category} Spending`,
            description: `${category} accounts for ${percentage.toFixed(1)}% of your spending.`,
            category,
            amount,
            percentage,
            createdAt: new Date(),
            isRead: false,
            userId,
            isHomeCountry
          });
        }
      }

      set({ spendingInsights: insights });

      const totalAmount = userExpenses.reduce((sum, e) => sum + e.amount, 0);
      await advancedFeaturesService.analytics.cache.insights.setCache(
        userId,
        isHomeCountry ? "home" : "local",
        userExpenses.length,
        totalAmount,
        insights
      );

      devConsole.log(`[Insights] Generated ${insights.length} insights`);
    } catch (error) {
      devConsole.error('[Insights] Failed to generate:', error);
    }
  },

  clearInsights: () => set({ spendingInsights: [] }),
}));

export default useInsightsStore;

