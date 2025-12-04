/**
 * Local Cache Utility
 * 
 * Provides cache-first loading pattern for stores:
 * 1. Load from AsyncStorage
 * 2. Return cached data immediately
 * 3. Sync from Firebase in background
 * 4. Update cache when fresh data arrives
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CacheOptions {
  /** Cache expiration time in milliseconds (default: no expiration) */
  ttl?: number;
  /** Cache version (for invalidation) */
  version?: string;
}

const CACHE_VERSION_PREFIX = '@cache_version:';

/**
 * Get cache key for a data type and userId
 */
export function getCacheKey(type: string, userId: string): string {
  return `@${type}:${userId}`;
}

/**
 * Get version key for a cache type
 */
function getVersionKey(type: string): string {
  return `${CACHE_VERSION_PREFIX}${type}`;
}

/**
 * Load data from cache
 */
export async function loadFromCache<T>(
  cacheKey: string,
  options: CacheOptions = {}
): Promise<T | null> {
  try {
    const cached = await AsyncStorage.getItem(cacheKey);
    if (!cached) {
      return null;
    }

    const parsed = JSON.parse(cached);

    // Check TTL
    if (options.ttl && parsed.timestamp) {
      const age = Date.now() - parsed.timestamp;
      if (age > options.ttl) {
        // Cache expired
        await AsyncStorage.removeItem(cacheKey);
        return null;
      }
    }

    // Check version
    if (options.version && parsed.version !== options.version) {
      // Version mismatch, invalidate cache
      await AsyncStorage.removeItem(cacheKey);
      return null;
    }

    return parsed.data as T;
  } catch (error) {
    console.warn(`⚠️ Failed to load cache for ${cacheKey}:`, error);
    return null;
  }
}

/**
 * Save data to cache
 */
export async function saveToCache<T>(
  cacheKey: string,
  data: T,
  options: CacheOptions = {}
): Promise<void> {
  try {
    const cacheEntry = {
      data,
      timestamp: Date.now(),
      version: options.version,
    };

    await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheEntry));
  } catch (error) {
    console.warn(`⚠️ Failed to save cache for ${cacheKey}:`, error);
  }
}

/**
 * Clear cache for a specific key
 */
export async function clearCache(cacheKey: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(cacheKey);
  } catch (error) {
    console.warn(`⚠️ Failed to clear cache for ${cacheKey}:`, error);
  }
}

/**
 * Clear all caches for a userId
 */
export async function clearAllUserCaches(userId: string, types: string[]): Promise<void> {
  try {
    const keys = types.map((type) => getCacheKey(type, userId));
    await Promise.all(keys.map((key) => AsyncStorage.removeItem(key)));
  } catch (error) {
    console.warn(`⚠️ Failed to clear user caches:`, error);
  }
}

/**
 * Cache-first loader pattern
 * 
 * Usage:
 * ```typescript
 * const { data, loadFromFirebase } = await loadCacheFirst(
 *   getCacheKey('finance_expenses', userId),
 *   () => financeOperations.getPersonalExpenses(userId),
 *   { ttl: 5 * 60 * 1000 } // 5 minutes
 * );
 * ```
 */
export async function loadCacheFirst<T>(
  cacheKey: string,
  firebaseLoader: () => Promise<T>,
  options: CacheOptions = {}
): Promise<{
  data: T | null;
  fromCache: boolean;
  syncFromFirebase: () => Promise<T>;
}> {
  // 1. Load from cache
  const cached = await loadFromCache<T>(cacheKey, options);
  
  if (cached !== null) {
    // Return cached data immediately
    return {
      data: cached,
      fromCache: true,
      syncFromFirebase: async () => {
        // Sync from Firebase in background
        try {
          const fresh = await firebaseLoader();
          // Update cache with fresh data
          await saveToCache(cacheKey, fresh, options);
          return fresh;
        } catch (error) {
          console.warn(`⚠️ Failed to sync from Firebase for ${cacheKey}:`, error);
          // Return cached data as fallback
          return cached;
        }
      },
    };
  }

  // 2. No cache, load from Firebase
  try {
    const fresh = await firebaseLoader();
    // Save to cache for next time
    await saveToCache(cacheKey, fresh, options);
    return {
      data: fresh,
      fromCache: false,
      syncFromFirebase: async () => fresh,
    };
  } catch (error) {
    console.warn(`⚠️ Failed to load from Firebase for ${cacheKey}:`, error);
    return {
      data: null,
      fromCache: false,
      syncFromFirebase: async () => {
        throw error;
      },
    };
  }
}

