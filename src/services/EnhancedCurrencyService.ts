import AsyncStorage from '@react-native-async-storage/async-storage';

// Enhanced Currency Service for Multi-Currency Balance Calculation
export interface CurrencyRate {
  from: string;
  to: string;
  rate: number;
  lastUpdated: Date;
  source: 'api' | 'fallback';
}

export interface BalanceBreakdown {
  localIncome: number;
  localExpenses: number;
  homeIncome: number;
  homeExpenses: number;
  splitOwed: number;
  splitOwing: number;
  convertedTotal: number;
  primaryCurrency: string;
  breakdown: {
    local: { income: number; expenses: number; net: number; currency: string };
    home: { income: number; expenses: number; net: number; currency: string; convertedToPrimary: number };
    split: { owed: number; owing: number; net: number; currency: string };
  };
}

export class EnhancedCurrencyService {
  private static instance: EnhancedCurrencyService;
  private ratesCache: Map<string, CurrencyRate> = new Map();
  private readonly CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours
  private readonly STORAGE_KEY = 'currency_rates_cache';

  // Fallback rates (updated periodically)
  private readonly FALLBACK_RATES: Record<string, number> = {
    USD: 1.0,
    EUR: 0.85,
    GBP: 0.73,
    JPY: 110.0,
    AUD: 1.35,
    CAD: 1.25,
    CHF: 0.92,
    CNY: 6.45,
    INR: 83.0, // Updated rate
    KRW: 1100.0,
    SGD: 1.35,
    HKD: 7.75,
    MXN: 20.0,
    BRL: 5.5,
    ZAR: 15.0,
    RUB: 75.0,
    TRY: 8.5,
    PLN: 3.8,
    SEK: 8.5,
    NOK: 8.8,
    AED: 3.67,
    SAR: 3.75,
    QAR: 3.64,
    KWD: 0.31,
    BHD: 0.38,
    OMR: 0.38,
    JOD: 0.71,
    LBP: 1500.0,
    EGP: 31.0,
    MAD: 10.0,
    TND: 3.0,
    DZD: 134.0,
    NGN: 460.0,
    KES: 103.0,
    UGX: 3700.0,
    TZS: 2300.0,
    GHS: 6.0,
    ZMW: 18.0,
    BWP: 13.5,
    MUR: 45.0,
    SCR: 13.5,
    ETB: 55.0,
    RWF: 1030.0,
    BIF: 2850.0,
    MWK: 850.0,
    SLL: 18500.0,
    GMD: 54.0,
    GNF: 8600.0,
    LRD: 190.0,
    SHP: 0.73,
    CDF: 2500.0,
    AOA: 830.0,
    MZN: 64.0,
    SZL: 18.0,
    LSL: 18.0,
    NAD: 18.0,
    BDT: 110.0,
    PKR: 280.0,
    LKR: 325.0,
    NPR: 133.0,
    AFN: 87.0,
    MMK: 2100.0,
    KHR: 4100.0,
    LAK: 17500.0,
    VND: 24000.0,
    IDR: 15000.0,
    MYR: 4.7,
    THB: 35.0,
    PHP: 56.0,
    TWD: 31.0,
    HKD: 7.75,
    MOP: 8.0,
    BND: 1.35,
    KZT: 450.0,
    UZS: 11000.0,
    KGS: 89.0,
    TJS: 11.0,
    AMD: 400.0,
    GEL: 2.6,
    AZN: 1.7,
    MDL: 18.0,
    BYN: 3.3,
    UAH: 37.0,
    RON: 4.6,
    BGN: 1.66,
    HRK: 6.7,
    RSD: 100.0,
    MKD: 54.0,
    ALL: 92.0,
    ISK: 135.0,
    CZK: 22.0,
    HUF: 360.0,
    SKK: 22.0,
    BAM: 1.66,
    MNT: 3400.0,
    KZT: 450.0,
    UZS: 11000.0,
    KGS: 89.0,
    TJS: 11.0,
    AMD: 400.0,
    GEL: 2.6,
    AZN: 1.7,
    MDL: 18.0,
    BYN: 3.3,
    UAH: 37.0,
    RON: 4.6,
    BGN: 1.66,
    HRK: 6.7,
    RSD: 100.0,
    MKD: 54.0,
    ALL: 92.0,
    ISK: 135.0,
    CZK: 22.0,
    HUF: 360.0,
    SKK: 22.0,
    BAM: 1.66,
    MNT: 3400.0,
  };

