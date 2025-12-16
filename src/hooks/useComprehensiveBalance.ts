import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { personalFinanceService, BalanceBreakdown } from '../services/facade/personalFinanceService';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
import { useEnhancedCurrencyService } from './useEnhancedCurrencyService';
// Note: deriveCurrencyPreferences moved to FinancialOperationsService
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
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
  const personalExpenses = usePersonalFinanceStore((state) => state.personalExpenses);
  const { currentUser: userStore, settings } = useProfileStore();
  const { friends } = useFriendsStore();
  const getTotalOwed = useSharedExpenseStore((state) => state.getTotalOwed);
  const getTotalOwing = useSharedExpenseStore((state) => state.getTotalOwing);

  // Memoize currency preferences to avoid recalculation on every render
  // Use dedicated service for currency preference derivation
  const currencyPreferences = useMemo(() => {
    return personalFinanceService.deriveCurrencyPreferences(settings, userStore?.preferences);
  }, [
    settings?.primaryCurrency,
    settings?.currency,
    settings?.homeCurrency,
    userStore?.preferences,
    userStore?.preferredCurrency
  ]);

  // Memoize split balance calculations to prevent unnecessary recalculations
  const splitBalances = useMemo(() => {
    if (!currentUser?.id) {
      return { owed: 0, owing: 0 };
    }
    return {
      owed: getTotalOwed(currentUser.id, friends),
      owing: getTotalOwing(currentUser.id, friends),
    };
  }, [currentUser?.id, friends, getTotalOwed, getTotalOwing]);

  // Memoize personal expenses signature to detect actual changes
  const personalExpensesSignature = useMemo(() => {
    return personalExpenses.length > 0
      ? `${personalExpenses.length}-${personalExpenses[0]?.id}-${personalExpenses[personalExpenses.length - 1]?.id}`
      : 'empty';
  }, [personalExpenses]);

  // Use ref to track last calculation to prevent duplicate calculations
  const lastCalculationRef = useRef<{
    signature: string;
    currencyPrefs: string;
    splitBalances: string;
    userId: string;
  } | null>(null);

  // Reset calculation ref and balance when user changes
  useEffect(() => {
    if (currentUser?.id !== lastCalculationRef.current?.userId) {
      lastCalculationRef.current = null;
      setBalance(null);
      setError(null);
    }
  }, [currentUser?.id]);

  const calculateBalance = useCallback(async (): Promise<void> => {
    if (!currentUser?.id) {
      setBalance(null);
      return;
    }

    // Check if calculation is needed (prevent duplicate calculations)
    // Also verify that the userId matches (prevents showing wrong user's data)
    const currentSignature = `${currentUser.id}-${personalExpensesSignature}-${currencyPreferences.primary}-${currencyPreferences.home}-${splitBalances.owed}-${splitBalances.owing}`;
    if (lastCalculationRef.current?.signature === currentSignature && lastCalculationRef.current?.userId === currentUser.id) {
      // No changes detected, skip calculation
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { primary: primaryCurrency, home: homeCurrency } = currencyPreferences;

      // Use dedicated balance calculation service
      const comprehensiveBalance = await personalFinanceService.calculateComprehensiveBalance({
        personalExpenses,
        splitBalances,
        primaryCurrency,
        homeCurrency,
      });

      // Update last calculation signature
      lastCalculationRef.current = {
        signature: currentSignature,
        currencyPrefs: `${primaryCurrency}-${homeCurrency}`,
        splitBalances: `${splitBalances.owed}-${splitBalances.owing}`,
        userId: currentUser.id,
      };

      setBalance(comprehensiveBalance);
      setLastUpdated(new Date());
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to calculate balance';
      console.error('❌ [ComprehensiveBalance] Error:', errorMessage);
      setError(errorMessage);
      
      // Track error for monitoring (optional, non-blocking)
      advancedFeaturesService.analytics.telemetry
        .trackEvent('balance_calculation_error', {
          userId: currentUser.id,
          error: errorMessage,
        })
        .catch(() => undefined);
    } finally {
      setIsLoading(false);
    }
  }, [currentUser?.id, personalExpenses, personalExpensesSignature, splitBalances, currencyPreferences]);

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
  const enhancedCurrencyService = useEnhancedCurrencyService();

  // Memoize formatted values to prevent unnecessary recalculations
  const formattedTotal = useMemo(() => {
    if (!balance) return 'Loading...';
    const symbol = enhancedCurrencyService?.getCurrencySymbol(balance.primaryCurrency) ?? '$';
    return `${symbol}${balance.convertedTotal.toFixed(2)}`;
  }, [balance?.primaryCurrency, balance?.convertedTotal, enhancedCurrencyService]);

  const formattedBreakdown = useMemo(() => {
    if (!balance) return null;

    return {
      local: {
        income: enhancedCurrencyService?.formatAmount(balance.breakdown.local.income, balance.breakdown.local.currency) ??
          `${balance.breakdown.local.currency} ${balance.breakdown.local.income.toFixed(2)}`,
        expenses: enhancedCurrencyService?.formatAmount(balance.breakdown.local.expenses, balance.breakdown.local.currency) ??
          `${balance.breakdown.local.currency} ${balance.breakdown.local.expenses.toFixed(2)}`,
        net: enhancedCurrencyService?.formatAmount(balance.breakdown.local.net, balance.breakdown.local.currency) ??
          `${balance.breakdown.local.currency} ${balance.breakdown.local.net.toFixed(2)}`
      },
      home: {
        income: enhancedCurrencyService?.formatAmount(balance.breakdown.home.income, balance.breakdown.home.currency) ??
          `${balance.breakdown.home.currency} ${balance.breakdown.home.income.toFixed(2)}`,
        expenses: enhancedCurrencyService?.formatAmount(balance.breakdown.home.expenses, balance.breakdown.home.currency) ??
          `${balance.breakdown.home.currency} ${balance.breakdown.home.expenses.toFixed(2)}`,
        net: enhancedCurrencyService?.formatAmount(balance.breakdown.home.net, balance.breakdown.home.currency) ??
          `${balance.breakdown.home.currency} ${balance.breakdown.home.net.toFixed(2)}`,
        convertedNet: enhancedCurrencyService?.formatAmount(balance.breakdown.home.convertedToPrimary, balance.primaryCurrency) ??
          `${balance.primaryCurrency} ${balance.breakdown.home.convertedToPrimary.toFixed(2)}`
      },
      split: {
        owed: enhancedCurrencyService?.formatAmount(balance.breakdown.split.owed, balance.breakdown.split.currency) ??
          `${balance.breakdown.split.currency} ${balance.breakdown.split.owed.toFixed(2)}`,
        owing: enhancedCurrencyService?.formatAmount(balance.breakdown.split.owing, balance.breakdown.split.currency) ??
          `${balance.breakdown.split.currency} ${balance.breakdown.split.owing.toFixed(2)}`,
        net: enhancedCurrencyService?.formatAmount(balance.breakdown.split.net, balance.breakdown.split.currency) ??
          `${balance.breakdown.split.currency} ${balance.breakdown.split.net.toFixed(2)}`
      }
    };
  }, [balance, enhancedCurrencyService]);

  return {
    formattedTotal,
    formattedBreakdown,
    balance,
    isLoading,
    error
  };
}
