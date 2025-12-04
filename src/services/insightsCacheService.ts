/**
 * Insights Cache Service
 * 
 * Provides caching and debouncing for expensive insight generation operations.
 * Prevents unnecessary recalculations when data hasn't changed significantly.
 * 
 * Features:
 * - In-memory caching with TTL (time-to-live)
 * - Debouncing to prevent rapid consecutive calculations
 * - Cache invalidation based on data changes
 * - Memory-efficient LRU (Least Recently Used) eviction
 */

import { SpendingInsight } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const MAX_CACHE_ENTRIES = 50;
const STORAGE_PREFIX = 'insights_cache_';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  key: string;
}

interface InsightsCacheData {
  insights: SpendingInsight[];
  expenseCount: number;
  totalAmount: number;
  categories: string[];
}

export class InsightsCacheService {
  private static instance: InsightsCacheService;
  private memoryCache: Map<string, CacheEntry<any>> = new Map();
  private debounceTimers: Map<string, NodeJS.Timeout> = new Map();

  private constructor() {
    this.loadCacheFromStorage();
  }

  public static getInstance(): InsightsCacheService {
    if (!InsightsCacheService.instance) {
      InsightsCacheService.instance = new InsightsCacheService();
    }
    return InsightsCacheService.instance;
  }

  /**
   * Generate cache key from parameters
   */
  private generateCacheKey(
    userId: string,
    mode: 'local' | 'home',
    expenseCount: number,
    totalAmount: number
  ): string {
    // Create a hash-like key based on the parameters
    const roundedAmount = Math.round(totalAmount / 10) * 10; // Round to nearest 10 for cache efficiency
    return `${userId}_${mode}_${expenseCount}_${roundedAmount}`;
  }

  /**
   * Check if cache entry is still valid
   */
  private isCacheValid(entry: CacheEntry<any>): boolean {
    const now = Date.now();
    return now - entry.timestamp < CACHE_TTL_MS;
  }

  /**
   * Get from cache
   */
  public getInsightsFromCache(
    userId: string,
    mode: 'local' | 'home',
    expenseCount: number,
    totalAmount: number
  ): SpendingInsight[] | null {
    const key = this.generateCacheKey(userId, mode, expenseCount, totalAmount);
    const entry = this.memoryCache.get(key);

    if (entry && this.isCacheValid(entry)) {
      console.log('[InsightsCache] ✅ Cache HIT:', key);
      return entry.data.insights;
    }

    console.log('[InsightsCache] ❌ Cache MISS:', key);
    return null;
  }

  /**
   * Store in cache
   */
  public async setInsightsInCache(
    userId: string,
    mode: 'local' | 'home',
    expenseCount: number,
    totalAmount: number,
    insights: SpendingInsight[]
  ): Promise<void> {
    const key = this.generateCacheKey(userId, mode, expenseCount, totalAmount);
    
    const entry: CacheEntry<InsightsCacheData> = {
      data: {
        insights,
        expenseCount,
        totalAmount,
        categories: [...new Set(insights.map(i => i.category || 'general'))]
      },
      timestamp: Date.now(),
      key
    };

    // Store in memory
    this.memoryCache.set(key, entry);

    // Evict old entries if cache is too large
    if (this.memoryCache.size > MAX_CACHE_ENTRIES) {
      this.evictOldestEntries();
    }

    // Also persist to storage (async, non-blocking)
    this.persistToStorage(key, entry).catch(error => {
      console.warn('[InsightsCache] Failed to persist to storage:', error);
    });

    console.log('[InsightsCache] ✅ Cached insights:', key);
  }

