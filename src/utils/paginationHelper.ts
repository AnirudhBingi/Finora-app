/**
 * Pagination Helper Utility
 * 
 * Provides reusable pagination patterns for Firestore queries.
 * Uses cursor-based pagination with lastDoc snapshot.
 * 
 * @module utils/paginationHelper
 */

import { QueryDocumentSnapshot, DocumentData, Query, limit, startAfter, getDocs } from 'firebase/firestore';
import { devConsole } from './consoleCleanup';

export interface PaginationState {
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
  isLoading: boolean;
}

export interface PaginationResult<T> {
  items: T[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export interface PaginationOptions {
  pageSize?: number;
  lastDoc?: QueryDocumentSnapshot<DocumentData> | null;
}

const DEFAULT_PAGE_SIZE = 20;

/**
 * Load paginated data from Firestore query
 */
export async function loadPaginatedData<T>(
  queryFn: (options: PaginationOptions) => Query,
  mapper: (doc: QueryDocumentSnapshot<DocumentData>) => T,
  options: PaginationOptions = {}
): Promise<PaginationResult<T>> {
  const pageSize = options.pageSize || DEFAULT_PAGE_SIZE;
  const lastDoc = options.lastDoc || null;

  try {
    // Build query with pagination
    let query = queryFn({ pageSize, lastDoc });
    
    // Add limit
    query = limit(query, pageSize);
    
    // Add startAfter if we have a lastDoc
    if (lastDoc) {
      query = startAfter(query, lastDoc);
    }

    // Execute query
    const snapshot = await getDocs(query);

    // Map documents
    const items = snapshot.docs.map(mapper);

    // Determine if there are more items
    const hasMore = snapshot.docs.length === pageSize;
    const newLastDoc = snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;

    return {
      items,
      lastDoc: newLastDoc,
      hasMore,
    };
  } catch (error) {
    devConsole.error('❌ Pagination: Failed to load paginated data:', error);
    throw error;
  }
}

/**
 * Create pagination state
 */
export function createPaginationState(): PaginationState {
  return {
    lastDoc: null,
    hasMore: true,
    isLoading: false,
  };
}

/**
 * Reset pagination state
 */
export function resetPaginationState(state: PaginationState): PaginationState {
  return {
    lastDoc: null,
    hasMore: true,
    isLoading: false,
  };
}

/**
 * Update pagination state after load
 */
export function updatePaginationState(
  state: PaginationState,
  result: PaginationResult<any>
): PaginationState {
  return {
    lastDoc: result.lastDoc,
    hasMore: result.hasMore,
    isLoading: false,
  };
}

