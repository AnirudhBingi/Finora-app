import { auth } from '../lib/firebase';

/**
 * Get the current Firebase authentication state
 * @returns Firebase auth instance
 */
export const getFirebaseAuthState = () => {
  return auth;
};

/**
 * Validate that the user is authenticated with Firebase and get their UID
 * @param operation Description of the operation for error messages
 * @returns Firebase UID string
 * @throws Error if user is not authenticated
 */
export const validateFirebaseAuth = (operation: string): string => {
  // auth is already imported from ../lib/firebase
  const currentUser = auth.currentUser;
  
  if (!currentUser) {
    throw new Error(`User not authenticated with Firebase for ${operation}`);
  }
  
  return currentUser.uid;
};

/**
 * Get Firebase UID safely without throwing errors
 * @returns Firebase UID string or null if not authenticated
 */
export const getFirebaseUIDSafe = (): string | null => {
  try {
    return validateFirebaseAuth('operation');
  } catch {
    return null;
  }
};

/**
 * Check if Firebase authentication is currently active
 * @returns true if authenticated, false otherwise
 */
export const isFirebaseAuthenticated = (): boolean => {
  // auth is already imported from ../lib/firebase
  return auth.currentUser !== null;
};
