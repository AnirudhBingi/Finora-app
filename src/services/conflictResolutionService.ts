/**
 * Conflict Resolution Service
 * 
 * Handles conflicts when multiple users edit the same document simultaneously.
 * Implements optimistic locking with version tracking and auto-merge capabilities.
 * 
 * @module services/conflictResolutionService
 */

import { doc, getDoc } from 'firebase/firestore';
import { firestore as db } from '../lib/firebase';

/**
 * Conflict resolution strategy
 */
export type ConflictResolutionType = 
  | 'accept_local'      // Use local changes
  | 'accept_remote'     // Use remote (server) changes
  | 'merge'             // Auto-merge non-conflicting changes
  | 'manual';           // Require user to resolve manually

/**
 * Conflict resolution result
 */
export interface ConflictResolution {
  type: ConflictResolutionType;
  resolvedData?: any;
  message?: string;
}

/**
 * Detected conflict
 */
export interface Conflict {
  id: string;
  collection: 'expenses' | 'chores' | 'groups' | 'budgets' | 'goals';
  documentId: string;
  localVersion: number;
  remoteVersion: number;
  localData: any;
  remoteData: any;
  timestamp: Date;
  userId: string; // User who encountered the conflict
  changedFields: {
    local: string[];
    remote: string[];
    overlapping: string[];
  };
}

/**
 * Field merge strategy
 */
interface FieldMergeStrategy {
  field: string;
  strategy: 'last_write_wins' | 'first_write_wins' | 'sum' | 'max' | 'manual';
}

/**
 * Conflict Resolution Service
 * 
 * Provides conflict detection and resolution for collaborative editing.
 * 
 * Features:
 * - Version-based conflict detection
 * - Auto-merge for non-overlapping changes
 * - Field-level merge strategies
 * - Manual resolution support
 * 
 * @example
 * ```typescript
 * // Detect conflict before update
 * const conflict = await conflictResolutionService.detectConflict(
 *   'expenses',
 *   'exp_123',
 *   localData,
 *   localVersion
 * );
 * 
 * if (conflict) {
 *   // Try auto-resolution
 *   const resolution = await conflictResolutionService.autoResolve(conflict);
 *   
 *   if (resolution.type === 'manual') {
 *     // Show conflict UI to user
 *     showConflictModal(conflict);
 *   } else {
 *     // Apply resolved data
 *     await updateDocument(resolution.resolvedData);
 *   }
 * }
 * ```
 */
class ConflictResolutionService {
  private conflicts: Map<string, Conflict> = new Map();
  
  // Field merge strategies by collection
  private mergeStrategies: Record<string, FieldMergeStrategy[]> = {
    expenses: [
      { field: 'title', strategy: 'last_write_wins' },
      { field: 'description', strategy: 'last_write_wins' },
      { field: 'amount', strategy: 'manual' }, // Critical: require manual review
      { field: 'category', strategy: 'last_write_wins' },
      { field: 'receipt', strategy: 'last_write_wins' },
      { field: 'splitMethod', strategy: 'manual' },
      { field: 'splitPercentages', strategy: 'manual' },
      { field: 'splitAmounts', strategy: 'manual' },
    ],
    chores: [
      { field: 'title', strategy: 'last_write_wins' },
      { field: 'description', strategy: 'last_write_wins' },
      { field: 'status', strategy: 'manual' }, // Critical: status changes need review
      { field: 'points', strategy: 'max' }, // Use higher point value
      { field: 'dueDate', strategy: 'manual' },
      { field: 'completedAt', strategy: 'first_write_wins' }, // Keep first completion
    ],
    budgets: [
      { field: 'limit', strategy: 'manual' },
      { field: 'spent', strategy: 'sum' }, // Add both amounts
      { field: 'category', strategy: 'last_write_wins' },
    ]
  };

