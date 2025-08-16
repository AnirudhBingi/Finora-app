import { firebaseAuthService } from '../services/firebase';

/**
 * Get the current Firebase user object
 * @returns Firebase user object or null if not authenticated
 */
export const getCurrentFirebaseUser = () => {
  return firebaseAuthService.getCurrentUser?.() || null;
};

/**
 * Get the current Firebase UID
 * @returns Firebase UID string or throws error if not authenticated
 */
export const getCurrentFirebaseUID = (): string => {
  const user = getCurrentFirebaseUser();
  if (!user) {
    throw new Error('User not authenticated with Firebase');
  }
  return user.uid;
};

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
