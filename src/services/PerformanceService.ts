import { Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CacheConfig {
  maxSize: number; // in MB
  maxAge: number; // in milliseconds
  enableCompression: boolean;
  enableThumbnails: boolean;
}

export interface PerformanceMetrics {
  imageLoadTime: number;
  dataFetchTime: number;
  renderTime: number;
  memoryUsage: number;
  cacheHitRate: number;
}

class PerformanceService {
  private static instance: PerformanceService;
  private cache: Map<string, { data: any; timestamp: number; size: number }> = new Map();
  private metrics: PerformanceMetrics = {
    imageLoadTime: 0,
    dataFetchTime: 0,
    renderTime: 0,
    memoryUsage: 0,
    cacheHitRate: 0
  };
  private config: CacheConfig = {
    maxSize: 100, // 100MB
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    enableCompression: true,
    enableThumbnails: true
  };

  public static getInstance(): PerformanceService {
    if (!PerformanceService.instance) {
      PerformanceService.instance = new PerformanceService();
    }
    return PerformanceService.instance;
  }

  /**
   * Preload images for better performance
   */
  async preloadImages(imageUrls: string[]): Promise<void> {
    const startTime = Date.now();
    
    try {
      const preloadPromises = imageUrls.map(url => this.preloadImage(url));
      await Promise.all(preloadPromises);
      
      this.metrics.imageLoadTime = Date.now() - startTime;
      console.log(`Preloaded ${imageUrls.length} images in ${this.metrics.imageLoadTime}ms`);
    } catch (error) {
      console.error('Error preloading images:', error);
    }
  }

  /**
   * Preload a single image
   */
  private async preloadImage(imageUrl: string): Promise<void> {
    return new Promise((resolve, reject) => {
      Image.prefetch(imageUrl)
        .then(() => resolve())
        .catch((error) => {
          console.warn(`Failed to preload image: ${imageUrl}`, error);
          resolve(); // Don't reject, just continue
        });
    });
  }

  /**
   * Cache data with TTL
   */
  async cacheData(key: string, data: any, ttl: number = this.config.maxAge): Promise<void> {
    try {
      const cacheEntry = {
        data,
        timestamp: Date.now(),
        size: this.calculateSize(data)
      };

      // Check cache size limit
      await this.enforceCacheSizeLimit(cacheEntry.size);

      this.cache.set(key, cacheEntry);
      
      // Persist to AsyncStorage for app restarts
      await AsyncStorage.setItem(`cache_${key}`, JSON.stringify(cacheEntry));
      
      console.log(`Cached data for key: ${key}`);
    } catch (error) {
      console.error('Error caching data:', error);
    }
  }

  /**
   * Get cached data
   */
  async getCachedData(key: string): Promise<any | null> {
    try {
      // Check memory cache first
      const memoryEntry = this.cache.get(key);
      if (memoryEntry && this.isCacheValid(memoryEntry)) {
        this.metrics.cacheHitRate = (this.metrics.cacheHitRate + 1) / 2; // Simple moving average
        return memoryEntry.data;
      }

      // Check AsyncStorage
      const storedEntry = await AsyncStorage.getItem(`cache_${key}`);
      if (storedEntry) {
        const parsedEntry = JSON.parse(storedEntry);
        if (this.isCacheValid(parsedEntry)) {
          // Restore to memory cache
          this.cache.set(key, parsedEntry);
          this.metrics.cacheHitRate = (this.metrics.cacheHitRate + 1) / 2;
          return parsedEntry.data;
        } else {
          // Remove expired entry
          await AsyncStorage.removeItem(`cache_${key}`);
        }
      }

      this.metrics.cacheHitRate = (this.metrics.cacheHitRate * 0.9); // Decrease hit rate
      return null;
    } catch (error) {
      console.error('Error getting cached data:', error);
      return null;
    }
  }

  /**
   * Clear expired cache entries
   */
  async clearExpiredCache(): Promise<void> {
    try {
      const now = Date.now();
      const expiredKeys: string[] = [];

      // Clear memory cache
      for (const [key, entry] of this.cache.entries()) {
        if (!this.isCacheValid(entry)) {
          expiredKeys.push(key);
        }
      }

      expiredKeys.forEach(key => this.cache.delete(key));

      // Clear AsyncStorage
      const allKeys = await AsyncStorage.getAllKeys();
      const cacheKeys = allKeys.filter(key => key.startsWith('cache_'));
      
      for (const key of cacheKeys) {
        const storedEntry = await AsyncStorage.getItem(key);
        if (storedEntry) {
          const parsedEntry = JSON.parse(storedEntry);
          if (!this.isCacheValid(parsedEntry)) {
            await AsyncStorage.removeItem(key);
          }
        }
      }

      console.log(`Cleared ${expiredKeys.length} expired cache entries`);
    } catch (error) {
      console.error('Error clearing expired cache:', error);
    }
  }

  /**
   * Clear all cache
   */
  async clearAllCache(): Promise<void> {
    try {
      this.cache.clear();
      
      const allKeys = await AsyncStorage.getAllKeys();
      const cacheKeys = allKeys.filter(key => key.startsWith('cache_'));
      await AsyncStorage.multiRemove(cacheKeys);
      
      console.log('Cleared all cache');
    } catch (error) {
      console.error('Error clearing all cache:', error);
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): {
    memoryEntries: number;
    memorySize: number;
    hitRate: number;
    totalSize: number;
  } {
    let totalSize = 0;
    for (const entry of this.cache.values()) {
      totalSize += entry.size;
    }

    return {
      memoryEntries: this.cache.size,
      memorySize: totalSize,
      hitRate: this.metrics.cacheHitRate,
      totalSize: totalSize
    };
  }

  /**
   * Optimize list rendering
   */
  optimizeListRendering<T>(
    data: T[],
    keyExtractor: (item: T, index: number) => string,
    renderItem: (item: T, index: number) => any,
    options: {
      initialNumToRender?: number;
      maxToRenderPerBatch?: number;
      windowSize?: number;
      removeClippedSubviews?: boolean;
    } = {}
  ) {
    return {
      data,
      keyExtractor,
      renderItem,
      initialNumToRender: options.initialNumToRender || 10,
      maxToRenderPerBatch: options.maxToRenderPerBatch || 5,
      windowSize: options.windowSize || 10,
      removeClippedSubviews: options.removeClippedSubviews || true,
      getItemLayout: (data: any, index: number) => ({
        length: 100, // Estimated item height
        offset: 100 * index,
        index,
      }),
    };
  }

  /**
   * Debounce function calls
   */
  debounce<T extends (...args: any[]) => any>(
    func: T,
    wait: number
  ): (...args: Parameters<T>) => void {
    let timeout: NodeJS.Timeout;
    
    return (...args: Parameters<T>) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  }

  /**
   * Throttle function calls
   */
  throttle<T extends (...args: any[]) => any>(
    func: T,
    limit: number
  ): (...args: Parameters<T>) => void {
    let inThrottle: boolean;
    
    return (...args: Parameters<T>) => {
      if (!inThrottle) {
        func(...args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }

  /**
   * Measure performance
   */
  measurePerformance<T>(name: string, fn: () => T): T {
    const startTime = Date.now();
    const result = fn();
    const endTime = Date.now();
    
    console.log(`${name} took ${endTime - startTime}ms`);
    return result;
  }

  /**
   * Get performance metrics
   */
  getMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }

  /**
   * Reset metrics
   */
  resetMetrics(): void {
    this.metrics = {
      imageLoadTime: 0,
      dataFetchTime: 0,
      renderTime: 0,
      memoryUsage: 0,
      cacheHitRate: 0
    };
  }

  /**
   * Check if cache entry is valid
   */
  private isCacheValid(entry: { timestamp: number }): boolean {
    return Date.now() - entry.timestamp < this.config.maxAge;
  }

  /**
   * Calculate data size in bytes
   */
  private calculateSize(data: any): number {
    try {
      return JSON.stringify(data).length * 2; // Rough estimate
    } catch (error) {
      return 0;
    }
  }

  /**
   * Enforce cache size limit
   */
  private async enforceCacheSizeLimit(newEntrySize: number): Promise<void> {
    const stats = this.getCacheStats();
    const maxSizeBytes = this.config.maxSize * 1024 * 1024; // Convert MB to bytes
    
    if (stats.memorySize + newEntrySize > maxSizeBytes) {
      // Remove oldest entries until we have space
      const entries = Array.from(this.cache.entries())
        .sort((a, b) => a[1].timestamp - b[1].timestamp);
      
      let currentSize = stats.memorySize;
      for (const [key, entry] of entries) {
        if (currentSize + newEntrySize <= maxSizeBytes) break;
        
        this.cache.delete(key);
        currentSize -= entry.size;
      }
    }
  }
}

export default PerformanceService;
