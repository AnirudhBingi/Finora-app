/**
 * ✅ Unified Subscription Manager
 * 
 * Simplifies store coordination by providing a centralized way to manage
 * subscriptions across multiple stores with proper cleanup.
 * 
 * Features:
 * - Unified subscription management
 * - Automatic cleanup tracking
 * - Memory leak prevention
 * - Better debugging
 * 
 * @module managers/SubscriptionManager
 * @version 1.0.0
 */

type UnsubscribeFunction = () => void;
type SubscriptionCallback = () => void;

interface SubscriptionConfig {
  name: string;
  unsubscribe: UnsubscribeFunction;
  onCleanup?: () => void;
}

interface SubscriptionGroup {
  name: string;
  subscriptions: Map<string, SubscriptionConfig>;
  isActive: boolean;
}

/**
 * Unified Subscription Manager
 * 
 * Manages all store subscriptions in one place with proper tracking and cleanup.
 */
class SubscriptionManager {
  private groups: Map<string, SubscriptionGroup> = new Map();
  private globalSubscriptions: Map<string, SubscriptionConfig> = new Map();
  private isDebugMode: boolean = false;

  /**
   * Enable debug logging
   */
  setDebugMode(enabled: boolean): void {
    this.isDebugMode = enabled;
  }

  /**
   * Create or get a subscription group
   */
  getGroup(groupName: string): SubscriptionGroup {
    if (!this.groups.has(groupName)) {
      this.groups.set(groupName, {
        name: groupName,
        subscriptions: new Map(),
        isActive: true,
      });
      this.log(`📦 Created subscription group: ${groupName}`);
    }
    return this.groups.get(groupName)!;
  }

  /**
   * Add a subscription to a group
   */
  addToGroup(
    groupName: string,
    subscriptionId: string,
    unsubscribe: UnsubscribeFunction,
    onCleanup?: () => void
  ): void {
    const group = this.getGroup(groupName);
    
    // Only remove and re-add if subscription doesn't exist or unsubscribe function changed
    const existing = group.subscriptions.get(subscriptionId);
    if (existing) {
      // If it's the same unsubscribe function, skip (idempotent)
      if (existing.unsubscribe === unsubscribe) {
        return;
      }
      // Otherwise, remove the old one
      this.removeFromGroup(groupName, subscriptionId);
    }

    group.subscriptions.set(subscriptionId, {
      name: subscriptionId,
      unsubscribe,
      onCleanup,
    });

    this.log(`➕ Added subscription ${subscriptionId} to group ${groupName}`);
  }

  /**
   * Remove a subscription from a group
   */
  removeFromGroup(groupName: string, subscriptionId: string): void {
    const group = this.groups.get(groupName);
    if (!group) {
      this.log(`⚠️ Group ${groupName} not found`);
      return;
    }

    const subscription = group.subscriptions.get(subscriptionId);
    if (subscription) {
      try {
        subscription.unsubscribe();
        if (subscription.onCleanup) {
          subscription.onCleanup();
        }
      } catch (error) {
        this.log(`❌ Error cleaning up subscription ${subscriptionId}:`, error);
      }
      group.subscriptions.delete(subscriptionId);
      this.log(`➖ Removed subscription ${subscriptionId} from group ${groupName}`);
    }
  }

  /**
   * Clean up all subscriptions in a group
   */
  cleanupGroup(groupName: string): void {
    const group = this.groups.get(groupName);
    if (!group) {
      this.log(`⚠️ Group ${groupName} not found for cleanup`);
      return;
    }

    this.log(`🧹 Cleaning up group: ${groupName} (${group.subscriptions.size} subscriptions)`);
    
    // Clean up all subscriptions
    group.subscriptions.forEach((subscription, id) => {
      try {
        subscription.unsubscribe();
        if (subscription.onCleanup) {
          subscription.onCleanup();
        }
      } catch (error) {
        this.log(`❌ Error cleaning up subscription ${id}:`, error);
      }
    });

    group.subscriptions.clear();
    group.isActive = false;
    this.groups.delete(groupName);
  }

  /**
   * Add a global subscription (not tied to a group)
   */
  addGlobal(subscriptionId: string, unsubscribe: UnsubscribeFunction, onCleanup?: () => void): void {
    // Clean up existing if present
    if (this.globalSubscriptions.has(subscriptionId)) {
      this.removeGlobal(subscriptionId);
    }

    this.globalSubscriptions.set(subscriptionId, {
      name: subscriptionId,
      unsubscribe,
      onCleanup,
    });

    this.log(`➕ Added global subscription: ${subscriptionId}`);
  }

  /**
   * Remove a global subscription
   */
  removeGlobal(subscriptionId: string): void {
    const subscription = this.globalSubscriptions.get(subscriptionId);
    if (subscription) {
      try {
        subscription.unsubscribe();
        if (subscription.onCleanup) {
          subscription.onCleanup();
        }
      } catch (error) {
        this.log(`❌ Error cleaning up global subscription ${subscriptionId}:`, error);
      }
      this.globalSubscriptions.delete(subscriptionId);
      this.log(`➖ Removed global subscription: ${subscriptionId}`);
    }
  }

  /**
   * Clean up all subscriptions (groups + global)
   */
  cleanupAll(): void {
    this.log(`🧹 Cleaning up all subscriptions (${this.groups.size} groups, ${this.globalSubscriptions.size} global)`);
    
    // Clean up all groups
    this.groups.forEach((group, groupName) => {
      this.cleanupGroup(groupName);
    });

    // Clean up all global subscriptions
    this.globalSubscriptions.forEach((subscription, id) => {
      try {
        subscription.unsubscribe();
        if (subscription.onCleanup) {
          subscription.onCleanup();
        }
      } catch (error) {
        this.log(`❌ Error cleaning up global subscription ${id}:`, error);
      }
    });

    this.globalSubscriptions.clear();
    this.log(`✅ All subscriptions cleaned up`);
  }

  /**
   * Get subscription stats for debugging
   */
  getStats(): {
    groups: number;
    totalSubscriptions: number;
    globalSubscriptions: number;
    groupDetails: Array<{ name: string; count: number; active: boolean }>;
  } {
    let totalSubscriptions = 0;
    const groupDetails: Array<{ name: string; count: number; active: boolean }> = [];

    this.groups.forEach((group) => {
      const count = group.subscriptions.size;
      totalSubscriptions += count;
      groupDetails.push({
        name: group.name,
        count,
        active: group.isActive,
      });
    });

    return {
      groups: this.groups.size,
      totalSubscriptions,
      globalSubscriptions: this.globalSubscriptions.size,
      groupDetails,
    };
  }

  /**
   * Log debug messages
   */
  private log(...args: any[]): void {
    if (this.isDebugMode) {
      console.log('[SubscriptionManager]', ...args);
    }
  }
}

// Singleton instance
let instance: SubscriptionManager | null = null;

/**
 * Get the singleton SubscriptionManager instance
 */
export function getSubscriptionManager(): SubscriptionManager {
  if (!instance) {
    instance = new SubscriptionManager();
    // Enable debug mode in development
    if (__DEV__) {
      instance.setDebugMode(true);
    }
  }
  return instance;
}

/**
 * Reset the singleton (for testing)
 */
export function resetSubscriptionManager(): void {
  if (instance) {
    instance.cleanupAll();
    instance = null;
  }
}

// Export types
export type { SubscriptionConfig, SubscriptionGroup, UnsubscribeFunction };

// Default export
export default getSubscriptionManager();

