/**
 * Locked Exchange Rate Service
 * 
 * Provides exchange rate locking at transaction time.
 * Ensures consistent currency conversion for historical expenses.
 * 
 * @module services/lockedExchangeRateService
 */

import { enhancedCurrencyService } from './EnhancedCurrencyService';

/**
 * Locked exchange rate data
 */
export interface LockedExchangeRate {
  rate: number;
  from: string;
  to: string;
  lockedAt: Date;
  source: 'api' | 'fallback';
  provider?: string;
}

/**
 * Expense with locked rate
 */
export interface ExpenseWithLockedRate {
  expenseId: string;
  amount: number;
  currency: string;
  lockedRate?: LockedExchangeRate;
  convertedAmount?: number;
  convertedCurrency?: string;
}

/**
 * Locked Exchange Rate Service
 * 
 * Locks exchange rates at transaction time to ensure consistent
 * historical currency conversion.
 * 
 * Features:
 * - Lock rates when expense is created
 * - Store rate metadata (source, provider, timestamp)
 * - Calculate historical totals with locked rates
 * - Compare locked vs current rates
 * 
 * @example
 * ```typescript
 * // Lock rate when creating expense
 * const lockedRate = await lockedExchangeRateService.lockRate('EUR', 'USD');
 * 
 * const expense = {
 *   ...expenseData,
 *   lockedExchangeRate: lockedRate
 * };
 * 
 * // Calculate with locked rate
 * const converted = lockedExchangeRateService.convertWithLockedRate(
 *   100,
 *   lockedRate
 * );
 * ```
 */
class LockedExchangeRateService {
  /**
   * Lock current exchange rate
   * 
   * Fetches and locks the current exchange rate for future reference.
   * 
   * @param fromCurrency - Source currency
   * @param toCurrency - Target currency
   * @returns Locked rate data
   */
  async lockRate(
    fromCurrency: string,
    toCurrency: string
  ): Promise<LockedExchangeRate> {
    try {
      // If currencies are the same, return 1:1
      if (fromCurrency === toCurrency) {
        return {
          rate: 1.0,
          from: fromCurrency,
          to: toCurrency,
          lockedAt: new Date(),
          source: 'api'
        };
      }

      // Get current exchange rate
      const rate = await enhancedCurrencyService.getExchangeRate(
        fromCurrency,
        toCurrency
      );

      const lockedRate: LockedExchangeRate = {
        rate,
        from: fromCurrency,
        to: toCurrency,
        lockedAt: new Date(),
        source: 'api', // Would track actual source from multi-provider
        provider: 'exchangerate-api' // Would track actual provider used
      };

      console.log(`✅ Locked exchange rate: ${fromCurrency}/${toCurrency} = ${rate}`);

      return lockedRate;

    } catch (error) {
      console.error('Failed to lock exchange rate:', error);
      
      // Fallback: use current fallback rate
      const rate = enhancedCurrencyService['getFallbackRate'](fromCurrency, toCurrency);
      
      return {
        rate,
        from: fromCurrency,
        to: toCurrency,
        lockedAt: new Date(),
        source: 'fallback'
      };
    }
  }

  /**
   * Convert amount using locked rate
   * 
   * @param amount - Amount to convert
   * @param lockedRate - Locked rate data
   * @returns Converted amount
   */
  convertWithLockedRate(
    amount: number,
    lockedRate: LockedExchangeRate
  ): number {
    return amount * lockedRate.rate;
  }

