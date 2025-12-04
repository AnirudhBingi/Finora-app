/**
 * Offline Queue Utility
 * 
 * Queues write operations when offline and syncs them when online.
 * Uses AsyncStorage for persistence across app restarts.
 * 
 * @module utils/offlineQueue
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { networkStatusManager } from './networkStatus';
import { devConsole } from './consoleCleanup';

export interface QueuedOperation {
  id: string;
  type: 'create' | 'update' | 'delete';
  collection: string;
  documentId?: string;
  data: any;
  timestamp: number;
  retries: number;
  error?: string;
}

const QUEUE_STORAGE_KEY = '@offline_queue';
const MAX_RETRIES = 3;
const MAX_QUEUE_SIZE = 100;

class OfflineQueue {
  private static instance: OfflineQueue;
  private queue: QueuedOperation[] = [];
  private isProcessing = false;
  private syncListeners: Set<() => void> = new Set();
  private networkUnsubscribe: (() => void) | null = null;

  private constructor() {
    this.initialize();
  }

  public static getInstance(): OfflineQueue {
    if (!OfflineQueue.instance) {
      OfflineQueue.instance = new OfflineQueue();
    }
    return OfflineQueue.instance;
  }

  private async initialize(): Promise<void> {
    // Load queue from storage
    await this.loadQueue();

    // Subscribe to network status changes
    this.networkUnsubscribe = networkStatusManager.subscribe(async (status) => {
      if (status.isConnected && (status.isInternetReachable ?? true)) {
        devConsole.log('🌐 Network online, processing offline queue...');
        await this.processQueue();
      }
    });

    // Process queue if already online
    const isOnline = await networkStatusManager.isOnline();
    if (isOnline) {
      await this.processQueue();
    }
  }

  /**
   * Load queue from AsyncStorage
   */
  private async loadQueue(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
      if (stored) {
        this.queue = JSON.parse(stored);
        devConsole.log(`📦 Loaded ${this.queue.length} queued operations from storage`);
      }
    } catch (error) {
      devConsole.warn('⚠️ Offline Queue: Failed to load queue:', error);
      this.queue = [];
    }
  }

  /**
   * Save queue to AsyncStorage
   */
  private async saveQueue(): Promise<void> {
    try {
      await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(this.queue));
    } catch (error) {
      devConsole.warn('⚠️ Offline Queue: Failed to save queue:', error);
    }
  }

  /**
   * Add operation to queue
   */
  public async enqueue(
    type: QueuedOperation['type'],
    collection: string,
    data: any,
    documentId?: string
  ): Promise<string> {
    const operation: QueuedOperation = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      collection,
      documentId,
      data,
      timestamp: Date.now(),
      retries: 0,
    };

    // Check queue size
    if (this.queue.length >= MAX_QUEUE_SIZE) {
      // Remove oldest operation
      this.queue.shift();
      devConsole.warn('⚠️ Offline Queue: Queue full, removed oldest operation');
    }

    this.queue.push(operation);
    await this.saveQueue();

    devConsole.log(`📝 Offline Queue: Enqueued ${type} operation for ${collection}`, {
      id: operation.id,
      queueSize: this.queue.length,
    });

    // Try to process immediately if online
    const isOnline = await networkStatusManager.isOnline();
    if (isOnline) {
      await this.processQueue();
    }

    return operation.id;
  }

  /**
   * Process queued operations
   */
  public async processQueue(): Promise<void> {
    if (this.isProcessing) {
      devConsole.log('⏳ Offline Queue: Already processing, skipping...');
      return;
    }

    const isOnline = await networkStatusManager.isOnline();
    if (!isOnline) {
      devConsole.log('📴 Offline Queue: Still offline, cannot process queue');
      return;
    }

    if (this.queue.length === 0) {
      return;
    }

    this.isProcessing = true;
    devConsole.log(`🔄 Offline Queue: Processing ${this.queue.length} operations...`);

    const operationsToProcess = [...this.queue];
    const successful: string[] = [];
    const failed: QueuedOperation[] = [];

    for (const operation of operationsToProcess) {
      try {
        await this.executeOperation(operation);
        successful.push(operation.id);
        devConsole.log(`✅ Offline Queue: Processed operation ${operation.id}`);
      } catch (error) {
        operation.retries++;
        operation.error = error instanceof Error ? error.message : String(error);

        if (operation.retries >= MAX_RETRIES) {
          failed.push(operation);
          devConsole.error(`❌ Offline Queue: Operation ${operation.id} failed after ${MAX_RETRIES} retries`);
        } else {
          // Keep in queue for retry
          devConsole.warn(`⚠️ Offline Queue: Operation ${operation.id} failed, will retry (${operation.retries}/${MAX_RETRIES})`);
        }
      }
    }

    // Remove successful operations
    this.queue = this.queue.filter((op) => !successful.includes(op.id));

    // Remove operations that exceeded max retries
    const failedIds = failed.map((op) => op.id);
    this.queue = this.queue.filter((op) => !failedIds.includes(op.id));

    await this.saveQueue();

    this.isProcessing = false;

    if (successful.length > 0 || failed.length > 0) {
      devConsole.log(
        `📊 Offline Queue: Processed ${successful.length} successful, ${failed.length} failed`
      );

      // Notify listeners
      this.syncListeners.forEach((listener) => {
        try {
          listener();
        } catch (error) {
          devConsole.error('❌ Offline Queue: Sync listener error:', error);
        }
      });
    }
  }

  /**
   * Execute a queued operation
   */
  private async executeOperation(operation: QueuedOperation): Promise<void> {
    // This is a placeholder - actual implementation will depend on the service layer
    // The service layer should provide a way to execute operations
    // For now, we'll throw an error to indicate this needs to be implemented
    
    // TODO: Integrate with actual service layer
    // Example:
    // const service = getServiceForCollection(operation.collection);
    // switch (operation.type) {
    //   case 'create':
    //     await service.create(operation.data);
    //     break;
    //   case 'update':
    //     await service.update(operation.documentId!, operation.data);
    //     break;
    //   case 'delete':
    //     await service.delete(operation.documentId!);
    //     break;
    // }

    throw new Error(
      `Offline queue execution not yet implemented for collection: ${operation.collection}`
    );
  }

  /**
   * Get current queue
   */
  public getQueue(): QueuedOperation[] {
    return [...this.queue];
  }

  /**
   * Get queue size
   */
  public getQueueSize(): number {
    return this.queue.length;
  }

  /**
   * Clear queue
   */
  public async clearQueue(): Promise<void> {
    this.queue = [];
    await this.saveQueue();
    devConsole.log('🗑️ Offline Queue: Queue cleared');
  }

  /**
   * Remove specific operation from queue
   */
  public async removeOperation(operationId: string): Promise<boolean> {
    const index = this.queue.findIndex((op) => op.id === operationId);
    if (index === -1) {
      return false;
    }

    this.queue.splice(index, 1);
    await this.saveQueue();
    devConsole.log(`🗑️ Offline Queue: Removed operation ${operationId}`);
    return true;
  }

  /**
   * Subscribe to sync events
   */
  public onSync(listener: () => void): () => void {
    this.syncListeners.add(listener);
    return () => {
      this.syncListeners.delete(listener);
    };
  }

  /**
   * Cleanup
   */
  public cleanup(): void {
    if (this.networkUnsubscribe) {
      this.networkUnsubscribe();
      this.networkUnsubscribe = null;
    }
    this.syncListeners.clear();
  }
}

export const offlineQueue = OfflineQueue.getInstance();

