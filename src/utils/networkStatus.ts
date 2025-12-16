/**
 * Network Status Utility
 * 
 * Monitors network connectivity and provides network status information.
 * Uses @react-native-community/netinfo for network detection.
 * 
 * @module utils/networkStatus
 */

import React from 'react';
import NetInfo, { NetInfoState, NetInfoStateType } from '@react-native-community/netinfo';
import { devConsole } from './consoleCleanup';

export interface NetworkStatus {
  isConnected: boolean;
  isInternetReachable: boolean | null;
  type: NetInfoStateType;
  details: NetInfoState['details'] | null;
}

type NetworkStatusListener = (status: NetworkStatus) => void;

class NetworkStatusManager {
  private static instance: NetworkStatusManager;
  private currentStatus: NetworkStatus | null = null;
  private listeners: Set<NetworkStatusListener> = new Set();
  private unsubscribe: (() => void) | null = null;

  private constructor() {
    this.initialize();
  }

  public static getInstance(): NetworkStatusManager {
    if (!NetworkStatusManager.instance) {
      NetworkStatusManager.instance = new NetworkStatusManager();
    }
    return NetworkStatusManager.instance;
  }

  private initialize(): void {
    // Get initial status
    NetInfo.fetch().then((state) => {
      this.updateStatus(state);
    });

    // Subscribe to network state changes
    this.unsubscribe = NetInfo.addEventListener((state) => {
      this.updateStatus(state);
    });
  }

  private updateStatus(state: NetInfoState): void {
    const newStatus: NetworkStatus = {
      isConnected: state.isConnected ?? false,
      isInternetReachable: state.isInternetReachable ?? null,
      type: state.type,
      details: state.details,
    };

    const statusChanged = 
      !this.currentStatus ||
      this.currentStatus.isConnected !== newStatus.isConnected ||
      this.currentStatus.isInternetReachable !== newStatus.isInternetReachable;

    this.currentStatus = newStatus;

    if (statusChanged) {
      devConsole.log(
        `🌐 Network Status: ${newStatus.isConnected ? 'ONLINE' : 'OFFLINE'}`,
        {
          type: newStatus.type,
          isInternetReachable: newStatus.isInternetReachable,
        }
      );

      // Notify all listeners
      this.listeners.forEach((listener) => {
        try {
          listener(newStatus);
        } catch (error) {
          devConsole.error('❌ Network Status: Listener error:', error);
        }
      });
    }
  }

  /**
   * Get current network status
   */
  public async getStatus(): Promise<NetworkStatus> {
    if (this.currentStatus) {
      return this.currentStatus;
    }

    const state = await NetInfo.fetch();
    this.updateStatus(state);
    return this.currentStatus!;
  }

  /**
   * Check if currently online
   */
  public async isOnline(): Promise<boolean> {
    const status = await this.getStatus();
    return status.isConnected && (status.isInternetReachable ?? true);
  }

  /**
   * Subscribe to network status changes
   */
  public subscribe(listener: NetworkStatusListener): () => void {
    this.listeners.add(listener);

    // Immediately call with current status if available
    if (this.currentStatus) {
      try {
        listener(this.currentStatus);
      } catch (error) {
        devConsole.error('❌ Network Status: Initial listener call error:', error);
      }
    }

    // Return unsubscribe function
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Cleanup
   */
  public cleanup(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    this.listeners.clear();
  }
}

export const networkStatusManager = NetworkStatusManager.getInstance();

/**
 * React Hook for network status
 * 
 * @example
 * ```tsx
 * const { isOnline, status } = useNetworkStatus();
 * 
 * if (!isOnline) {
 *   return <OfflineIndicator />;
 * }
 * ```
 */
export function useNetworkStatus(): {
  isOnline: boolean;
  status: NetworkStatus | null;
} {
  const [status, setStatus] = React.useState<NetworkStatus | null>(null);

  React.useEffect(() => {
    const unsubscribe = networkStatusManager.subscribe((newStatus) => {
      setStatus(newStatus);
    });

    // Get initial status
    networkStatusManager.getStatus().then(setStatus);

    return unsubscribe;
  }, []);

  return {
    isOnline: (status?.isConnected && (status.isInternetReachable ?? true)) ?? false,
    status,
  };
}

