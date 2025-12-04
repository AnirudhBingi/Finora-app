import { useAuthStore } from '../state/useAuthStore';
import { getAuth } from '../lib/firebase';

/**
 * Get the current Firebase user object
 * @returns Firebase user object or null if not authenticated
 */
export const getCurrentFirebaseUser = () => {
  return useAuthStore.getState().getCurrentUser() || null;
};

/**
 * Get the current Firebase UID
 * @returns Firebase UID string or null if not authenticated
 */
export function getCurrentFirebaseUID(): string | null {
  // Forward declaration - calls getCurrentUserId which is defined below
  const authUser = useAuthStore.getState().getCurrentUser();
  if (authUser?.id) return authUser.id;
  
  // Fallback to Firebase Auth direct
  const firebaseUid = getAuth()?.currentUser?.uid || null;
  return firebaseUid;
}

/**
 * Canonical helper: get the current userId consistently across the app.
 * Checks multiple sources in order of priority:
 * 1. useAuthStore (primary authentication store)
 * 2. useProfileStore (profile store) - ✅ MIGRATED: useUserStore removed
 * 3. Firebase Auth (direct)
 * 
 * This ensures we always get the user ID even if one store is empty.
 */
export function getCurrentUserId(): string | null {
  // 1. Check useAuthStore (primary auth source)
  const authUser = useAuthStore.getState().getCurrentUser();
  if (authUser?.id) return authUser.id;
  
  // 2. Check useProfileStore (profile store) - ✅ MIGRATED: useUserStore removed
  try {
    const { useProfileStore } = require('../state/stores/useProfileStore');
    const profileStore = useProfileStore.getState();
    if (profileStore?.currentUser?.id) return profileStore.currentUser.id;
  } catch (e) {
    // Store might not be available, continue
  }
  
  // 4. Fallback to Firebase Auth direct
  const firebaseUid = getAuth()?.currentUser?.uid || null;
  return firebaseUid;
}

/**
 * Canonical helper: require a userId or throw a descriptive error.
 */
export function requireCurrentUserId(operation: string = 'operation'): string {
  const userId = getCurrentUserId();
  if (userId) return userId;
  throw new Error(`User not authenticated for ${operation}`);
}

/**
 * Check if user is currently authenticated with Firebase
 * @returns true if authenticated, false otherwise
 */
export const isUserAuthenticated = (): boolean => {
  return getCurrentFirebaseUser() !== null;
};

/**
 * Get current Firebase user safely without throwing errors
 * @returns Firebase user object or null
 */
export const getCurrentFirebaseUserSafe = () => {
  try {
    return getCurrentFirebaseUser();
  } catch {
    return null;
  }
};