  /**
   * Detect conflict by comparing local and remote versions
   * 
   * @param collection - Firestore collection name
   * @param documentId - Document ID
   * @param localData - Local version of data
   * @param localVersion - Local version number
   * @param userId - User making the change
   * @returns Conflict object if detected, null otherwise
   */
  async detectConflict(
    collection: string,
    documentId: string,
    localData: any,
    localVersion: number,
    userId: string
  ): Promise<Conflict | null> {
    try {
      // Fetch current version from Firebase
      const docRef = doc(db, collection, documentId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        console.log('✓ No conflict: Document does not exist (may have been deleted)');
        return null; // Document deleted, not a conflict
      }

      const remoteData = docSnap.data();
      const remoteVersion = remoteData.version || 0;

      // Check for version mismatch
      if (remoteVersion > localVersion) {
        console.warn(`⚠️ Conflict detected: local v${localVersion}, remote v${remoteVersion}`);

        // Analyze changed fields
        const changedFields = this.analyzeChangedFields(localData, remoteData);

        const conflict: Conflict = {
          id: `${collection}_${documentId}_${Date.now()}`,
          collection: collection as any,
          documentId,
          localVersion,
          remoteVersion,
          localData,
          remoteData,
          timestamp: new Date(),
          userId,
          changedFields
        };

        // Store conflict for potential manual resolution
        this.conflicts.set(conflict.id, conflict);
        
        return conflict;
      }

      console.log('✓ No conflict: versions match');
      return null; // No conflict

    } catch (error) {
      console.error('Error detecting conflict:', error);
      return null;
    }
  }

  /**
   * Analyze which fields changed in local vs remote
   * 
   * @param local - Local data
   * @param remote - Remote data
   * @returns Changed fields analysis
   */
  private analyzeChangedFields(local: any, remote: any): {
    local: string[];
    remote: string[];
    overlapping: string[];
  } {
    const localChanges: string[] = [];
    const remoteChanges: string[] = [];

    // Find fields that differ from base
    // Note: This is simplified - in production, you'd track the original base version
    const allFields = new Set([...Object.keys(local), ...Object.keys(remote)]);

    allFields.forEach(field => {
      // Skip metadata fields
      if (['version', 'lastModifiedBy', 'lastModifiedAt', 'updatedAt'].includes(field)) {
        return;
      }

      const localValue = JSON.stringify(local[field]);
      const remoteValue = JSON.stringify(remote[field]);

      if (localValue !== remoteValue) {
        localChanges.push(field);
        remoteChanges.push(field);
      }
    });

    // Find overlapping changes (fields changed in both versions)
    const overlapping = localChanges.filter(f => remoteChanges.includes(f));

    return {
      local: localChanges,
      remote: remoteChanges,
      overlapping
    };
  }

  /**
   * Attempt automatic conflict resolution
   * 
   * Resolution strategies:
   * 1. If no overlapping fields: auto-merge
   * 2. If changes are minor: accept remote
   * 3. If changes are critical: require manual resolution
   * 
   * @param conflict - Detected conflict
   * @returns Resolution strategy and resolved data
   */
  async autoResolve(conflict: Conflict): Promise<ConflictResolution> {
    const { collection, localData, remoteData, changedFields } = conflict;

    // Strategy 1: No overlapping changes → auto-merge
    if (changedFields.overlapping.length === 0) {
      console.log('✓ Auto-resolving: No overlapping field changes');
      
      const merged = this.mergeData(localData, remoteData, changedFields);
      
      return {
        type: 'merge',
        resolvedData: merged,
        message: 'Changes merged automatically (no conflicts)'
      };
    }

    // Strategy 2: Only minor changes → accept remote
    if (this.isMinorChange(changedFields.overlapping)) {
      console.log('✓ Auto-resolving: Only minor changes detected');
      
      return {
        type: 'accept_remote',
        resolvedData: remoteData,
        message: 'Minor changes detected, accepting server version'
      };
    }

    // Strategy 3: Check field-specific merge strategies
    const strategies = this.mergeStrategies[collection] || [];
    const canAutoMerge = this.canApplyFieldStrategies(
      changedFields.overlapping,
      strategies
    );

    if (canAutoMerge) {
      console.log('✓ Auto-resolving: Using field-specific strategies');
      
      const merged = this.applyFieldStrategies(
        localData,
        remoteData,
        changedFields.overlapping,
        strategies
      );
      
      return {
        type: 'merge',
        resolvedData: merged,
        message: 'Changes merged using field-specific rules'
      };
    }

    // Strategy 4: Manual resolution required
    console.log('⚠️ Manual resolution required for critical field changes');
    
    return {
      type: 'manual',
      message: `Critical fields changed: ${changedFields.overlapping.join(', ')}`
    };
  }

