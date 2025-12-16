import { getAuth } from '../lib/firebase';
import { getCurrentUserId, requireCurrentUserId } from './authUtils';

/**
 * Get the current Firebase authentication state
 * @returns Firebase auth instance
 */
export const getFirebaseAuthState = () => {
  return getAuth();
};

/**
 * Validate that the user is authenticated with Firebase and get their UID
 * @param operation Description of the operation for error messages
 * @returns Firebase UID string
 * @throws Error if user is not authenticated
 */
export const validateFirebaseAuth = (operation: string): string => {
  // Use canonical source of truth
  return requireCurrentUserId(operation);
};

/**
 * Get Firebase UID safely without throwing errors
 * @returns Firebase UID string or null if not authenticated
 */
export const getFirebaseUIDSafe = (): string | null => {
  return getCurrentUserId();
};

/**
 * Check if Firebase authentication is currently active
 * @returns true if authenticated, false otherwise
 */
export const isFirebaseAuthenticated = (): boolean => {
  // Prefer canonical user id source
  return !!getCurrentUserId();
};
