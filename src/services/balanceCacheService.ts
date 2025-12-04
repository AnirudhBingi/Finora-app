/**
 * Balance Cache Service
 * 
 * Provides multi-level caching for balance calculations to improve performance.
 * Implements dependency tracking and automatic invalidation.
 * 
 * @module services/balanceCacheService
 */

import { Balance } from '../types';

/**
 * Cached balance entry with metadata
 */
interface CachedBalance {
  userId: string;
  balance: Balance[];
  timestamp: number;
  expiresAt: number;
  dependencies: string[]; // expenseIds that affect this balance
  hits: number;
}

/**
 * Cache statistics for monitoring
 */
export interface CacheStats {
  size: number;
  hits: number;
  misses: number;
  hitRate: number;
  oldestEntry: number;
  newestEntry: number;
}

/**
 * Balance Cache Service
 * 
 * Provides in-memory caching with TTL and dependency tracking.
 * Automatically invalidates cache when related expenses change.
 * 
 * @example
 * ```typescript
 * // Cache balance
 * balanceCacheService.set('user123', balances, ['exp1', 'exp2']);
 * 
 * // Retrieve cached balance
 * const cached = balanceCacheService.get('user123');
 * 
 * // Invalidate when expense changes
 * balanceCacheService.invalidate('exp1');
 * ```
 */
class BalanceCacheService {
  private cache: Map<string, CachedBalance> = new Map();
  private readonly TTL = 5 * 60 * 1000; // 5 minutes
  private readonly MAX_CACHE_SIZE = 100; // Max 100 cached balances
  
  // Statistics
  private stats = {
    hits: 0,
    misses: 0
  };

  /**
   * Cache balance with dependency tracking
   * 
   * @param userId - User ID or cache key
   * @param balance - Balance data to cache
   * @param dependencies - Array of expense IDs that affect this balance
   */
  set(userId: string, balance: Balance[], dependencies: string[]): void {
    // Enforce cache size limit
    if (this.cache.size >= this.MAX_CACHE_SIZE) {
      this.evictOldest();
    }

    const entry: CachedBalance = {
      userId,
      balance,
      timestamp: Date.now(),
      expiresAt: Date.now() + this.TTL,
      dependencies,
      hits: 0
    };

    this.cache.set(userId, entry);
    console.log(`✓ Cached balance for ${userId} with ${dependencies.length} dependencies`);
  }

  /**
   * Get cached balance if valid
   * 
   * @param userId - User ID or cache key
   * @returns Cached balance or null if not found/expired
   */
  get(userId: string): Balance[] | null {
    const cached = this.cache.get(userId);
    
    if (!cached) {
      this.stats.misses++;
      return null;
    }
    
    // Check if expired
    if (Date.now() > cached.expiresAt) {
      this.cache.delete(userId);
      this.stats.misses++;
      console.log(`✗ Cache expired for ${userId}`);
      return null;
    }
    
    // Update hit counter
    cached.hits++;
    this.stats.hits++;
    
    console.log(`✓ Cache hit for ${userId} (hit #${cached.hits})`);
    return cached.balance;
  }

  /**
   * Invalidate cache when dependency changes
   * 
   * This is called when an expense is created, updated, or deleted.
   * All cached balances that depend on this expense will be invalidated.
   * 
   * @param expenseId - Expense ID that changed
   */
  invalidate(expenseId: string): void {
    let invalidatedCount = 0;

    for (const [userId, cached] of this.cache.entries()) {
      if (cached.dependencies.includes(expenseId)) {
        this.cache.delete(userId);
        invalidatedCount++;
      }
    }

    if (invalidatedCount > 0) {
      console.log(`✓ Invalidated ${invalidatedCount} cached balance(s) due to expense ${expenseId}`);
    }
  }

  /**
   * Invalidate cache for specific user
   * 
   * @param userId - User ID to invalidate
   */
  invalidateUser(userId: string): void {
    const deleted = this.cache.delete(userId);
    if (deleted) {
      console.log(`✓ Invalidated cache for user ${userId}`);
    }
  }

  /**
   * Clear all cached balances
   */
  clear(): void {
    const size = this.cache.size;
    this.cache.clear();
    console.log(`✓ Cleared ${size} cached balance(s)`);
  }

  /**
   * Evict oldest cache entry
   * 
   * Used when cache size limit is reached.
   */
  private evictOldest(): void {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;

    for (const [key, entry] of this.cache.entries()) {
      if (entry.timestamp < oldestTime) {
        oldestTime = entry.timestamp;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
      console.log(`✓ Evicted oldest cache entry: ${oldestKey}`);
    }
  }

  /**
   * Get cache statistics
   * 
   * @returns Cache statistics including hit rate
   */
  getStats(): CacheStats {
    const total = this.stats.hits + this.stats.misses;
    const hitRate = total > 0 ? (this.stats.hits / total) * 100 : 0;

    let oldestEntry = Infinity;
    let newestEntry = 0;

    for (const entry of this.cache.values()) {
      if (entry.timestamp < oldestEntry) {
        oldestEntry = entry.timestamp;
      }
      if (entry.timestamp > newestEntry) {
        newestEntry = entry.timestamp;
      }
    }

    return {
      size: this.cache.size,
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate: Math.round(hitRate),
      oldestEntry: oldestEntry === Infinity ? 0 : oldestEntry,
      newestEntry
    };
  }

  /**
   * Reset cache statistics
   */
  resetStats(): void {
    this.stats = {
      hits: 0,
      misses: 0
    };
    console.log('✓ Cache statistics reset');
  }

  /**
   * Check if cache has entry for user
   * 
   * @param userId - User ID to check
   * @returns True if cache has valid entry
   */
  has(userId: string): boolean {
    const cached = this.cache.get(userId);
    if (!cached) return false;
    
    // Check if expired
    if (Date.now() > cached.expiresAt) {
      this.cache.delete(userId);
      return false;
    }
    
    return true;
  }

  /**
   * Get cache size
   * 
   * @returns Number of cached entries
   */
  getSize(): number {
    return this.cache.size;
  }

  /**
   * Get all cached user IDs
   * 
   * @returns Array of user IDs with cached balances
   */
  getCachedUsers(): string[] {
    return Array.from(this.cache.keys());
  }

  /**
   * Prune expired entries
   * 
   * Should be called periodically to clean up expired cache entries.
   */
  pruneExpired(): void {
    const now = Date.now();
    let prunedCount = 0;

    for (const [userId, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(userId);
        prunedCount++;
      }
    }

    if (prunedCount > 0) {
      console.log(`✓ Pruned ${prunedCount} expired cache entries`);
    }
  }

  /**
   * Extend TTL for a cached entry
   * 
   * Useful when you want to keep a frequently accessed entry in cache longer.
   * 
   * @param userId - User ID to extend TTL for
   * @returns True if TTL was extended
   */
  extendTTL(userId: string): boolean {
    const cached = this.cache.get(userId);
    if (!cached) return false;

    cached.expiresAt = Date.now() + this.TTL;
    console.log(`✓ Extended TTL for ${userId}`);
    return true;
  }
}

// Singleton instance
export const balanceCacheService = new BalanceCacheService();

// Auto-prune expired entries every minute
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    balanceCacheService.pruneExpired();
  }, 60 * 1000); // Every 1 minute
}

