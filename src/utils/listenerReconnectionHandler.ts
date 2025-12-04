/**
 * Listener Reconnection Handler
 * 
 * Handles Firestore listener reconnection and connection drops.
 * Provides automatic reconnection with exponential backoff.
 * 
 * @module utils/listenerReconnectionHandler
 */

import { Unsubscribe, onSnapshot, Query, DocumentData } from 'firebase/firestore';
import { devConsole } from './consoleCleanup';
import { networkStatusManager } from './networkStatus';

export interface ReconnectionOptions {
  maxRetries?: number;
  initialDelay?: number;
  maxDelay?: number;
  onReconnect?: () => void;
  onError?: (error: Error) => void;
}

const DEFAULT_OPTIONS: Required<ReconnectionOptions> = {
  maxRetries: 5,
  initialDelay: 1000, // 1 second
  maxDelay: 30000, // 30 seconds
  onReconnect: () => {},
  onError: () => {},
};

/**
 * Create a resilient Firestore listener with automatic reconnection
 * 
 * @param query - Firestore query to listen to
 * @param onNext - Callback for data updates
 * @param onError - Callback for errors
 * @param options - Reconnection options
 * @returns Unsubscribe function
 */
export function createResilientListener<T = DocumentData>(
  query: Query<T>,
  onNext: (data: T[]) => void,
  onError?: (error: Error) => void,
  options: ReconnectionOptions = {}
): Unsubscribe {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let retryCount = 0;
  let unsubscribe: Unsubscribe | null = null;
  let isActive = true;

  const setupListener = (): Unsubscribe => {
    return onSnapshot(
      query,
      (snapshot) => {
        // Success - reset retry count
        retryCount = 0;
        
        // Check if this is a reconnection (metadata.fromCache indicates offline data)
        if (snapshot.metadata.fromCache) {
          devConsole.log('📡 Listener: Using cached data (offline)');
        } else {
          devConsole.log('📡 Listener: Connected, received fresh data');
          if (retryCount > 0) {
            opts.onReconnect();
          }
        }

        // Process data
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T));
        onNext(data);
      },
      (error) => {
        devConsole.error('❌ Listener: Error occurred:', error);

        if (onError) {
          onError(error);
        }
        opts.onError(error);

        // Check if we should retry
        if (!isActive) {
          return; // Listener was unsubscribed, don't retry
        }

        // Check network status
        networkStatusManager.isOnline().then((isOnline) => {
          if (!isOnline) {
            devConsole.log('📴 Listener: Offline, will retry when online');
            // Wait for network to come back
            const networkUnsub = networkStatusManager.subscribe((status) => {
              if (status.isConnected && isActive) {
                networkUnsub();
                retryConnection();
              }
            });
            return;
          }

          // Retry connection
          retryConnection();
        });
      }
    );
  };

  const retryConnection = () => {
    if (!isActive || retryCount >= opts.maxRetries) {
      if (retryCount >= opts.maxRetries) {
        devConsole.error(`❌ Listener: Max retries (${opts.maxRetries}) reached. Giving up.`);
      }
      return;
    }

    retryCount++;
    const delay = Math.min(
      opts.initialDelay * Math.pow(2, retryCount - 1),
      opts.maxDelay
    );

    devConsole.log(
      `🔄 Listener: Retrying connection (attempt ${retryCount}/${opts.maxRetries}) in ${delay}ms`
    );

    setTimeout(() => {
      if (!isActive) {
        return;
      }

      // Unsubscribe old listener
      if (unsubscribe) {
        unsubscribe();
      }

      // Setup new listener
      unsubscribe = setupListener();
    }, delay);
  };

  // Initial setup
  unsubscribe = setupListener();

  // Return unsubscribe function
  return () => {
    isActive = false;
    if (unsubscribe) {
      unsubscribe();
    }
  };
}

/**
 * Monitor listener health
 */
export class ListenerHealthMonitor {
  private static instance: ListenerHealthMonitor;
  private listeners: Map<string, { lastUpdate: Date; errorCount: number }> = new Map();

  private constructor() {}

  public static getInstance(): ListenerHealthMonitor {
    if (!ListenerHealthMonitor.instance) {
      ListenerHealthMonitor.instance = new ListenerHealthMonitor();
    }
    return ListenerHealthMonitor.instance;
  }

  /**
   * Register a listener for health monitoring
   */
  public register(key: string): void {
    this.listeners.set(key, {
      lastUpdate: new Date(),
      errorCount: 0,
    });
  }

  /**
   * Record a successful update
   */
  public recordUpdate(key: string): void {
    const listener = this.listeners.get(key);
    if (listener) {
      listener.lastUpdate = new Date();
      listener.errorCount = 0; // Reset error count on success
    }
  }

  /**
   * Record an error
   */
  public recordError(key: string): void {
    const listener = this.listeners.get(key);
    if (listener) {
      listener.errorCount++;
    }
  }

  /**
   * Check if listener is healthy
   */
  public isHealthy(key: string, maxStalenessMs = 60000): boolean {
    const listener = this.listeners.get(key);
    if (!listener) {
      return false;
    }

    const staleness = Date.now() - listener.lastUpdate.getTime();
    return staleness < maxStalenessMs && listener.errorCount < 5;
  }

  /**
   * Get listener health status
   */
  public getHealthStatus(key: string): {
    healthy: boolean;
    lastUpdate: Date | null;
    errorCount: number;
    stalenessMs: number;
  } {
    const listener = this.listeners.get(key);
    if (!listener) {
      return {
        healthy: false,
        lastUpdate: null,
        errorCount: 0,
        stalenessMs: Infinity,
      };
    }

    const staleness = Date.now() - listener.lastUpdate.getTime();
    return {
      healthy: this.isHealthy(key),
      lastUpdate: listener.lastUpdate,
      errorCount: listener.errorCount,
      stalenessMs: staleness,
    };
  }

  /**
   * Get all listener health statuses
   */
  public getAllHealthStatuses(): Record<string, ReturnType<typeof this.getHealthStatus>> {
    const statuses: Record<string, ReturnType<typeof this.getHealthStatus>> = {};
    for (const key of this.listeners.keys()) {
      statuses[key] = this.getHealthStatus(key);
    }
    return statuses;
  }

  /**
   * Unregister a listener
   */
  public unregister(key: string): void {
    this.listeners.delete(key);
  }
}

export const listenerHealthMonitor = ListenerHealthMonitor.getInstance();

