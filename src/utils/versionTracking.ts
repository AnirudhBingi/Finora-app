/**
 * Version Tracking Utility
 * 
 * Tracks document versions for conflict detection.
 * Uses Firestore serverTimestamp for version tracking.
 * 
 * @module utils/versionTracking
 */

import { serverTimestamp, Timestamp } from 'firebase/firestore';
import { devConsole } from './consoleCleanup';

export interface DocumentVersion {
  version: number;
  updatedAt: Date | Timestamp;
  updatedBy: string;
}

export interface VersionedDocument {
  _version?: number;
  _updatedAt?: Date | Timestamp;
  _updatedBy?: string;
  [key: string]: any;
}

/**
 * Add version metadata to document before write
 */
export function addVersionMetadata(
  data: any,
  userId: string
): any {
  return {
    ...data,
    _version: (data._version || 0) + 1,
    _updatedAt: serverTimestamp(),
    _updatedBy: userId,
  };
}

/**
 * Get version from document
 */
export function getDocumentVersion(doc: any): number {
  return doc?._version || 0;
}

/**
 * Get last updated timestamp
 */
export function getLastUpdated(doc: any): Date | null {
  if (!doc?._updatedAt) {
    return null;
  }

  if (doc._updatedAt instanceof Date) {
    return doc._updatedAt;
  }

  if (doc._updatedAt && typeof doc._updatedAt.toDate === 'function') {
    return doc._updatedAt.toDate();
  }

  return null;
}

/**
 * Get last updated by user
 */
export function getLastUpdatedBy(doc: any): string | null {
  return doc?._updatedBy || null;
}

/**
 * Check if document has version metadata
 */
export function hasVersionMetadata(doc: any): boolean {
  return doc?._version !== undefined;
}

/**
 * Compare versions to detect conflicts
 */
export function detectConflict(
  localDoc: any,
  remoteDoc: any
): {
  hasConflict: boolean;
  localVersion: number;
  remoteVersion: number;
  conflictType: 'version_mismatch' | 'concurrent_edit' | 'none';
} {
  const localVersion = getDocumentVersion(localDoc);
  const remoteVersion = getDocumentVersion(remoteDoc);

  if (localVersion === 0 && remoteVersion === 0) {
    return {
      hasConflict: false,
      localVersion: 0,
      remoteVersion: 0,
      conflictType: 'none',
    };
  }

  // If local version is less than remote, there's a conflict
  if (localVersion < remoteVersion) {
    return {
      hasConflict: true,
      localVersion,
      remoteVersion,
      conflictType: 'version_mismatch',
    };
  }

  // If versions are equal but timestamps differ significantly, concurrent edit
  if (localVersion === remoteVersion) {
    const localUpdated = getLastUpdated(localDoc);
    const remoteUpdated = getLastUpdated(remoteDoc);

    if (localUpdated && remoteUpdated) {
      const timeDiff = Math.abs(localUpdated.getTime() - remoteUpdated.getTime());
      // If updated within 1 second of each other, likely concurrent edit
      if (timeDiff < 1000) {
        return {
          hasConflict: true,
          localVersion,
          remoteVersion,
          conflictType: 'concurrent_edit',
        };
      }
    }
  }

  return {
    hasConflict: false,
    localVersion,
    remoteVersion,
    conflictType: 'none',
  };
}

