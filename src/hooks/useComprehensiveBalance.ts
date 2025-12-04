import { useState, useEffect, useCallback, useMemo } from 'react';
import { enhancedCurrencyService, BalanceBreakdown } from '../services/EnhancedCurrencyService';
import { useExpenseStore } from '../state/useExpenseStore';
import { useUserStore } from '../state/useUserStore';
import { useAuthStore } from '../state/useAuthStore';

export interface UseComprehensiveBalanceResult {
  balance: BalanceBreakdown | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  lastUpdated: Date | null;
}

/**
 * Comprehensive balance calculation hook with multi-currency support
 * 
 * Calculates total financial position by aggregating:
 * 1. **Local expenses** - Expenses in primary currency
 * 2. **Home expenses** - Expenses in home country currency (converted)
 * 3. **Split balances** - Money owed/owing from shared expenses
 * 
 * Features:
 * - Multi-currency conversion
 * - Real-time updates when expenses change
 * - Fallback calculation if currency service fails
 * - Memoized currency preferences for performance
 * 
 * @returns {UseComprehensiveBalanceResult} Balance data with loading and error states
 * 
 * @example
 * const { balance, isLoading, refresh } = useComprehensiveBalance();
 * 
 * if (isLoading) return <Loading />;
 * if (balance) {
 *   console.log(`Net balance: ${balance.convertedTotal}`);
 *   console.log(`You owe: ${balance.breakdown.split.owing}`);
 * }
 */
