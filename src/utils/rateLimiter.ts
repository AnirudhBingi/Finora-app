/**
 * Rate Limiter
 * 
 * Prevents abuse of authentication endpoints by limiting requests per time window.
 * Uses in-memory storage (for mobile app, this is sufficient).
 * 
 * @module utils/rateLimiter
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { devConsole } from './consoleCleanup';

export interface RateLimitConfig {
  /** Maximum number of requests allowed */
  maxRequests: number;
  /** Time window in milliseconds */
  windowMs: number;
  /** Storage key prefix */
  keyPrefix?: string;
}

const DEFAULT_CONFIG: Required<RateLimitConfig> = {
  maxRequests: 5,
  windowMs: 15 * 60 * 1000, // 15 minutes
  keyPrefix: 'rateLimit',
};

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

class RateLimiter {
  private config: Required<RateLimitConfig>;
  private memoryCache: Map<string, RateLimitRecord> = new Map();

  constructor(config: RateLimitConfig) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Check if request is allowed
   */
  async isAllowed(identifier: string): Promise<boolean> {
    const key = `${this.config.keyPrefix}:${identifier}`;
    const now = Date.now();
    
    // Check memory cache first
    const cached = this.memoryCache.get(key);
    if (cached && cached.resetTime > now) {
      if (cached.count >= this.config.maxRequests) {
        devConsole.warn(`⚠️ Rate Limiter: Rate limit exceeded for ${identifier}`);
        return false;
      }
      cached.count++;
      return true;
    }

    // Check AsyncStorage
    try {
      const stored = await AsyncStorage.getItem(key);
      if (stored) {
        const record: RateLimitRecord = JSON.parse(stored);
        if (record.resetTime > now) {
          if (record.count >= this.config.maxRequests) {
            devConsole.warn(`⚠️ Rate Limiter: Rate limit exceeded for ${identifier}`);
            // Update memory cache
            this.memoryCache.set(key, record);
            return false;
          }
          record.count++;
          // Update both memory and storage
          this.memoryCache.set(key, record);
          await AsyncStorage.setItem(key, JSON.stringify(record));
          return true;
        }
      }
    } catch (error) {
      devConsole.warn('⚠️ Rate Limiter: Failed to read from storage:', error);
    }

    // Create new record
    const newRecord: RateLimitRecord = {
      count: 1,
      resetTime: now + this.config.windowMs,
    };
    
    this.memoryCache.set(key, newRecord);
    try {
      await AsyncStorage.setItem(key, JSON.stringify(newRecord));
    } catch (error) {
      devConsole.warn('⚠️ Rate Limiter: Failed to write to storage:', error);
    }
    
    return true;
  }

  /**
   * Get remaining requests
   */
  async getRemaining(identifier: string): Promise<number> {
    const key = `${this.config.keyPrefix}:${identifier}`;
    const now = Date.now();
    
    // Check memory cache
    const cached = this.memoryCache.get(key);
    if (cached && cached.resetTime > now) {
      return Math.max(0, this.config.maxRequests - cached.count);
    }

    // Check AsyncStorage
    try {
      const stored = await AsyncStorage.getItem(key);
      if (stored) {
        const record: RateLimitRecord = JSON.parse(stored);
        if (record.resetTime > now) {
          return Math.max(0, this.config.maxRequests - record.count);
        }
      }
    } catch (error) {
      devConsole.warn('⚠️ Rate Limiter: Failed to read from storage:', error);
    }

    return this.config.maxRequests;
  }

  /**
   * Get reset time
   */
  async getResetTime(identifier: string): Promise<number | null> {
    const key = `${this.config.keyPrefix}:${identifier}`;
    const now = Date.now();
    
    // Check memory cache
    const cached = this.memoryCache.get(key);
    if (cached && cached.resetTime > now) {
      return cached.resetTime;
    }

    // Check AsyncStorage
    try {
      const stored = await AsyncStorage.getItem(key);
      if (stored) {
        const record: RateLimitRecord = JSON.parse(stored);
        if (record.resetTime > now) {
          return record.resetTime;
        }
      }
    } catch (error) {
      devConsole.warn('⚠️ Rate Limiter: Failed to read from storage:', error);
    }

    return null;
  }

  /**
   * Reset rate limit for identifier
   */
  async reset(identifier: string): Promise<void> {
    const key = `${this.config.keyPrefix}:${identifier}`;
    this.memoryCache.delete(key);
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      devConsole.warn('⚠️ Rate Limiter: Failed to remove from storage:', error);
    }
  }

  /**
   * Clear all rate limits (use with caution)
   */
  async clearAll(): Promise<void> {
    this.memoryCache.clear();
    try {
      const keys = await AsyncStorage.getAllKeys();
      const rateLimitKeys = keys.filter(key => key.startsWith(this.config.keyPrefix));
      await AsyncStorage.multiRemove(rateLimitKeys);
    } catch (error) {
      devConsole.warn('⚠️ Rate Limiter: Failed to clear all:', error);
    }
  }
}

// Pre-configured rate limiters for common use cases
export const authRateLimiter = new RateLimiter({
  maxRequests: 5, // 5 attempts
  windowMs: 15 * 60 * 1000, // 15 minutes
  keyPrefix: 'rateLimit:auth',
});

export const passwordResetRateLimiter = new RateLimiter({
  maxRequests: 3, // 3 attempts
  windowMs: 60 * 60 * 1000, // 1 hour
  keyPrefix: 'rateLimit:passwordReset',
});

export const signupRateLimiter = new RateLimiter({
  maxRequests: 3, // 3 attempts
  windowMs: 60 * 60 * 1000, // 1 hour
  keyPrefix: 'rateLimit:signup',
});

export default RateLimiter;

