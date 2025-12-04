/**
 * Multi-Provider Currency Service
 * 
 * Provides automatic failover between multiple currency API providers.
 * Implements rate limiting tracking and intelligent provider selection.
 * 
 * @module services/multiProviderCurrencyService
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Currency API provider interface
 */
interface CurrencyAPIProvider {
  name: string;
  fetchRate: (from: string, to: string) => Promise<number>;
  rateLimit: number; // requests per month
  priority: number; // Lower = higher priority
  enabled: boolean;
}

/**
 * Provider usage statistics
 */
export interface ProviderStats {
  name: string;
  used: number;
  limit: number;
  percentage: number;
  lastUsed: number;
  errorCount: number;
}

/**
 * Multi-Provider Currency Service
 * 
 * Manages multiple currency API providers with automatic failover.
 * Tracks usage to prevent exceeding rate limits.
 * 
 * Supported Providers:
 * 1. exchangerate-api.com (Primary) - 1,500 requests/month free
 * 2. fixer.io (Secondary) - 1,000 requests/month free
 * 3. currencyapi.com (Tertiary) - 300 requests/month free
 * 
 * @example
 * ```typescript
 * // Fetch rate with automatic failover
 * const rate = await multiProviderCurrencyService.fetchRate('USD', 'EUR');
 * 
 * // Check usage stats
 * const stats = await multiProviderCurrencyService.getUsageStats();
 * console.log(stats['exchangerate-api'].percentage); // 23%
 * ```
 */
class MultiProviderCurrencyService {
  private providers: CurrencyAPIProvider[] = [];
  private providerUsage: Map<string, { used: number; errors: number; lastUsed: number }> = new Map();
  private readonly USAGE_STORAGE_KEY = 'currency_api_usage';
  private readonly USAGE_RESET_DATE_KEY = 'currency_api_reset_date';
  private initialized = false;

  constructor() {
    this.initializeProviders();
  }

  /**
   * Initialize API providers
   */
  private initializeProviders(): void {
    this.providers = [
      {
        name: 'exchangerate-api',
        fetchRate: this.fetchFromExchangeRateAPI.bind(this),
        rateLimit: 1500, // Free tier
        priority: 1,
        enabled: true
      },
      {
        name: 'fixer-io',
        fetchRate: this.fetchFromFixerIO.bind(this),
        rateLimit: 1000, // Free tier  
        priority: 2,
        enabled: true
      },
      {
        name: 'currencyapi',
        fetchRate: this.fetchFromCurrencyAPI.bind(this),
        rateLimit: 300, // Free tier
        priority: 3,
        enabled: true
      }
    ];
  }

  /**
   * Initialize service (load usage stats)
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    await this.loadUsageStats();
    await this.checkAndResetUsage();
    this.initialized = true;

    console.log('✅ Multi-provider currency service initialized');
  }

  /**
   * Fetch exchange rate with automatic failover
   * 
   * Tries providers in priority order, skipping those near rate limits.
   * Falls back to next provider if current one fails.
   * 
   * @param from - Source currency code (e.g., 'USD')
   * @param to - Target currency code (e.g., 'EUR')
   * @returns Exchange rate
   * @throws Error if all providers fail
   */
  async fetchRate(from: string, to: string): Promise<number> {
    if (!this.initialized) {
      await this.initialize();
    }

    // Sort providers by priority
    const sortedProviders = [...this.providers]
      .filter(p => p.enabled)
      .sort((a, b) => a.priority - b.priority);

    const errors: Array<{ provider: string; error: string }> = [];

    for (const provider of sortedProviders) {
      // Check if provider has capacity
      const usage = this.providerUsage.get(provider.name);
      const used = usage?.used || 0;
      const usagePercent = (used / provider.rateLimit) * 100;

      if (usagePercent >= 90) {
        console.warn(`⚠️ Provider ${provider.name} near rate limit (${used}/${provider.rateLimit} = ${Math.round(usagePercent)}%)`);
        continue; // Try next provider
      }

      try {
        console.log(`🔄 Fetching rate ${from}/${to} from ${provider.name}...`);
        
        const startTime = Date.now();
        const rate = await provider.fetchRate(from, to);
        const duration = Date.now() - startTime;
        
        // Success: update usage
        this.updateUsage(provider.name, true);
        
        console.log(`✅ Rate fetched from ${provider.name}: ${rate} (${duration}ms)`);
        return rate;
        
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        console.error(`❌ ${provider.name} failed: ${errorMsg}`);
        
        // Update error count
        this.updateUsage(provider.name, false);
        
        errors.push({
          provider: provider.name,
          error: errorMsg
        });
        
        // Continue to next provider
      }
    }

    // All providers failed
    const errorDetails = errors.map(e => `${e.provider}: ${e.error}`).join('; ');
    throw new Error(`All currency API providers failed. Details: ${errorDetails}`);
  }