  /**
   * Invalidate cache for a user
   */
  public invalidateUserCache(userId: string): void {
    const keysToDelete: string[] = [];
    
    this.memoryCache.forEach((entry, key) => {
      if (key.startsWith(userId)) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach(key => {
      this.memoryCache.delete(key);
      this.removeFromStorage(key).catch(console.warn);
    });

    console.log(`[InsightsCache] 🗑️ Invalidated ${keysToDelete.length} cache entries for user:`, userId);
  }

  /**
   * Invalidate all cache
   */
  public invalidateAll(): void {
    this.memoryCache.clear();
    console.log('[InsightsCache] 🗑️ Cleared all cache');
  }

  /**
   * Evict oldest cache entries (LRU)
   */
  private evictOldestEntries(): void {
    const entries = Array.from(this.memoryCache.entries());
    entries.sort((a, b) => a[1].timestamp - b[1].timestamp);

    // Remove oldest 20%
    const toRemove = Math.ceil(MAX_CACHE_ENTRIES * 0.2);
    for (let i = 0; i < toRemove && i < entries.length; i++) {
      const [key] = entries[i];
      this.memoryCache.delete(key);
      this.removeFromStorage(key).catch(console.warn);
    }

    console.log(`[InsightsCache] 🗑️ Evicted ${toRemove} oldest entries`);
  }

  /**
   * Debounce function calls
   */
  public debounce<T extends (...args: any[]) => any>(
    key: string,
    fn: T,
    delay: number = 500
  ): (...args: Parameters<T>) => void {
    return (...args: Parameters<T>) => {
      // Clear existing timer
      const existingTimer = this.debounceTimers.get(key);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      // Set new timer
      const timer = setTimeout(() => {
        fn(...args);
        this.debounceTimers.delete(key);
      }, delay);

      this.debounceTimers.set(key, timer);
    };
  }

  /**
   * Load cache from AsyncStorage
   */
  private async loadCacheFromStorage(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(k => k.startsWith(STORAGE_PREFIX));

      for (const storageKey of cacheKeys.slice(0, MAX_CACHE_ENTRIES)) {
        try {
          const data = await AsyncStorage.getItem(storageKey);
          if (data) {
            const entry = JSON.parse(data);
            const key = storageKey.replace(STORAGE_PREFIX, '');
            
            // Only load if still valid
            if (this.isCacheValid(entry)) {
              this.memoryCache.set(key, entry);
            } else {
              // Remove expired cache
              await AsyncStorage.removeItem(storageKey);
            }
          }
        } catch (parseError) {
          console.warn('[InsightsCache] Failed to parse cache entry:', storageKey);
        }
      }

      console.log(`[InsightsCache] ✅ Loaded ${this.memoryCache.size} cache entries from storage`);
    } catch (error) {
      console.warn('[InsightsCache] Failed to load cache from storage:', error);
    }
  }

  /**
   * Persist cache entry to AsyncStorage
   */
  private async persistToStorage(key: string, entry: CacheEntry<any>): Promise<void> {
    try {
      const storageKey = STORAGE_PREFIX + key;
      await AsyncStorage.setItem(storageKey, JSON.stringify(entry));
    } catch (error) {
      console.warn('[InsightsCache] Failed to persist cache:', error);
    }
  }

  /**
   * Remove cache entry from AsyncStorage
   */
  private async removeFromStorage(key: string): Promise<void> {
    try {
      const storageKey = STORAGE_PREFIX + key;
      await AsyncStorage.removeItem(storageKey);
    } catch (error) {
      console.warn('[InsightsCache] Failed to remove cache:', error);
    }
  }

  /**
   * Get cache statistics
   */
  public getCacheStats(): {
    size: number;
    validEntries: number;
    oldestEntry: Date | null;
    newestEntry: Date | null;
  } {
    const entries = Array.from(this.memoryCache.values());
    const validEntries = entries.filter(e => this.isCacheValid(e));

    return {
      size: this.memoryCache.size,
      validEntries: validEntries.length,
      oldestEntry: entries.length > 0
        ? new Date(Math.min(...entries.map(e => e.timestamp)))
        : null,
      newestEntry: entries.length > 0
        ? new Date(Math.max(...entries.map(e => e.timestamp)))
        : null,
    };
  }

  /**
   * Clear expired cache entries
   */
  public clearExpiredCache(): void {
    const keysToDelete: string[] = [];
    
    this.memoryCache.forEach((entry, key) => {
      if (!this.isCacheValid(entry)) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach(key => {
      this.memoryCache.delete(key);
      this.removeFromStorage(key).catch(console.warn);
    });

    console.log(`[InsightsCache] 🗑️ Cleared ${keysToDelete.length} expired entries`);
  }
}

export const insightsCacheService = InsightsCacheService.getInstance();
export default insightsCacheService;