export function useComprehensiveBalance(): UseComprehensiveBalanceResult {
  const [balance, setBalance] = useState<BalanceBreakdown | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const { currentUser } = useAuthStore();
  const { personalExpenses } = useExpenseStore();
  const { friends, currentUser: userStore } = useUserStore();
  const { getTotalOwed, getTotalOwing } = useExpenseStore();

  // Memoize currency preferences to avoid recalculation on every render
  const currencyPreferences = useMemo(() => ({
    primary: userStore?.preferences?.currency || 
             userStore?.preferredCurrency || 
             'USD',
    home: userStore?.preferences?.homeCurrency || 
          (userStore?.preferences?.currency === 'USD' ? 'INR' : 'USD')
  }), [userStore?.preferences?.currency, userStore?.preferences?.homeCurrency, userStore?.preferredCurrency]);

  const calculateBalance = useCallback(async (): Promise<void> => {
    if (!currentUser?.id) {
      setBalance(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Use memoized currency preferences for better performance
      const { primary: primaryCurrency, home: homeCurrency } = currencyPreferences;

      console.log('💰 [ComprehensiveBalance] Calculating balance for:', {
        userId: currentUser.id,
        primaryCurrency,
        homeCurrency,
        personalExpensesCount: personalExpenses.length,
        friendsCount: friends.length,
        samplePersonalExpenses: personalExpenses.slice(0, 3).map(exp => ({
          id: exp.id,
          title: exp.title,
          amount: exp.amount,
          type: exp.type,
          currency: exp.currency,
          isHomeCountry: exp.isHomeCountry,
          userId: exp.userId
        }))
      });

      // Calculate split balances
      const splitOwed = getTotalOwed(currentUser.id, friends);
      const splitOwing = getTotalOwing(currentUser.id, friends);

      console.log('💰 [ComprehensiveBalance] Split balances:', {
        owed: splitOwed,
        owing: splitOwing,
        net: splitOwed - splitOwing
      });

      // Calculate comprehensive balance
      let comprehensiveBalance;
      try {
        comprehensiveBalance = await enhancedCurrencyService.calculateComprehensiveBalance(
          personalExpenses,
          { owed: splitOwed, owing: splitOwing },
          currentUser.id,
          primaryCurrency,
          homeCurrency
        );
      } catch (currencyError) {
        console.warn('⚠️ Currency service failed, using fallback calculation:', currencyError);
        
        // Fallback calculation without currency conversion
        const localExpenses = personalExpenses.filter(exp => !exp.isHomeCountry);
        const homeExpenses = personalExpenses.filter(exp => exp.isHomeCountry);
        
        let localIncome = 0;
        let localExpensesAmount = 0;
        let homeIncome = 0;
        let homeExpensesAmount = 0;
        
        for (const expense of localExpenses) {
          if (expense.userId === currentUser.id) {
            if (expense.type === 'income') localIncome += expense.amount;
            else if (expense.type === 'expense') localExpensesAmount += expense.amount;
          }
        }
        
        for (const expense of homeExpenses) {
          if (expense.userId === currentUser.id) {
            if (expense.type === 'income') homeIncome += expense.amount;
            else if (expense.type === 'expense') homeExpensesAmount += expense.amount;
          }
        }
        
        const totalIncome = localIncome + homeIncome;
        const totalExpenses = localExpensesAmount + homeExpensesAmount;
        const splitNet = splitOwed - splitOwing;
        const convertedTotal = totalIncome - totalExpenses + splitNet;
        
        comprehensiveBalance = {
          localIncome,
          localExpenses: localExpensesAmount,
          homeIncome,
          homeExpenses: homeExpensesAmount,
          splitOwed,
          splitOwing,
          convertedTotal,
          primaryCurrency,
          breakdown: {
            local: { income: localIncome, expenses: localExpensesAmount, net: localIncome - localExpensesAmount, currency: primaryCurrency },
            home: { income: homeIncome, expenses: homeExpensesAmount, net: homeIncome - homeExpensesAmount, currency: homeCurrency, convertedToPrimary: homeIncome - homeExpensesAmount },
            split: { owed: splitOwed, owing: splitOwing, net: splitNet, currency: primaryCurrency }
          }
        };
      }

      console.log('💰 [ComprehensiveBalance] Comprehensive balance calculated:', {
        convertedTotal: comprehensiveBalance.convertedTotal,
        localNet: comprehensiveBalance.breakdown.local.net,
        homeNetConverted: comprehensiveBalance.breakdown.home.convertedToPrimary,
        splitNet: comprehensiveBalance.breakdown.split.net,
        primaryCurrency: comprehensiveBalance.primaryCurrency
      });

      setBalance(comprehensiveBalance);
      setLastUpdated(new Date());
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to calculate balance';
      console.error('❌ [ComprehensiveBalance] Error:', errorMessage);
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [currentUser?.id, personalExpenses, friends, getTotalOwed, getTotalOwing, currencyPreferences]);

  const refresh = useCallback(async () => {
    await calculateBalance();
  }, [calculateBalance]);

  // Calculate balance when dependencies change
  useEffect(() => {
    calculateBalance();
  }, [calculateBalance]);

  return {
    balance,
    isLoading,
    error,
    refresh,
    lastUpdated
  };
}

/**
 * Hook to get formatted balance display strings with currency symbols
 * 
 * Wraps useComprehensiveBalance and formats all numbers with appropriate currency symbols.
 * Useful for displaying balances in UI components without manual formatting.
 * 
 * @returns Formatted balance strings and breakdown for display
 * 
 * @example
 * const { formattedTotal, formattedBreakdown } = useFormattedBalance();
 * 
 * // formattedTotal: "$1,234.56"
 * // formattedBreakdown.local.income: "$5,000.00"
 * // formattedBreakdown.split.owed: "$150.00"
 */
export function useFormattedBalance() {
  const { balance, isLoading, error } = useComprehensiveBalance();

  const getFormattedTotal = useCallback(() => {
    if (!balance) return 'Loading...';
    
    const symbol = enhancedCurrencyService.getCurrencySymbol(balance.primaryCurrency);
    return `${symbol}${balance.convertedTotal.toFixed(2)}`;
  }, [balance]);

  const getFormattedBreakdown = useCallback(() => {
    if (!balance) return null;

    return {
      local: {
        income: enhancedCurrencyService.formatAmount(balance.breakdown.local.income, balance.breakdown.local.currency),
        expenses: enhancedCurrencyService.formatAmount(balance.breakdown.local.expenses, balance.breakdown.local.currency),
        net: enhancedCurrencyService.formatAmount(balance.breakdown.local.net, balance.breakdown.local.currency)
      },
      home: {
        income: enhancedCurrencyService.formatAmount(balance.breakdown.home.income, balance.breakdown.home.currency),
        expenses: enhancedCurrencyService.formatAmount(balance.breakdown.home.expenses, balance.breakdown.home.currency),
        net: enhancedCurrencyService.formatAmount(balance.breakdown.home.net, balance.breakdown.home.currency),
        convertedNet: enhancedCurrencyService.formatAmount(balance.breakdown.home.convertedToPrimary, balance.primaryCurrency)
      },
      split: {
        owed: enhancedCurrencyService.formatAmount(balance.breakdown.split.owed, balance.breakdown.split.currency),
        owing: enhancedCurrencyService.formatAmount(balance.breakdown.split.owing, balance.breakdown.split.currency),
        net: enhancedCurrencyService.formatAmount(balance.breakdown.split.net, balance.breakdown.split.currency)
      }
    };
  }, [balance]);

  return {
    formattedTotal: getFormattedTotal(),
    formattedBreakdown: getFormattedBreakdown(),
    balance,
    isLoading,
    error
  };
}
