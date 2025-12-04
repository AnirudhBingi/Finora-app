/**
 * Conflict Resolution Utility
 * 
 * Detects and resolves conflicts between local and remote document versions.
 * 
 * @module utils/conflictResolution
 */

import { detectConflict, getDocumentVersion, VersionedDocument } from './versionTracking';
import { devConsole } from './consoleCleanup';

export interface Conflict {
  documentId: string;
  collection: string;
  localVersion: number;
  remoteVersion: number;
  localData: VersionedDocument;
  remoteData: VersionedDocument;
  changedFields: {
    overlapping: string[]; // Fields changed in both
    localOnly: string[]; // Fields changed only locally
    remoteOnly: string[]; // Fields changed only remotely
  };
  conflictType: 'version_mismatch' | 'concurrent_edit';
}

export type ResolutionStrategy = 'accept_local' | 'accept_remote' | 'merge' | 'manual';

/**
 * Detect conflicts between local and remote documents
 */
export function detectDocumentConflict(
  documentId: string,
  collection: string,
  localData: VersionedDocument,
  remoteData: VersionedDocument
): Conflict | null {
  const conflictCheck = detectConflict(localData, remoteData);

  if (!conflictCheck.hasConflict) {
    return null;
  }

  // Find changed fields
  const changedFields = findChangedFields(localData, remoteData);

  return {
    documentId,
    collection,
    localVersion: conflictCheck.localVersion,
    remoteVersion: conflictCheck.remoteVersion,
    localData,
    remoteData,
    changedFields,
    conflictType: conflictCheck.conflictType,
  };
}

/**
 * Find fields that differ between local and remote
 */
function findChangedFields(
  local: VersionedDocument,
  remote: VersionedDocument
): {
  overlapping: string[];
  localOnly: string[];
  remoteOnly: string[];
} {
  const localKeys = new Set(Object.keys(local).filter(k => !k.startsWith('_')));
  const remoteKeys = new Set(Object.keys(remote).filter(k => !k.startsWith('_')));

  const overlapping: string[] = [];
  const localOnly: string[] = [];
  const remoteOnly: string[] = [];

  // Check overlapping keys
  for (const key of localKeys) {
    if (remoteKeys.has(key)) {
      if (JSON.stringify(local[key]) !== JSON.stringify(remote[key])) {
        overlapping.push(key);
      }
    } else {
      localOnly.push(key);
    }
  }

  // Check remote-only keys
  for (const key of remoteKeys) {
    if (!localKeys.has(key)) {
      remoteOnly.push(key);
    }
  }

  return { overlapping, localOnly, remoteOnly };
}

/**
 * Auto-resolve conflict using strategy
 */
export function autoResolveConflict(
  conflict: Conflict,
  strategy: ResolutionStrategy
): VersionedDocument | null {
  switch (strategy) {
    case 'accept_local':
      return conflict.localData;

    case 'accept_remote':
      return conflict.remoteData;

    case 'merge':
      return mergeDocuments(conflict.localData, conflict.remoteData);

    case 'manual':
      // Manual resolution requires user input
      return null;

    default:
      devConsole.warn(`⚠️ Unknown resolution strategy: ${strategy}`);
      return null;
  }
}

/**
 * Merge local and remote documents
 * Priority: remote for overlapping fields, local for local-only, remote for remote-only
 */
function mergeDocuments(
  local: VersionedDocument,
  remote: VersionedDocument
): VersionedDocument {
  const merged = { ...local };

  // For overlapping conflicting fields, prefer remote (newer)
  // For non-conflicting fields, keep both
  for (const key in remote) {
    if (!key.startsWith('_')) {
      // Prefer remote value for conflicting fields
      if (JSON.stringify(local[key]) !== JSON.stringify(remote[key])) {
        merged[key] = remote[key];
      } else {
        // Keep local value if same
        merged[key] = local[key];
      }
    }
  }

  // Update version to remote version (newer)
  merged._version = getDocumentVersion(remote);
  merged._updatedAt = remote._updatedAt;

  return merged;
}

/**
 * Check if conflict can be auto-resolved
 */
export function canAutoResolve(conflict: Conflict): boolean {
  // Can auto-resolve if:
  // 1. No overlapping conflicting fields (fields changed in both)
  // 2. Only one side has changes
  return conflict.changedFields.overlapping.length === 0;
}

/**
 * Get recommended resolution strategy
 */
export function getRecommendedStrategy(conflict: Conflict): ResolutionStrategy {
  if (canAutoResolve(conflict)) {
    return 'merge';
  }

  // If remote is newer (higher version), recommend accepting remote
  if (conflict.remoteVersion > conflict.localVersion) {
    return 'accept_remote';
  }

  // Otherwise, require manual resolution
  return 'manual';
}

