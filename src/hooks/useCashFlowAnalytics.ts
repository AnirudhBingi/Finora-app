import { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '../state/useAuthStore';
import { useExpenseStore } from '../state/useExpenseStore';
import { useUserStore } from '../state/useUserStore';
import { enhancedCurrencyService } from '../services/EnhancedCurrencyService';

export interface CashFlowData {
  inflow: {
    amount: number;
    trend: number; // percentage change
    period: string;
  };
  outflow: {
    amount: number;
    trend: number; // percentage change
    period: string;
  };
  netFlow: {
    amount: number;
    trend: number; // percentage change
    period: string;
  };
  currency: string;
}

export const useCashFlowAnalytics = () => {
  const { currentUser } = useAuthStore();
  const { personalExpenses, expenses } = useExpenseStore();
  const { friends } = useUserStore();
  const [cashFlowData, setCashFlowData] = useState<CashFlowData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const calculateCashFlow = useCallback(async () => {
    if (!currentUser?.id) {
      setCashFlowData(null);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const userId = currentUser.id;
      const primaryCurrency = currentUser.preferences?.currency || 'USD';
      const homeCurrency = currentUser.preferences?.homeCurrency || 'USD';
      
      console.log('🔍 [CashFlowAnalytics] User currency preferences:', {
        userId,
        primaryCurrency,
        homeCurrency,
        userPreferences: currentUser.preferences
      });

      // Get current month data
      const now = new Date();
      const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

      // Calculate current month inflow/outflow
      let currentInflow = 0;
      let currentOutflow = 0;
      let currentHomeInflow = 0;
      let currentHomeOutflow = 0;

      // Process personal expenses (local and home)
      for (const expense of personalExpenses) {
        if (expense.userId === userId) {
          const expenseDate = expense.date instanceof Date ? expense.date : new Date(expense.date);
          
          if (expenseDate >= currentMonth) {
            if (expense.type === 'income') {
              if (expense.isHomeCountry) {
                currentHomeInflow += expense.amount;
              } else {
                currentInflow += expense.amount;
              }
            } else if (expense.type === 'expense') {
              if (expense.isHomeCountry) {
                currentHomeOutflow += expense.amount;
              } else {
                currentOutflow += expense.amount;
              }
            }
          }
        }
      }

      // Process shared expenses (split bills) - treat as actual expenses, not cash flow
      for (const expense of expenses) {
        const expenseDate = expense.date instanceof Date ? expense.date : new Date(expense.date);
        
        if (expenseDate >= currentMonth) {
          // Check if user is involved in this expense
          const isParticipant = expense.splitBetween?.includes(userId);
          
          if (isParticipant) {
            // Calculate user's share - this is their actual expense
            const totalParticipants = expense.splitBetween?.length || 1;
            const userShare = expense.amount / totalParticipants;
            
            // Always add to outflow - this is money they spent/owe
            currentOutflow += userShare;
          }
        }
      }

      // Convert home currency amounts to primary currency
      let convertedHomeInflow = 0;
      let convertedHomeOutflow = 0;
      
      console.log('🔄 [CashFlowAnalytics] Currency conversion details:', {
        homeCurrency,
        primaryCurrency,
        currentHomeInflow,
        currentHomeOutflow,
        needsConversion: homeCurrency !== primaryCurrency
      });
      
      if (homeCurrency !== primaryCurrency && (currentHomeInflow > 0 || currentHomeOutflow > 0)) {
        try {
          if (currentHomeInflow > 0) {
            convertedHomeInflow = await enhancedCurrencyService.convertAmount(
              currentHomeInflow, 
              homeCurrency, 
              primaryCurrency
            );
            console.log(`💰 [CashFlowAnalytics] Converted home inflow: ${currentHomeInflow} ${homeCurrency} → ${convertedHomeInflow} ${primaryCurrency}`);
          }
          if (currentHomeOutflow > 0) {
            convertedHomeOutflow = await enhancedCurrencyService.convertAmount(
              currentHomeOutflow, 
              homeCurrency, 
              primaryCurrency
            );
            console.log(`💰 [CashFlowAnalytics] Converted home outflow: ${currentHomeOutflow} ${homeCurrency} → ${convertedHomeOutflow} ${primaryCurrency}`);
          }
        } catch (error) {
          console.warn('Currency conversion failed, using fallback rates:', error);
          // Use fallback conversion (1:1 for now, but could use cached rates)
          convertedHomeInflow = currentHomeInflow;
          convertedHomeOutflow = currentHomeOutflow;
        }
      } else {
        convertedHomeInflow = currentHomeInflow;
        convertedHomeOutflow = currentHomeOutflow;
        console.log('💰 [CashFlowAnalytics] No conversion needed - same currency');
      }

      // Calculate previous month data for trend comparison
      let lastInflow = 0;
      let lastOutflow = 0;
      let lastHomeInflow = 0;
      let lastHomeOutflow = 0;

      for (const expense of personalExpenses) {
        if (expense.userId === userId) {
          const expenseDate = expense.date instanceof Date ? expense.date : new Date(expense.date);
          
          if (expenseDate >= lastMonth && expenseDate < currentMonth) {
            if (expense.type === 'income') {
              if (expense.isHomeCountry) {
                lastHomeInflow += expense.amount;
              } else {
                lastInflow += expense.amount;
              }
            } else if (expense.type === 'expense') {
              if (expense.isHomeCountry) {
                lastHomeOutflow += expense.amount;
              } else {
                lastOutflow += expense.amount;
              }
            }
          }
        }
      }

      // Convert last month home currency amounts
      let convertedLastHomeInflow = 0;
      let convertedLastHomeOutflow = 0;
      
      if (homeCurrency !== primaryCurrency && (lastHomeInflow > 0 || lastHomeOutflow > 0)) {
        try {
          if (lastHomeInflow > 0) {
            convertedLastHomeInflow = await enhancedCurrencyService.convertAmount(
              lastHomeInflow, 
              homeCurrency, 
              primaryCurrency
            );
          }
          if (lastHomeOutflow > 0) {
            convertedLastHomeOutflow = await enhancedCurrencyService.convertAmount(
              lastHomeOutflow, 
              homeCurrency, 
              primaryCurrency
            );
          }
        } catch (error) {
          convertedLastHomeInflow = lastHomeInflow;
          convertedLastHomeOutflow = lastHomeOutflow;
        }
      } else {
        convertedLastHomeInflow = lastHomeInflow;
        convertedLastHomeOutflow = lastHomeOutflow;
      }

      // Calculate totals
      const totalCurrentInflow = currentInflow + convertedHomeInflow;
      const totalCurrentOutflow = currentOutflow + convertedHomeOutflow;
      const totalLastInflow = lastInflow + convertedLastHomeInflow;
      const totalLastOutflow = lastOutflow + convertedLastHomeOutflow;

      // Calculate trends
      const inflowTrend = totalLastInflow > 0 ? 
        ((totalCurrentInflow - totalLastInflow) / totalLastInflow) * 100 : 0;
      const outflowTrend = totalLastOutflow > 0 ? 
        ((totalCurrentOutflow - totalLastOutflow) / totalLastOutflow) * 100 : 0;
      
      const netFlow = totalCurrentInflow - totalCurrentOutflow;
      const lastNetFlow = totalLastInflow - totalLastOutflow;
      const netFlowTrend = lastNetFlow !== 0 ? 
        ((netFlow - lastNetFlow) / Math.abs(lastNetFlow)) * 100 : 0;

      console.log('📊 [CashFlowAnalytics] Final calculation results:', {
        // Current month breakdown
        currentInflow,
        currentOutflow,
        currentHomeInflow,
        currentHomeOutflow,
        convertedHomeInflow,
        convertedHomeOutflow,
        totalCurrentInflow,
        totalCurrentOutflow,
        // Previous month breakdown
        totalLastInflow,
        totalLastOutflow,
        // Final results
        netFlow,
        lastNetFlow,
        inflowTrend,
        outflowTrend,
        netFlowTrend,
        primaryCurrency,
        homeCurrency,
        personalExpensesCount: personalExpenses.length,
        expensesCount: expenses.length
      });

      setCashFlowData({
        inflow: {
          amount: totalCurrentInflow,
          trend: inflowTrend,
          period: 'vs last month'
        },
        outflow: {
          amount: totalCurrentOutflow,
          trend: outflowTrend,
          period: 'vs last month'
        },
        netFlow: {
          amount: netFlow,
          trend: netFlowTrend,
          period: 'vs last month'
        },
        currency: primaryCurrency
      });

    } catch (error) {
      console.error('Error calculating cash flow analytics:', error);
      setError('Failed to calculate cash flow data');
      setCashFlowData(null);
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, personalExpenses, expenses, friends]);

  useEffect(() => {
    calculateCashFlow();
  }, [calculateCashFlow]);

  return {
    cashFlowData,
    isLoading,
    error,
    refresh: calculateCashFlow
  };
};