  /**
   * Merge non-conflicting changes from local and remote
   * 
   * @param local - Local data
   * @param remote - Remote data (base)
   * @param changedFields - Analysis of changed fields
   * @returns Merged data
   */
  private mergeData(
    local: any,
    remote: any,
    changedFields: { local: string[]; remote: string[]; overlapping: string[] }
  ): any {
    // Start with remote as base (latest server state)
    const merged = { ...remote };

    // Apply local changes that don't conflict with remote
    const nonConflictingLocalChanges = changedFields.local.filter(
      f => !changedFields.overlapping.includes(f)
    );

    nonConflictingLocalChanges.forEach(field => {
      merged[field] = local[field];
    });

    // Increment version
    merged.version = (remote.version || 0) + 1;
    merged.lastModifiedAt = new Date();

    return merged;
  }

  /**
   * Check if changes are minor (safe to accept remote)
   * 
   * @param overlappingFields - Fields changed in both versions
   * @returns True if all changes are minor
   */
  private isMinorChange(overlappingFields: string[]): boolean {
    const minorFields = [
      'tags',
      'notes',
      'color',
      'icon',
      'priority',
      'category' // Category changes are considered minor
    ];

    return overlappingFields.every(field => minorFields.includes(field));
  }

  /**
   * Check if field strategies can auto-resolve all conflicts
   * 
   * @param overlappingFields - Fields with conflicts
   * @param strategies - Available merge strategies
   * @returns True if all conflicts can be auto-resolved
   */
  private canApplyFieldStrategies(
    overlappingFields: string[],
    strategies: FieldMergeStrategy[]
  ): boolean {
    return overlappingFields.every(field => {
      const strategy = strategies.find(s => s.field === field);
      return strategy && strategy.strategy !== 'manual';
    });
  }

  /**
   * Apply field-specific merge strategies
   * 
   * @param local - Local data
   * @param remote - Remote data
   * @param overlappingFields - Fields with conflicts
   * @param strategies - Merge strategies
   * @returns Merged data
   */
  private applyFieldStrategies(
    local: any,
    remote: any,
    overlappingFields: string[],
    strategies: FieldMergeStrategy[]
  ): any {
    const merged = { ...remote };

    overlappingFields.forEach(field => {
      const strategy = strategies.find(s => s.field === field);
      if (!strategy) return;

      switch (strategy.strategy) {
        case 'last_write_wins':
          // Use local value (most recent change)
          merged[field] = local[field];
          break;

        case 'first_write_wins':
          // Keep remote value (first to save)
          merged[field] = remote[field];
          break;

        case 'sum':
          // Add both values (useful for counters)
          merged[field] = (local[field] || 0) + (remote[field] || 0);
          break;

        case 'max':
          // Use higher value
          merged[field] = Math.max(local[field] || 0, remote[field] || 0);
          break;

        case 'manual':
          // Should not reach here (filtered by canApplyFieldStrategies)
          break;
      }
    });

    // Increment version
    merged.version = (remote.version || 0) + 1;
    merged.lastModifiedAt = new Date();

    return merged;
  }

  /**
   * Manually resolve conflict with user choice
   * 
   * @param conflictId - Conflict ID
   * @param resolution - Resolution choice
   * @returns Resolved data
   */
  resolveManually(conflictId: string, resolution: ConflictResolutionType): any {
    const conflict = this.conflicts.get(conflictId);
    if (!conflict) {
      throw new Error(`Conflict not found: ${conflictId}`);
    }

    let resolvedData: any;

    switch (resolution) {
      case 'accept_local':
        resolvedData = {
          ...conflict.localData,
          version: conflict.remoteVersion + 1,
          lastModifiedAt: new Date()
        };
        break;

      case 'accept_remote':
        resolvedData = conflict.remoteData;
        break;

      case 'merge':
        // User chose to merge - apply all local changes
        resolvedData = {
          ...conflict.remoteData,
          ...conflict.localData,
          version: conflict.remoteVersion + 1,
          lastModifiedAt: new Date()
        };
        break;

      default:
        throw new Error(`Invalid resolution type: ${resolution}`);
    }

    // Remove from pending conflicts
    this.conflicts.delete(conflictId);

    console.log(`✅ Conflict resolved manually: ${resolution}`);
    return resolvedData;
  }

