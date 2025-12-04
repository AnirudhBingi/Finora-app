/**
 * Subscription Coordinator Utility
 * 
 * Coordinates subscriptions across multiple specialized stores without creating
 * permanent store-to-store subscriptions (which cause memory leaks).
 * 
 * This replaces the coordinator store pattern with a lightweight utility.
 * 
 * @module subscriptionCoordinator
 */

// ✅ Lazy-loaded: All store imports to reduce initial bundle (962 modules)
import { getSubscriptionManager } from '../state/managers/SubscriptionManager';
import { devConsole } from './consoleCleanup';

const subscriptionManager = getSubscriptionManager();
const SUBSCRIPTION_GROUP = 'core-data';

let isCoreSubscribed = false;
let currentSubscribedUserId: string | null = null;
let currentCleanup: (() => void) | null = null;
let currentSubscriptionPromise: Promise<() => void> | null = null;

/**
 * Subscribe to all core data streams (cache-first)
 * 
 * @param userId - User ID to subscribe for
 * @returns Cleanup function to unsubscribe all listeners
 */
export async function subscribeCoreData(userId: string): Promise<() => void> {
  try {
    // Idempotent guard: avoid churn when called repeatedly for same user
    if (isCoreSubscribed && currentSubscribedUserId === userId) {
      return currentCleanup || (() => {});
    }
    if (currentSubscriptionPromise && currentSubscribedUserId === userId) {
      return currentSubscriptionPromise;
    }
    devConsole.log('🚀 [subscriptionCoordinator] Subscribing to core data for user:', userId);
    
    // Only clean up if switching users
    if (currentSubscribedUserId && currentSubscribedUserId !== userId) {
      subscriptionManager.cleanupGroup(SUBSCRIPTION_GROUP);
    }
    
    currentSubscribedUserId = userId;
    currentSubscriptionPromise = (async () => {
      // ✅ Lazy-load stores only when needed (reduces initial bundle by ~962 modules)
      const [
        { useSharedExpenseStore },
        { useGroupStore },
        { usePersonalFinanceStore },
        { useTransactionStore }
      ] = await Promise.all([
        import('../state/stores/useSharedExpenseStore'),
        import('../state/stores/useGroupStore'),
        import('../state/stores/usePersonalFinanceStore'),
        import('../state/stores/useTransactionStore')
      ]);
      
      // Get store instances
      const sharedExpenseStore = useSharedExpenseStore.getState();
      const groupStore = useGroupStore.getState();
      const personalFinanceStore = usePersonalFinanceStore.getState();
      const transactionStore = useTransactionStore.getState();

      // Subscribe to shared expenses
      const unsubExpenses = sharedExpenseStore.subscribeToExpenses(userId);
      const unsubSettlements = sharedExpenseStore.subscribeToSettlements(userId);
      subscriptionManager.addToGroup(SUBSCRIPTION_GROUP, 'expenses', unsubExpenses);
      subscriptionManager.addToGroup(SUBSCRIPTION_GROUP, 'settlements', unsubSettlements);

      // Subscribe to groups (cache-first, async)
      const unsubGroups = await groupStore.subscribeToGroups(userId);
      subscriptionManager.addToGroup(SUBSCRIPTION_GROUP, 'groups', unsubGroups);

      // Subscribe to personal finance (cache-first, async)
      const unsubPersonalExpenses = await personalFinanceStore.subscribeToPersonalExpenses(userId);
      const unsubBudgets = await personalFinanceStore.subscribeToBudgets(userId);
      const unsubGoals = await personalFinanceStore.subscribeToGoals(userId);
      subscriptionManager.addToGroup(SUBSCRIPTION_GROUP, 'personal-expenses', unsubPersonalExpenses);
      subscriptionManager.addToGroup(SUBSCRIPTION_GROUP, 'budgets', unsubBudgets);
      subscriptionManager.addToGroup(SUBSCRIPTION_GROUP, 'goals', unsubGoals);

      // Subscribe to transactions
      const unsubTransactions = transactionStore.subscribeToTransactions(userId);
      subscriptionManager.addToGroup(SUBSCRIPTION_GROUP, 'transactions', unsubTransactions);

      // Note: Chores and Community are intentionally not preloaded here.
      // Each screen triggers lightweight one-shot loads on focus.

      const stats = subscriptionManager.getStats();
      devConsole.log(`✅ [subscriptionCoordinator] Subscribed to ${stats.totalSubscriptions} data streams`);
      isCoreSubscribed = true;
      
      // Return cleanup function
      const cleanup = () => {
        unsubscribeCoreData();
      };
      currentCleanup = cleanup;
      currentSubscriptionPromise = null;
      return cleanup;
    })();
    
    return currentSubscriptionPromise;
  } catch (error) {
    devConsole.warn("⚠️ Failed to subscribe core data:", error);
    currentSubscriptionPromise = null;
    isCoreSubscribed = false;
    currentSubscribedUserId = null;
    return () => {}; // Return no-op cleanup function
  }
}

/**
 * Unsubscribe from all core data streams
 */
export function unsubscribeCoreData(): void {
  devConsole.log('🧹 [subscriptionCoordinator] Unsubscribing from core data');
  subscriptionManager.cleanupGroup(SUBSCRIPTION_GROUP);
  isCoreSubscribed = false;
  currentSubscribedUserId = null;
  currentCleanup = null;
}

/**
 * Cleanup all subscriptions (force cleanup)
 */
export function cleanupAllSubscriptions(): void {
  devConsole.log('🧹 [subscriptionCoordinator] Cleaning up all subscriptions');
  subscriptionManager.cleanupGroup(SUBSCRIPTION_GROUP);
  const { listenerManager } = require('../state/managers/ListenerManager');
  listenerManager.deactivateAll();
}

/**
 * Reconcile local data with Firebase
 * 
 * Note: With real-time listeners, this is largely unnecessary,
 * but kept for backward compatibility.
 */
export async function reconcileLocalData(userId: string): Promise<void> {
  devConsole.log('🔄 [subscriptionCoordinator] Reconciliation handled by real-time sync');
  // With real-time sync via specialized stores, reconciliation is handled automatically
}