  /**
   * Get current rate and compare with locked rate
   * 
   * Useful for showing users how much exchange rate has changed.
   * 
   * @param lockedRate - Locked rate to compare
   * @returns Comparison data
   */
  async compareWithCurrentRate(lockedRate: LockedExchangeRate): Promise<{
    locked: number;
    current: number;
    difference: number;
    percentageChange: number;
    direction: 'up' | 'down' | 'stable';
  }> {
    try {
      const currentRate = await enhancedCurrencyService.getExchangeRate(
        lockedRate.from,
        lockedRate.to
      );

      const difference = currentRate - lockedRate.rate;
      const percentageChange = (difference / lockedRate.rate) * 100;
      const direction = difference > 0.01 ? 'up' : 
                       difference < -0.01 ? 'down' : 
                       'stable';

      return {
        locked: lockedRate.rate,
        current: currentRate,
        difference,
        percentageChange,
        direction
      };

    } catch (error) {
      console.error('Failed to compare rates:', error);
      return {
        locked: lockedRate.rate,
        current: lockedRate.rate,
        difference: 0,
        percentageChange: 0,
        direction: 'stable'
      };
    }
  }

  /**
   * Calculate total with locked rates
   * 
   * Calculates total amount using locked rates for all expenses.
   * 
   * @param expenses - Array of expenses with locked rates
   * @param targetCurrency - Target currency for total
   * @returns Total amount in target currency
   */
  async calculateTotalWithLockedRates(
    expenses: ExpenseWithLockedRate[],
    targetCurrency: string
  ): Promise<number> {
    let total = 0;

    for (const expense of expenses) {
      if (expense.currency === targetCurrency) {
        // No conversion needed
        total += expense.amount;
      } else if (expense.lockedRate) {
        // Use locked rate
        if (expense.lockedRate.to === targetCurrency) {
          total += this.convertWithLockedRate(expense.amount, expense.lockedRate);
        } else {
          // Need to convert through locked rate first
          const convertedAmount = this.convertWithLockedRate(expense.amount, expense.lockedRate);
          // Then convert from locked currency to target
          const rate = await enhancedCurrencyService.getExchangeRate(
            expense.lockedRate.to,
            targetCurrency
          );
          total += convertedAmount * rate;
        }
      } else {
        // No locked rate, use current rate
        const converted = await enhancedCurrencyService.convertAmount(
          expense.amount,
          expense.currency,
          targetCurrency
        );
        total += converted;
      }
    }

    return total;
  }

  /**
   * Validate locked rate is not expired
   * 
   * Locked rates should be used indefinitely, but this checks age.
   * 
   * @param lockedRate - Locked rate to validate
   * @param maxAgeDays - Maximum age in days (default: 365)
   * @returns True if rate is still valid
   */
  validateLockedRate(
    lockedRate: LockedExchangeRate,
    maxAgeDays: number = 365
  ): boolean {
    const ageMs = Date.now() - new Date(lockedRate.lockedAt).getTime();
    const ageDays = ageMs / (1000 * 60 * 60 * 24);

    if (ageDays > maxAgeDays) {
      console.warn(`⚠️ Locked rate is ${Math.round(ageDays)} days old`);
      return false;
    }

    return true;
  }

  /**
   * Format locked rate for display
   * 
   * @param lockedRate - Locked rate
   * @returns Formatted string
   */
  formatLockedRate(lockedRate: LockedExchangeRate): string {
    const date = new Date(lockedRate.lockedAt).toLocaleDateString();
    return `1 ${lockedRate.from} = ${lockedRate.rate.toFixed(4)} ${lockedRate.to} (locked ${date})`;
  }

  /**
   * Get rate change indicator for UI
   * 
   * @param lockedRate - Locked rate
   * @returns UI indicator data
   */
  async getRateChangeIndicator(lockedRate: LockedExchangeRate): Promise<{
    text: string;
    color: string;
    icon: string;
  }> {
    const comparison = await this.compareWithCurrentRate(lockedRate);

    if (comparison.direction === 'stable') {
      return {
        text: 'Rate unchanged',
        color: '#6B7280',
        icon: '━'
      };
    }

    const absChange = Math.abs(comparison.percentageChange).toFixed(1);

    if (comparison.direction === 'up') {
      return {
        text: `Rate increased ${absChange}%`,
        color: '#10B981',
        icon: '↑'
      };
    }

    return {
      text: `Rate decreased ${absChange}%`,
      color: '#EF4444',
      icon: '↓'
    };
  }
}

export const lockedExchangeRateService = new LockedExchangeRateService();