  /**
   * Provider 1: exchangerate-api.com (Primary)
   * 
   * Free tier: 1,500 requests/month
   * Pros: No API key required, reliable
   * Cons: Rate limited
   */
  private async fetchFromExchangeRateAPI(from: string, to: string): Promise<number> {
    const url = `https://api.exchangerate-api.com/v4/latest/${from}`;
    
    const response = await fetch(url, {
      timeout: 5000 // 5 second timeout
    } as any);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    if (!data.rates || !data.rates[to]) {
      throw new Error(`Rate not found for ${to}`);
    }
    
    return data.rates[to];
  }

  /**
   * Provider 2: fixer.io (Secondary)
   * 
   * Free tier: 1,000 requests/month
   * Requires API key (set EXPO_PUBLIC_FIXER_API_KEY in .env)
   */
  private async fetchFromFixerIO(from: string, to: string): Promise<number> {
    const apiKey = process.env.EXPO_PUBLIC_FIXER_API_KEY;
    
    if (!apiKey || apiKey === 'demo') {
      throw new Error('Fixer.io API key not configured');
    }
    
    const url = `https://api.fixer.io/latest?base=${from}&symbols=${to}&access_key=${apiKey}`;
    
    const response = await fetch(url, {
      timeout: 5000
    } as any);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error?.info || 'Fixer.io API error');
    }
    
    if (!data.rates || !data.rates[to]) {
      throw new Error(`Rate not found for ${to}`);
    }
    
    return data.rates[to];
  }

  /**
   * Provider 3: currencyapi.com (Tertiary)
   * 
   * Free tier: 300 requests/month
   * Requires API key (set EXPO_PUBLIC_CURRENCY_API_KEY in .env)
   */
  private async fetchFromCurrencyAPI(from: string, to: string): Promise<number> {
    const apiKey = process.env.EXPO_PUBLIC_CURRENCY_API_KEY;
    
    if (!apiKey || apiKey === 'demo') {
      throw new Error('CurrencyAPI API key not configured');
    }
    
    const url = `https://api.currencyapi.com/v3/latest?apikey=${apiKey}&base_currency=${from}&currencies=${to}`;
    
    const response = await fetch(url, {
      timeout: 5000
    } as any);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    if (!data.data || !data.data[to]) {
      throw new Error(`Rate not found for ${to}`);
    }
    
    return data.data[to].value;
  }

  /**
   * Update provider usage stats
   * 
   * @param providerName - Provider name
   * @param success - Whether the request was successful
   */
  private updateUsage(providerName: string, success: boolean): void {
    const current = this.providerUsage.get(providerName) || { used: 0, errors: 0, lastUsed: 0 };
    
    if (success) {
      current.used++;
      current.lastUsed = Date.now();
    } else {
      current.errors++;
    }
    
    this.providerUsage.set(providerName, current);
    
    // Save to storage (async, don't wait)
    this.saveUsageStats().catch(err => {
      console.error('Failed to save usage stats:', err);
    });
  }

  /**
   * Load usage stats from storage
   */
  private async loadUsageStats(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.USAGE_STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        this.providerUsage = new Map(Object.entries(data));
        console.log('✅ Loaded currency API usage stats');
      }
    } catch (error) {
      console.error('Failed to load usage stats:', error);
    }
  }

  /**
   * Save usage stats to storage
   */
  private async saveUsageStats(): Promise<void> {
    try {
      const data = Object.fromEntries(this.providerUsage);
      await AsyncStorage.setItem(this.USAGE_STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save usage stats:', error);
    }
  }

  /**
   * Check if usage should be reset (monthly reset)
   */
  private async checkAndResetUsage(): Promise<void> {
    try {
      const lastReset = await AsyncStorage.getItem(this.USAGE_RESET_DATE_KEY);
      const now = new Date();
      
      if (lastReset) {
        const lastResetDate = new Date(lastReset);
        const daysSinceReset = (now.getTime() - lastResetDate.getTime()) / (1000 * 60 * 60 * 24);
        
        // Reset if more than 30 days
        if (daysSinceReset >= 30) {
          await this.resetUsageStats();
          console.log('✅ Monthly usage stats reset (30+ days)');
        }
      } else {
        // First run, set reset date
        await AsyncStorage.setItem(this.USAGE_RESET_DATE_KEY, now.toISOString());
      }
    } catch (error) {
      console.error('Failed to check usage reset:', error);
    }
  }

  /**
   * Manually reset usage stats
   * 
   * Should be called at the beginning of each month.
   */
  async resetUsageStats(): Promise<void> {
    this.providerUsage.clear();
    await this.saveUsageStats();
    await AsyncStorage.setItem(this.USAGE_RESET_DATE_KEY, new Date().toISOString());
    console.log('✅ Currency API usage stats reset');
  }

  /**
   * Get current usage stats for all providers
   * 
   * @returns Usage statistics by provider
   */
  async getUsageStats(): Promise<Record<string, ProviderStats>> {
    if (!this.initialized) {
      await this.initialize();
    }

    const stats: Record<string, ProviderStats> = {};
    
    this.providers.forEach(provider => {
      const usage = this.providerUsage.get(provider.name);
      const used = usage?.used || 0;
      const errors = usage?.errors || 0;
      const lastUsed = usage?.lastUsed || 0;
      
      stats[provider.name] = {
        name: provider.name,
        used,
        limit: provider.rateLimit,
        percentage: Math.round((used / provider.rateLimit) * 100),
        lastUsed,
        errorCount: errors
      };
    });
    
    return stats;
  }

  /**
   * Get recommended provider based on current usage
   * 
   * @returns Provider name with lowest usage percentage
   */
  getRecommendedProvider(): string {
    let lowestUsage = Infinity;
    let recommended = this.providers[0].name;

    this.providers.forEach(provider => {
      const usage = this.providerUsage.get(provider.name);
      const used = usage?.used || 0;
      const usagePercent = (used / provider.rateLimit) * 100;

      if (usagePercent < lowestUsage) {
        lowestUsage = usagePercent;
        recommended = provider.name;
      }
    });

    return recommended;
  }

  /**
   * Enable/disable a specific provider
   * 
   * @param providerName - Provider name
   * @param enabled - Enable or disable
   */
  setProviderEnabled(providerName: string, enabled: boolean): void {
    const provider = this.providers.find(p => p.name === providerName);
    if (provider) {
      provider.enabled = enabled;
      console.log(`${enabled ? '✅ Enabled' : '⛔ Disabled'} provider: ${providerName}`);
    }
  }

  /**
   * Get list of all provider names
   */
  getProviderNames(): string[] {
    return this.providers.map(p => p.name);
  }

  /**
   * Check if any provider has capacity
   * 
   * @returns True if at least one provider is under 90% usage
   */
  hasCapacity(): boolean {
    for (const provider of this.providers) {
      if (!provider.enabled) continue;

      const usage = this.providerUsage.get(provider.name);
      const used = usage?.used || 0;
      const usagePercent = (used / provider.rateLimit) * 100;

      if (usagePercent < 90) {
        return true;
      }
    }

    return false;
  }
}

// Singleton instance
export const multiProviderCurrencyService = new MultiProviderCurrencyService();

