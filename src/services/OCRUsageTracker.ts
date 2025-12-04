/**
 * OCR Usage Tracker
 * 
 * Monitors Google Vision API usage to stay within FREE tier (1,000/month)
 * 
 * Features:
 * - Track monthly usage
 * - Alert when approaching limit (900/1000)
 * - Block when limit exceeded
 * - Auto-reset on 1st of month
 * - Usage statistics
 * - Graceful degradation
 * 
 * Storage: AsyncStorage (persists across app restarts)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@ocr_usage_tracker';
const FREE_TIER_LIMIT = 1000; // Google Vision free tier
const WARNING_THRESHOLD = 900; // Warn at 90%
const CRITICAL_THRESHOLD = 950; // Critical at 95%

export interface UsageStats {
  month: string; // YYYY-MM format
  count: number;
  limit: number;
  remaining: number;
  percentage: number;
  lastUsed: Date | null;
  status: 'healthy' | 'warning' | 'critical' | 'exceeded';
}

export interface QuotaCheck {
  allowed: boolean;
  reason?: string;
  stats: UsageStats;
}

interface StoredUsage {
  month: string;
  count: number;
  lastUsed: string | null;
}

export class OCRUsageTracker {
  private static instance: OCRUsageTracker;
  private cachedStats: UsageStats | null = null;
  private lastAlertShown: string | null = null;

  static getInstance(): OCRUsageTracker {
    if (!OCRUsageTracker.instance) {
      OCRUsageTracker.instance = new OCRUsageTracker();
    }
    return OCRUsageTracker.instance;
  }

  /**
   * Get current month key (YYYY-MM)
   */
  private getCurrentMonth(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    return `${year}-${month}`;
  }

  /**
   * Load usage data from storage
   */
  private async loadUsage(): Promise<StoredUsage> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      
      if (stored) {
        const data: StoredUsage = JSON.parse(stored);
        
        // Check if we're in a new month
        const currentMonth = this.getCurrentMonth();
        if (data.month !== currentMonth) {
          console.log(`🔄 [OCR Tracker] New month detected - resetting quota`);
          return {
            month: currentMonth,
            count: 0,
            lastUsed: null,
          };
        }
        
        return data;
      }
      
      // No stored data - first time
      return {
        month: this.getCurrentMonth(),
        count: 0,
        lastUsed: null,
      };
      
    } catch (error) {
      console.error('❌ [OCR Tracker] Failed to load usage:', error);
      return {
        month: this.getCurrentMonth(),
        count: 0,
        lastUsed: null,
      };
    }
  }

  /**
   * Save usage data to storage
   */
  private async saveUsage(data: StoredUsage): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      this.cachedStats = null; // Invalidate cache
    } catch (error) {
      console.error('❌ [OCR Tracker] Failed to save usage:', error);
    }
  }

  /**
   * Check if user can make an OCR request
   */
  async canUseOCR(): Promise<QuotaCheck> {
    const usage = await this.loadUsage();
    const stats = this.calculateStats(usage);

    if (stats.status === 'exceeded') {
      return {
        allowed: false,
        reason: `Monthly limit reached (${usage.count}/${FREE_TIER_LIMIT}). Resets on 1st of next month.`,
        stats,
      };
    }

    return {
      allowed: true,
      stats,
    };
  }

  /**
   * Record OCR usage (increment counter)
   */
  async recordOCRUsage(): Promise<void> {
    const usage = await this.loadUsage();
    
    usage.count += 1;
    usage.lastUsed = new Date().toISOString();
    
    await this.saveUsage(usage);
    
    const stats = this.calculateStats(usage);
    console.log(`📊 [OCR Tracker] Usage: ${usage.count}/${FREE_TIER_LIMIT} (${stats.percentage}%)`);

    // Show alert if approaching limit
    await this.checkAndAlertUsage(stats);
  }

  /**
   * Get current usage statistics
   */
  async getUsageStats(): Promise<UsageStats> {
    // Return cached if available and recent
    if (this.cachedStats) {
      return this.cachedStats;
    }

    const usage = await this.loadUsage();
    const stats = this.calculateStats(usage);
    
    this.cachedStats = stats;
    return stats;
  }

  /**
   * Calculate statistics from stored usage
   */
  private calculateStats(usage: StoredUsage): UsageStats {
    const remaining = Math.max(0, FREE_TIER_LIMIT - usage.count);
    const percentage = Math.round((usage.count / FREE_TIER_LIMIT) * 100);

    let status: 'healthy' | 'warning' | 'critical' | 'exceeded' = 'healthy';
    
    if (usage.count >= FREE_TIER_LIMIT) {
      status = 'exceeded';
    } else if (usage.count >= CRITICAL_THRESHOLD) {
      status = 'critical';
    } else if (usage.count >= WARNING_THRESHOLD) {
      status = 'warning';
    }

    return {
      month: usage.month,
      count: usage.count,
      limit: FREE_TIER_LIMIT,
      remaining,
      percentage,
      lastUsed: usage.lastUsed ? new Date(usage.lastUsed) : null,
      status,
    };
  }

  /**
   * Check usage and show alerts if needed
   */
  private async checkAndAlertUsage(stats: UsageStats): Promise<void> {
    const currentMonth = this.getCurrentMonth();

    // Only show each alert once per month
    if (this.lastAlertShown === currentMonth) {
      return;
    }

    // Show different alerts based on usage
    if (stats.status === 'exceeded') {
      console.warn('🚨 [OCR Tracker] Monthly limit exceeded!');
      this.lastAlertShown = currentMonth;
    } else if (stats.status === 'critical') {
      console.warn(`⚠️ [OCR Tracker] Critical: ${stats.remaining} scans remaining`);
      this.lastAlertShown = currentMonth;
    } else if (stats.status === 'warning') {
      console.warn(`⚠️ [OCR Tracker] Warning: ${stats.remaining} scans remaining`);
    }
  }

  /**
   * Reset monthly quota (called automatically)
   */
  async resetMonthlyQuota(): Promise<void> {
    const currentMonth = this.getCurrentMonth();
    
    await this.saveUsage({
      month: currentMonth,
      count: 0,
      lastUsed: null,
    });

    this.lastAlertShown = null;
    console.log('✅ [OCR Tracker] Monthly quota reset');
  }

  /**
   * Manually reset (for testing only)
   */
  async manualReset(): Promise<void> {
    await this.resetMonthlyQuota();
    console.log('🔄 [OCR Tracker] Manual reset completed');
  }

  /**
   * Get status color for UI
   */
  getStatusColor(status: UsageStats['status']): string {
    switch (status) {
      case 'healthy': return '#10B981'; // Green
      case 'warning': return '#F59E0B'; // Orange
      case 'critical': return '#EF4444'; // Red
      case 'exceeded': return '#991B1B'; // Dark red
    }
  }

  /**
   * Get status message for UI
   */
  getStatusMessage(stats: UsageStats): string {
    switch (stats.status) {
      case 'healthy':
        return `${stats.remaining} scans remaining this month`;
      case 'warning':
        return `⚠️ Only ${stats.remaining} scans left - approaching limit`;
      case 'critical':
        return `🚨 Critical: Only ${stats.remaining} scans left!`;
      case 'exceeded':
        return `❌ Monthly limit reached. Resets ${this.getNextResetDate()}`;
    }
  }

  /**
   * Get next reset date
   */
  private getNextResetDate(): string {
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return nextMonth.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  /**
   * Check if should show usage warning to user
   */
  async shouldShowWarning(): Promise<{ show: boolean; message?: string }> {
    const stats = await this.getUsageStats();

    if (stats.status === 'critical' || stats.status === 'exceeded') {
      return {
        show: true,
        message: this.getStatusMessage(stats),
      };
    }

    return { show: false };
  }

  /**
   * Get formatted usage for display
   */
  async getFormattedUsage(): Promise<string> {
    const stats = await this.getUsageStats();
    return `${stats.count} / ${stats.limit} (${stats.percentage}%)`;
  }
}

export default OCRUsageTracker;

