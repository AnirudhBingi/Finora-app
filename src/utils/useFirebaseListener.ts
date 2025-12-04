/**
 * @fileoverview React Hook for Firebase Listeners with ListenerManager Integration
 * 
 * This hook wraps Firebase onSnapshot with ListenerManager to provide:
 * - Automatic listener pooling (shared listeners across components)
 * - Debouncing for rapid updates
 * - Proper cleanup on unmount
 * - Easy migration from direct onSnapshot calls
 * 
 * @example
 * ```typescript
 * // Before (direct onSnapshot):
 * useEffect(() => {
 *   const unsubscribe = onSnapshot(q, (snap) => {
 *     setData(snap.docs.map(doc => doc.data()));
 *   });
 *   return unsubscribe;
 * }, [dependencies]);
 * 
 * // After (with useFirebaseListener):
 * useFirebaseListener(
 *   () => query(collection(db, 'messages'), where('chatId', '==', chatId)),
 *   (snap) => {
 *     setData(snap.docs.map(doc => doc.data()));
 *   },
 *   { key: `messages-${chatId}`, debounce: true }
 * );
 * ```
 * 
 * @module useFirebaseListener
 * @version 1.0.0
 */

import { useEffect, useRef } from 'react';
import { Query, onSnapshot, QuerySnapshot, DocumentData } from 'firebase/firestore';
import { listenerManager, ListenerOptions } from '../state/managers/ListenerManager';

/**
 * Options for useFirebaseListener hook
 */
export interface UseFirebaseListenerOptions extends ListenerOptions {
  /** Unique key for listener pooling (required) */
  key: string;
  /** Enable error handling callback */
  onError?: (error: Error) => void;
  /** Skip listener if condition is false */
  enabled?: boolean;
}

/**
 * React Hook for Firebase listeners with ListenerManager integration
 * 
 * @param queryFactory - Function that returns the Firestore query (called lazily)
 * @param callback - Callback function when data updates
 * @param options - Listener options including unique key
 * 
 * @example
 * ```typescript
 * useFirebaseListener(
 *   () => query(collection(db, 'expenses'), where('userId', '==', userId)),
 *   (snap) => {
 *     const expenses = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
 *     setExpenses(expenses);
 *   },
 *   { 
 *     key: `expenses-${userId}`,
 *     debounce: true,
 *     debounceDelay: 500,
 *     priority: 'important'
 *   }
 * );
 * ```
 */
export function useFirebaseListener(
  queryFactory: () => Query<DocumentData>,
  callback: (snapshot: QuerySnapshot<DocumentData>) => void,
  options: UseFirebaseListenerOptions
): void {
  const { key, enabled = true, onError, ...listenerOptions } = options;
  const callbackRef = useRef(callback);
  const isRegisteredRef = useRef(false);

  // Keep callback ref up to date
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    // Skip if disabled
    if (!enabled) {
      return;
    }

    // Register listener setup function (only once per key)
    if (!isRegisteredRef.current) {
      listenerManager.register(key, () => {
        const q = queryFactory();
        
        const unsubscribe = onSnapshot(
          q,
          (snapshot) => {
            // Notify ListenerManager subscribers
            listenerManager.notifySubscribers(key, snapshot);
          },
          (error) => {
            console.error(`❌ Firebase listener error for ${key}:`, error);
            if (onError) {
              onError(error);
            }
          }
        );

        return unsubscribe;
      });

      isRegisteredRef.current = true;
    }

    // Subscribe to updates via ListenerManager
    const unsubscribe = listenerManager.subscribe(
      key,
      (snapshot: QuerySnapshot<DocumentData>) => {
        callbackRef.current(snapshot);
      },
      listenerOptions
    );

    // Cleanup on unmount
    return unsubscribe;
  }, [key, enabled]);
}

/**
 * Simplified hook for common use cases
 * 
 * @param query - Firestore query
 * @param callback - Callback function
 * @param listenerKey - Unique key for pooling
 * @param debounceMs - Optional debounce delay in milliseconds
 */
export function useSimpleFirebaseListener(
  query: Query<DocumentData>,
  callback: (snapshot: QuerySnapshot<DocumentData>) => void,
  listenerKey: string,
  debounceMs?: number
): void {
  useFirebaseListener(
    () => query,
    callback,
    {
      key: listenerKey,
      debounce: debounceMs !== undefined,
      debounceDelay: debounceMs || 500,
    }
  );
}

/**
 * React Hook for Firebase Document Listeners with ListenerManager Integration
 * 
 * Similar to useFirebaseListener but for document references instead of queries.
 * 
 * @param docFactory - Function that returns the Firestore document reference (called lazily)
 * @param callback - Callback function when document updates
 * @param options - Listener options including unique key
 * 
 * @example
 * ```typescript
 * useFirebaseDocumentListener(
 *   () => doc(db, 'onboardingTasks', userId),
 *   (snapshot) => {
 *     if (snapshot.exists()) {
 *       const data = snapshot.data();
 *       setTasks(data.tasks || []);
 *     }
 *   },
 *   { 
 *     key: `onboarding-tasks-${userId}`,
 *     debounce: true,
 *     debounceDelay: 300,
 *     priority: 'important'
 *   }
 * );
 * ```
 */
export function useFirebaseDocumentListener(
  docFactory: () => import('firebase/firestore').DocumentReference<import('firebase/firestore').DocumentData>,
  callback: (snapshot: import('firebase/firestore').DocumentSnapshot<import('firebase/firestore').DocumentData>) => void,
  options: UseFirebaseListenerOptions
): void {
  const { key, enabled = true, onError, ...listenerOptions } = options;
  const callbackRef = useRef(callback);
  const isRegisteredRef = useRef(false);

  // Keep callback ref up to date
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    // Skip if disabled
    if (!enabled) {
      return;
    }

    // Register listener setup function (only once per key)
    if (!isRegisteredRef.current) {
      listenerManager.register(key, () => {
        const docRef = docFactory();
        
        const unsubscribe = onSnapshot(
          docRef,
          (snapshot) => {
            // Notify ListenerManager subscribers
            listenerManager.notifySubscribers(key, snapshot);
          },
          (error) => {
            console.error(`❌ Firebase document listener error for ${key}:`, error);
            if (onError) {
              onError(error);
            }
          }
        );

        return unsubscribe;
      });

      isRegisteredRef.current = true;
    }

    // Subscribe to updates via ListenerManager
    const unsubscribe = listenerManager.subscribe(
      key,
      (snapshot: import('firebase/firestore').DocumentSnapshot<import('firebase/firestore').DocumentData>) => {
        callbackRef.current(snapshot);
      },
      listenerOptions
    );

    // Cleanup on unmount
    return unsubscribe;
  }, [key, enabled]);
}

export default useFirebaseListener;