  /**
   * Get all pending conflicts
   * 
   * @returns Array of unresolved conflicts
   */
  getPendingConflicts(): Conflict[] {
    return Array.from(this.conflicts.values());
  }

  /**
   * Get pending conflicts for specific user
   * 
   * @param userId - User ID
   * @returns Array of user's unresolved conflicts
   */
  getUserConflicts(userId: string): Conflict[] {
    return Array.from(this.conflicts.values()).filter(c => c.userId === userId);
  }

  /**
   * Get pending conflicts for specific collection
   * 
   * @param collection - Collection name
   * @returns Array of collection's unresolved conflicts
   */
  getCollectionConflicts(collection: string): Conflict[] {
    return Array.from(this.conflicts.values()).filter(c => c.collection === collection);
  }

  /**
   * Dismiss a conflict without resolving
   * 
   * @param conflictId - Conflict ID
   */
  dismissConflict(conflictId: string): void {
    this.conflicts.delete(conflictId);
    console.log(`✓ Conflict dismissed: ${conflictId}`);
  }

  /**
   * Clear all conflicts
   */
  clearAll(): void {
    const count = this.conflicts.size;
    this.conflicts.clear();
    console.log(`✓ Cleared ${count} conflict(s)`);
  }

  /**
   * Get conflict by ID
   * 
   * @param conflictId - Conflict ID
   * @returns Conflict object or undefined
   */
  getConflict(conflictId: string): Conflict | undefined {
    return this.conflicts.get(conflictId);
  }

  /**
   * Check if document has pending conflicts
   * 
   * @param collection - Collection name
   * @param documentId - Document ID
   * @returns True if conflicts exist
   */
  hasConflict(collection: string, documentId: string): boolean {
    for (const conflict of this.conflicts.values()) {
      if (conflict.collection === collection && conflict.documentId === documentId) {
        return true;
      }
    }
    return false;
  }

  /**
   * Get conflict count
   * 
   * @returns Number of pending conflicts
   */
  getConflictCount(): number {
    return this.conflicts.size;
  }

  /**
   * Add custom merge strategy for a field
   * 
   * @param collection - Collection name
   * @param field - Field name
   * @param strategy - Merge strategy
   */
  addMergeStrategy(
    collection: string,
    field: string,
    strategy: FieldMergeStrategy['strategy']
  ): void {
    if (!this.mergeStrategies[collection]) {
      this.mergeStrategies[collection] = [];
    }

    const existing = this.mergeStrategies[collection].find(s => s.field === field);
    if (existing) {
      existing.strategy = strategy;
    } else {
      this.mergeStrategies[collection].push({ field, strategy });
    }

    console.log(`✓ Added merge strategy for ${collection}.${field}: ${strategy}`);
  }
}

// Singleton instance
export const conflictResolutionService = new ConflictResolutionService();

/**
 * Higher-order function to wrap update operations with conflict detection
 * 
 * @param updateFn - Original update function
 * @returns Wrapped function with conflict detection
 * 
 * @example
 * ```typescript
 * const updateExpenseWithConflictDetection = withConflictDetection(
 *   async (id, data, version) => {
 *     await dataSyncService.updateExpense(id, data);
 *   }
 * );
 * 
 * // Use wrapped function
 * await updateExpenseWithConflictDetection('exp_123', updates, currentVersion);
 * ```
 */
export function withConflictDetection<T extends (...args: any[]) => Promise<any>>(
  updateFn: T,
  collection: string,
  getUserId: () => string
): T {
  return (async (...args: any[]) => {
    const [documentId, data, version] = args;
    const userId = getUserId();

    // Detect conflict
    const conflict = await conflictResolutionService.detectConflict(
      collection,
      documentId,
      data,
      version,
      userId
    );

    if (conflict) {
      // Try auto-resolution
      const resolution = await conflictResolutionService.autoResolve(conflict);

      if (resolution.type === 'manual') {
        // Throw error with conflict details - caller should show UI
        throw new Error(
          `CONFLICT_DETECTED:${conflict.id}:${resolution.message}`
        );
      }

      // Auto-resolved: use resolved data
      console.log(`✅ Conflict auto-resolved: ${resolution.type}`);
      return await updateFn(documentId, resolution.resolvedData, resolution.resolvedData.version);
    }

    // No conflict: proceed with original update
    return await updateFn(...args);
  }) as T;
}

