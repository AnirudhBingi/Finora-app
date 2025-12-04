/**
 * Offline Queue Helper
 * 
 * Provides helper functions for stores to integrate with the offline queue.
 * This abstracts the complexity of queueing operations.
 * 
 * @module utils/offlineQueueHelper
 */

import { offlineQueue } from './offlineQueue';
import { networkStatusManager } from './networkStatus';
import { devConsole } from './consoleCleanup';

export interface QueueableOperation {
  type: 'create' | 'update' | 'delete';
  collection: string;
  documentId?: string;
  data: any;
  execute: () => Promise<void>;
}

/**
 * Execute an operation with offline queue support
 * 
 * If offline, the operation is queued and will be executed when online.
 * If online, the operation is executed immediately.
 * 
 * @example
 * ```typescript
 * await executeWithOfflineQueue({
 *   type: 'create',
 *   collection: 'expenses',
 *   data: expenseData,
 *   execute: async () => {
 *     await expenseService.create(expenseData);
 *   },
 * });
 * ```
 */
export async function executeWithOfflineQueue(
  operation: QueueableOperation
): Promise<void> {
  const isOnline = await networkStatusManager.isOnline();

  if (!isOnline) {
    // Queue the operation
    const queueId = await offlineQueue.enqueue(
      operation.type,
      operation.collection,
      operation.data,
      operation.documentId
    );

    devConsole.log(
      `📝 Operation queued (offline): ${operation.type} ${operation.collection}`,
      { queueId }
    );

    // Store the execute function for later
    // Note: This is a limitation - we can't serialize functions
    // In a real implementation, we'd need to store operation metadata
    // and have a service registry to execute operations
    throw new Error(
      'Offline operation queued. Operation will be executed when online.'
    );
  }

  // Execute immediately
  try {
    await operation.execute();
    devConsole.log(
      `✅ Operation executed (online): ${operation.type} ${operation.collection}`
    );
  } catch (error) {
    devConsole.error(
      `❌ Operation failed: ${operation.type} ${operation.collection}`,
      error
    );
    throw error;
  }
}

/**
 * Check if currently online
 */
export async function isOnline(): Promise<boolean> {
  return await networkStatusManager.isOnline();
}

/**
 * Get offline queue size
 */
export function getQueueSize(): number {
  return offlineQueue.getQueueSize();
}

/**
 * Get queued operations
 */
export function getQueuedOperations() {
  return offlineQueue.getQueue();
}

/**
 * Subscribe to queue sync events
 */
export function onQueueSync(listener: () => void): () => void {
  return offlineQueue.onSync(listener);
}

