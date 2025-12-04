import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuthStore } from '../state/useAuthStore';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
import { useEnhancedCurrencyService } from './useEnhancedCurrencyService';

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

/**
 * Cash Flow Analytics Hook with Aggressive Caching
 * 
 * Calculates cash flow metrics (inflow, outflow, net flow) with trend analysis.
 * This hook provides real-time cash flow insights with optimized performance.
 * 
 * **Features:**
 * - Aggressive caching (2 minute TTL) to dedupe simultaneous requests
 * - Request deduplication (multiple simultaneous requests share one calculation)
 * - Automatic cache invalidation based on data changes
 * - Multi-currency support with conversion
 * - Trend analysis (month-over-month comparison)
 * 
 * **Data Sources:**
 * - Personal expenses (income and expenses)
 * - Shared expenses (split bills)
 * - Currency conversion for home country expenses
 * 
 * @returns {Object} Cash flow data, loading state, error state, and refresh function
 * @returns {CashFlowData | null} cashFlowData - Calculated cash flow metrics
 * @returns {boolean} isLoading - Loading state indicator
 * @returns {string | null} error - Error message if calculation fails
 * @returns {() => Promise<void>} refresh - Function to manually refresh cash flow data
 * 
 * @example
 * ```typescript
 * const { cashFlowData, isLoading, error, refresh } = useCashFlowAnalytics();
 * 
 * if (isLoading) return <Loading />;
 * if (error) return <Error message={error} />;
 * 
 * console.log(`Inflow: ${cashFlowData.inflow.amount}`);
 * console.log(`Net Flow: ${cashFlowData.netFlow.amount}`);
 * ```
 */
export const useCashFlowAnalytics = () => {
  const { currentUser } = useAuthStore();
  const personalExpenses = usePersonalFinanceStore((state) => state.personalExpenses);
  const expenses = useSharedExpenseStore((state) => state.expenses);
  const { settings } = useProfileStore();
  const { friends } = useFriendsStore();
  const [cashFlowData, setCashFlowData] = useState<CashFlowData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastCalculationRef = useRef<string>('');
  const enhancedCurrencyService = useEnhancedCurrencyService();

  // Generate signatures for cache key
  const personalExpensesSignature = useMemo(
    () => advancedFeaturesService.analytics.cache.cashFlow.generateSignature(personalExpenses),
    [personalExpenses]
  );
  const expensesSignature = useMemo(
    () => advancedFeaturesService.analytics.cache.cashFlow.generateSignature(expenses),
    [expenses]
  );
  const currencySignature = useMemo(() => {
    const primaryCurrency = settings?.primaryCurrency || 
                            currentUser?.preferences?.currency || 
                            'USD';
    return primaryCurrency;
  }, [settings?.primaryCurrency, currentUser?.preferences?.currency]);

  // Extract calculation logic to separate function for caching
  const performCashFlowCalculation = useCallback(async (): Promise<CashFlowData> => {
    if (!currentUser?.id) {
      throw new Error('User not authenticated');
    }

    const userId = currentUser.id;
    const primaryCurrency = settings?.primaryCurrency || 
                            currentUser.preferences?.currency || 
                            'USD';
    const homeCurrency = settings?.homeCurrency || 
                         currentUser.preferences?.homeCurrency || 
                         'USD';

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
    
    if (homeCurrency !== primaryCurrency && (currentHomeInflow > 0 || currentHomeOutflow > 0)) {
      try {
        if (enhancedCurrencyService) {
          if (currentHomeInflow > 0) {
            convertedHomeInflow = await enhancedCurrencyService.convertAmount(
              currentHomeInflow, 
              homeCurrency, 
              primaryCurrency
            );
          }
          if (currentHomeOutflow > 0) {
            convertedHomeOutflow = await enhancedCurrencyService.convertAmount(
              currentHomeOutflow, 
              homeCurrency, 
              primaryCurrency
            );
          }
        } else {
          convertedHomeInflow = currentHomeInflow;
          convertedHomeOutflow = currentHomeOutflow;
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
        if (enhancedCurrencyService) {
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
        } else {
          convertedLastHomeInflow = lastHomeInflow;
          convertedLastHomeOutflow = lastHomeOutflow;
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

    return {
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
    };
  }, [currentUser, personalExpenses, expenses, settings, enhancedCurrencyService]);

  const calculateCashFlow = useCallback(async () => {
    if (!currentUser?.id) {
      setCashFlowData(null);
      setIsLoading(false);
      return;
    }

    // Generate cache key
    const scopeSignature = [personalExpensesSignature, expensesSignature, currencySignature].join('|');
    const cacheKey = advancedFeaturesService.analytics.cache.cashFlow.generateKey(
      currentUser.id,
      scopeSignature
    );

    // Check if this is the same calculation (prevent duplicate calculations)
    if (lastCalculationRef.current === cacheKey && cashFlowData) {
      return; // Already calculated, skip
    }

    try {
      setIsLoading(true);
      setError(null);

      // Try to get from cache or create deduplicated request
      const cachedData = (await advancedFeaturesService.analytics.cache.cashFlow.getOrCreate(
        cacheKey,
        performCashFlowCalculation
      )) as CashFlowData;

      lastCalculationRef.current = cacheKey;
      setCashFlowData(cachedData);
    } catch (error) {
      console.error('Error calculating cash flow analytics:', error);
      setError('Failed to calculate cash flow data');
      setCashFlowData(null);
    } finally {
      setIsLoading(false);
    }
  }, [
    currentUser?.id,
    personalExpensesSignature,
    expensesSignature,
    currencySignature,
    cashFlowData,
    performCashFlowCalculation,
  ]);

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