  private constructor() {
    this.loadCachedRates();
  }

  static getInstance(): EnhancedCurrencyService {
    if (!EnhancedCurrencyService.instance) {
      EnhancedCurrencyService.instance = new EnhancedCurrencyService();
    }
    return EnhancedCurrencyService.instance;
  }

  /**
   * Load cached exchange rates from storage
   */
  private async loadCachedRates(): Promise<void> {
    try {
      const cached = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (cached) {
        const data = JSON.parse(cached);
        const now = new Date();
        
        // Only use cached rates that are still valid
        for (const [key, rate] of Object.entries(data)) {
          const rateData = rate as CurrencyRate;
          // Convert lastUpdated string back to Date object
          rateData.lastUpdated = new Date(rateData.lastUpdated);
          const lastUpdated = rateData.lastUpdated;
          if (now.getTime() - lastUpdated.getTime() < this.CACHE_DURATION) {
            this.ratesCache.set(key, rateData);
          }
        }
        
        console.log(`✅ Loaded ${this.ratesCache.size} cached exchange rates`);
      }
    } catch (error) {
      console.warn('⚠️ Failed to load cached exchange rates:', error);
    }
  }

  /**
   * Save exchange rates to cache
   */
  private async saveCachedRates(): Promise<void> {
    try {
      const cacheData: Record<string, CurrencyRate> = {};
      this.ratesCache.forEach((rate, key) => {
        cacheData[key] = rate;
      });
      
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(cacheData));
      console.log(`✅ Cached ${this.ratesCache.size} exchange rates`);
    } catch (error) {
      console.warn('⚠️ Failed to cache exchange rates:', error);
    }
  }

  /**
   * Get exchange rate between two currencies
   */
  async getExchangeRate(fromCurrency: string, toCurrency: string): Promise<number> {
    if (fromCurrency === toCurrency) return 1.0;

    const cacheKey = `${fromCurrency}_${toCurrency}`;
    const cached = this.ratesCache.get(cacheKey);
    
    // Check if cached rate is still valid
    if (cached && cached.lastUpdated) {
      try {
        const lastUpdated = cached.lastUpdated instanceof Date ? cached.lastUpdated : new Date(cached.lastUpdated);
        if (new Date().getTime() - lastUpdated.getTime() < this.CACHE_DURATION) {
          return cached.rate;
        }
      } catch (error) {
        console.warn('⚠️ Invalid cached date, fetching fresh rate:', error);
      }
    }

    // Try to fetch fresh rate from API
    try {
      const rate = await this.fetchExchangeRate(fromCurrency, toCurrency);
      const rateData: CurrencyRate = {
        from: fromCurrency,
        to: toCurrency,
        rate,
        lastUpdated: new Date(),
        source: 'api'
      };
      
      this.ratesCache.set(cacheKey, rateData);
      await this.saveCachedRates();
      
      return rate;
    } catch (error) {
      console.warn(`⚠️ Failed to fetch exchange rate for ${fromCurrency}/${toCurrency}, using fallback`);
      return this.getFallbackRate(fromCurrency, toCurrency);
    }
  }

  /**
   * Fetch exchange rate from external API
   */
  private async fetchExchangeRate(fromCurrency: string, toCurrency: string): Promise<number> {
    // Using exchangerate-api.com (free tier)
    const url = `https://api.exchangerate-api.com/v4/latest/${fromCurrency}`;
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }
    
    const data = await response.json();
    const rate = data.rates[toCurrency];
    
    if (!rate) {
      throw new Error(`Rate not found for ${toCurrency}`);
    }
    
    return rate;
  }

  /**
   * Get fallback exchange rate
   */
  private getFallbackRate(fromCurrency: string, toCurrency: string): number {
    const fromRate = this.FALLBACK_RATES[fromCurrency] || 1.0;
    const toRate = this.FALLBACK_RATES[toCurrency] || 1.0;
    
    // Convert to USD first, then to target currency
    return (1 / fromRate) * toRate;
  }

  /**
   * Convert amount from one currency to another
   */
  async convertAmount(amount: number, fromCurrency: string, toCurrency: string): Promise<number> {
    if (fromCurrency === toCurrency) return amount;
    
    const rate = await this.getExchangeRate(fromCurrency, toCurrency);
    return amount * rate;
  }

  /**
   * Calculate comprehensive balance including all currency sources
   */
  async calculateComprehensiveBalance(
    personalExpenses: any[],
    splitBalances: { owed: number; owing: number },
    userId: string,
    primaryCurrency: string,
    homeCurrency: string
  ): Promise<BalanceBreakdown> {
    console.log('🔄 [CurrencyService] Starting comprehensive balance calculation:', {
      personalExpensesCount: personalExpenses.length,
      splitBalances,
      userId,
      primaryCurrency,
      homeCurrency
    });
    const localExpenses = personalExpenses.filter(exp => !exp.isHomeCountry);
    const homeExpenses = personalExpenses.filter(exp => exp.isHomeCountry);

    // Calculate local finances
    let localIncome = 0;
    let localExpensesAmount = 0;
    
    for (const expense of localExpenses) {
      if (expense.userId === userId) {
        if (expense.type === 'income') {
          localIncome += expense.amount;
        } else if (expense.type === 'expense') {
          localExpensesAmount += expense.amount;
        }
      }
    }

    // Calculate home finances
    let homeIncome = 0;
    let homeExpensesAmount = 0;
    
    for (const expense of homeExpenses) {
      if (expense.userId === userId) {
        if (expense.type === 'income') {
          homeIncome += expense.amount;
        } else if (expense.type === 'expense') {
          homeExpensesAmount += expense.amount;
        }
      }
    }

    // Convert home finances to primary currency
    let homeIncomeConverted = 0;
    let homeExpensesConverted = 0;
    
    try {
      if (homeCurrency !== primaryCurrency) {
        if (homeIncome > 0) {
          homeIncomeConverted = await this.convertAmount(homeIncome, homeCurrency, primaryCurrency);
        }
        if (homeExpensesAmount > 0) {
          homeExpensesConverted = await this.convertAmount(homeExpensesAmount, homeCurrency, primaryCurrency);
        }
      } else {
        homeIncomeConverted = homeIncome;
        homeExpensesConverted = homeExpensesAmount;
      }
    } catch (error) {
      console.warn('⚠️ Currency conversion failed, using fallback rates:', error);
      // Use fallback conversion
      const fallbackRate = this.getFallbackRate(homeCurrency, primaryCurrency);
      homeIncomeConverted = homeIncome * fallbackRate;
      homeExpensesConverted = homeExpensesAmount * fallbackRate;
    }

    // Calculate totals
    const totalIncome = localIncome + homeIncomeConverted;
    const totalExpenses = localExpensesAmount + homeExpensesConverted;
    const splitNet = splitBalances.owed - splitBalances.owing;
    const convertedTotal = totalIncome - totalExpenses + splitNet;

    console.log('💰 [CurrencyService] Balance calculation results:', {
      localIncome,
      localExpensesAmount,
      homeIncome,
      homeExpensesAmount,
      homeIncomeConverted,
      homeExpensesConverted,
      totalIncome,
      totalExpenses,
      splitNet,
      convertedTotal,
      localExpensesCount: localExpenses.length,
      homeExpensesCount: homeExpenses.length
    });

    return {
      localIncome,
      localExpenses: localExpensesAmount,
      homeIncome,
      homeExpenses: homeExpensesAmount,
      splitOwed: splitBalances.owed,
      splitOwing: splitBalances.owing,
      convertedTotal,
      primaryCurrency,
      breakdown: {
        local: {
          income: localIncome,
          expenses: localExpensesAmount,
          net: localIncome - localExpensesAmount,
          currency: primaryCurrency
        },
        home: {
          income: homeIncome,
          expenses: homeExpensesAmount,
          net: homeIncome - homeExpensesAmount,
          currency: homeCurrency,
          convertedToPrimary: homeIncomeConverted - homeExpensesConverted
        },
        split: {
          owed: splitBalances.owed,
          owing: splitBalances.owing,
          net: splitNet,
          currency: primaryCurrency
        }
      }
    };
  }

  /**
   * Get currency symbol
   */
  getCurrencySymbol(currency: string): string {
    const symbols: Record<string, string> = {
      USD: '$',
      EUR: '€',
      GBP: '£',
      JPY: '¥',
      AUD: 'A$',
      CAD: 'C$',
      CHF: 'CHF',
      CNY: '¥',
      INR: '₹',
      KRW: '₩',
      SGD: 'S$',
      HKD: 'HK$',
      MXN: '$',
      BRL: 'R$',
      ZAR: 'R',
      RUB: '₽',
      TRY: '₺',
      PLN: 'zł',
      SEK: 'kr',
      NOK: 'kr',
      AED: 'د.إ',
      SAR: 'ر.س',
      QAR: 'ر.ق',
      KWD: 'د.ك',
      BHD: 'د.ب',
      OMR: 'ر.ع.',
      JOD: 'د.أ',
      LBP: 'ل.ل',
      EGP: '£',
      MAD: 'د.م.',
      TND: 'د.ت',
      DZD: 'د.ج',
      NGN: '₦',
      KES: 'KSh',
      UGX: 'USh',
      TZS: 'TSh',
      GHS: '₵',
      ZMW: 'ZK',
      BWP: 'P',
      MUR: '₨',
      SCR: '₨',
      ETB: 'Br',
      RWF: 'RF',
      BIF: 'FBu',
      MWK: 'MK',
      SLL: 'Le',
      GMD: 'D',
      GNF: 'FG',
      LRD: 'L$',
      SHP: '£',
      CDF: 'FC',
      AOA: 'Kz',
      MZN: 'MT',
      SZL: 'L',
      LSL: 'L',
      NAD: 'N$',
      BDT: '৳',
      PKR: '₨',
      LKR: '₨',
      NPR: '₨',
      AFN: '؋',
      MMK: 'K',
      KHR: '៛',
      LAK: '₭',
      VND: '₫',
      IDR: 'Rp',
      MYR: 'RM',
      THB: '฿',
      PHP: '₱',
      TWD: 'NT$',
      MOP: 'MOP$',
      BND: 'B$',
      KZT: '₸',
      UZS: 'лв',
      KGS: 'лв',
      TJS: 'SM',
      AMD: '֏',
      GEL: '₾',
      AZN: '₼',
      MDL: 'L',
      BYN: 'Br',
      UAH: '₴',
      RON: 'lei',
      BGN: 'лв',
      HRK: 'kn',
      RSD: 'дин.',
      MKD: 'ден',
      ALL: 'L',
      ISK: 'kr',
      CZK: 'Kč',
      HUF: 'Ft',
      SKK: 'Sk',
      BAM: 'КМ',
      MNT: '₮',
    };

    return symbols[currency] || currency;
  }

  /**
   * Format amount with currency symbol
   */
  formatAmount(amount: number, currency: string, decimals: number = 2): string {
    const symbol = this.getCurrencySymbol(currency);
    const formatted = amount.toFixed(decimals);
    
    // Handle different currency symbol positions
    if (currency === 'EUR' || currency === 'GBP') {
      return `${symbol}${formatted}`;
    } else {
      return `${symbol}${formatted}`;
    }
  }

  /**
   * Get supported currencies
   */
  getSupportedCurrencies(): string[] {
    return Object.keys(this.FALLBACK_RATES);
  }

  /**
   * Check if currency is supported
   */
  isSupportedCurrency(currency: string): boolean {
    return currency in this.FALLBACK_RATES;
  }
}

export const enhancedCurrencyService = EnhancedCurrencyService.getInstance();
