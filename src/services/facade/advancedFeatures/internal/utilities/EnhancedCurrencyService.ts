import { getCurrencySymbol } from '../../../../../utils/currencyUtils';

export const enhancedCurrencyService = {
  async convertAmount(amount: number, _from: string, _to: string): Promise<number> {
    return amount;
  },
  async getExchangeRate(_from: string, _to: string): Promise<number> {
    return 1;
  },
  async getSupportedCurrencies(): Promise<string[]> {
    return ['USD'];
  },
  async formatAmount(amount: number, currency: string): Promise<string> {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency
      }).format(amount);
    } catch {
      return `${currency} ${amount.toFixed(2)}`;
    }
  },
  getCurrencySymbol(currencyCode: string): string {
    return getCurrencySymbol(currencyCode);
  },
};

export default enhancedCurrencyService;

