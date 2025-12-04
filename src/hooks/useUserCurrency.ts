/**
 * useUserCurrency Hook
 * 
 * Single source of truth for currency access across the app.
 * This hook ensures consistent currency retrieval regardless of where it's stored.
 * 
 * Priority chain:
 * 1. currentUser.preferences.currency (primary source)
 * 2. currentUser.preferredCurrency (fallback)
 * 3. settings.primaryCurrency (fallback)
 * 4. 'USD' (default)
 * 
 * @returns {object} { code, symbol, name }
 */

import { useProfileStore } from '../state/stores/useProfileStore';
import { getCurrencySymbol } from '../utils/currencyUtils';

export function useUserCurrency() {
  const { currentUser, settings } = useProfileStore();
  
  // Single source of truth with clear priority chain
  const currencyCode = currentUser?.preferences?.currency 
    || currentUser?.preferredCurrency
    || settings?.primaryCurrency 
    || settings?.currency
    || 'USD';
    
  return {
    code: currencyCode,
    symbol: getCurrencySymbol(currencyCode),
  };
}

/**
 * Get home currency (for multi-currency users)
 */
export function useHomeCurrency() {
  const { currentUser, settings } = useProfileStore();
  
  const currencyCode =
    settings?.homeCurrency ||
    currentUser?.preferences?.homeCurrency ||
    currentUser?.homeCurrency ||
    currentUser?.preferences?.currency ||
    currentUser?.preferredCurrency ||
    settings?.primaryCurrency ||
    settings?.currency ||
    'USD';
  
  return {
    code: currencyCode,
    symbol: getCurrencySymbol(currencyCode),
  };
}

/**
 * Update user currency with proper propagation
 * Returns the update function from useProfileStore
 */
export function useUpdateCurrency() {
  const { updateUserCurrency } = useProfileStore();
  return updateUserCurrency;
}

