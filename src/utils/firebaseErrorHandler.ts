/**
 * Firebase Error Handler
 * 
 * Provides user-friendly error messages for Firebase errors.
 * Maps technical Firebase error codes to messages users can understand.
 * 
 * @module utils/firebaseErrorHandler
 */

import { Alert } from 'react-native';
import { devConsole } from './consoleCleanup';

export interface FirebaseErrorInfo {
  code: string;
  message: string;
  userFriendlyMessage: string;
  canRetry: boolean;
  requiresAuth: boolean;
}

/**
 * Map Firebase error codes to user-friendly messages
 */
const FIREBASE_ERROR_MESSAGES: Record<string, Omit<FirebaseErrorInfo, 'code'>> = {
  // Authentication errors
  'auth/user-not-found': {
    message: 'No account found with this email address.',
    userFriendlyMessage: 'No account found with this email. Please check your email or sign up.',
    canRetry: false,
    requiresAuth: false,
  },
  'auth/wrong-password': {
    message: 'The password is invalid.',
    userFriendlyMessage: 'Incorrect password. Please try again.',
    canRetry: true,
    requiresAuth: false,
  },
  'auth/email-already-in-use': {
    message: 'The email address is already in use.',
    userFriendlyMessage: 'This email is already registered. Please sign in instead.',
    canRetry: false,
    requiresAuth: false,
  },
  'auth/weak-password': {
    message: 'The password is too weak.',
    userFriendlyMessage: 'Password is too weak. Please use at least 6 characters.',
    canRetry: true,
    requiresAuth: false,
  },
  'auth/invalid-email': {
    message: 'The email address is invalid.',
    userFriendlyMessage: 'Please enter a valid email address.',
    canRetry: true,
    requiresAuth: false,
  },
  'auth/user-disabled': {
    message: 'The user account has been disabled.',
    userFriendlyMessage: 'Your account has been disabled. Please contact support.',
    canRetry: false,
    requiresAuth: false,
  },
  'auth/too-many-requests': {
    message: 'Too many requests. Please try again later.',
    userFriendlyMessage: 'Too many attempts. Please wait a few minutes and try again.',
    canRetry: true,
    requiresAuth: false,
  },
  'auth/network-request-failed': {
    message: 'Network request failed.',
    userFriendlyMessage: 'Network error. Please check your internet connection and try again.',
    canRetry: true,
    requiresAuth: false,
  },
  'auth/requires-recent-login': {
    message: 'This operation requires recent authentication.',
    userFriendlyMessage: 'For security, please sign in again to continue.',
    canRetry: false,
    requiresAuth: true,
  },

  // Firestore errors
  'permission-denied': {
    message: 'Permission denied.',
    userFriendlyMessage: 'You don\'t have permission to perform this action. Please sign in or contact support.',
    canRetry: false,
    requiresAuth: true,
  },
  'unavailable': {
    message: 'Service temporarily unavailable.',
    userFriendlyMessage: 'Service is temporarily unavailable. Please try again in a moment.',
    canRetry: true,
    requiresAuth: false,
  },
  'not-found': {
    message: 'Resource not found.',
    userFriendlyMessage: 'The requested item could not be found.',
    canRetry: false,
    requiresAuth: false,
  },
  'already-exists': {
    message: 'Resource already exists.',
    userFriendlyMessage: 'This item already exists.',
    canRetry: false,
    requiresAuth: false,
  },
  'failed-precondition': {
    message: 'Operation failed due to precondition.',
    userFriendlyMessage: 'Unable to complete this action. Please try again.',
    canRetry: true,
    requiresAuth: false,
  },
  'aborted': {
    message: 'Operation was aborted.',
    userFriendlyMessage: 'Operation was cancelled. Please try again.',
    canRetry: true,
    requiresAuth: false,
  },
  'out-of-range': {
    message: 'Value out of range.',
    userFriendlyMessage: 'Invalid value. Please check your input and try again.',
    canRetry: true,
    requiresAuth: false,
  },
  'unimplemented': {
    message: 'Operation not implemented.',
    userFriendlyMessage: 'This feature is not available yet.',
    canRetry: false,
    requiresAuth: false,
  },
  'internal': {
    message: 'Internal error.',
    userFriendlyMessage: 'An internal error occurred. Please try again later.',
    canRetry: true,
    requiresAuth: false,
  },
  'deadline-exceeded': {
    message: 'Request deadline exceeded.',
    userFriendlyMessage: 'Request took too long. Please check your connection and try again.',
    canRetry: true,
    requiresAuth: false,
  },
  'resource-exhausted': {
    message: 'Resource exhausted.',
    userFriendlyMessage: 'Service is busy. Please try again in a moment.',
    canRetry: true,
    requiresAuth: false,
  },
  'cancelled': {
    message: 'Operation was cancelled.',
    userFriendlyMessage: 'Operation was cancelled.',
    canRetry: true,
    requiresAuth: false,
  },
  'data-loss': {
    message: 'Data loss occurred.',
    userFriendlyMessage: 'Data error occurred. Please try again.',
    canRetry: true,
    requiresAuth: false,
  },
  'unauthenticated': {
    message: 'User is not authenticated.',
    userFriendlyMessage: 'Please sign in to continue.',
    canRetry: false,
    requiresAuth: true,
  },

  // Storage errors
  'storage/unauthorized': {
    message: 'Storage unauthorized.',
    userFriendlyMessage: 'You don\'t have permission to upload files. Please contact support.',
    canRetry: false,
    requiresAuth: true,
  },
  'storage/canceled': {
    message: 'Upload was cancelled.',
    userFriendlyMessage: 'Upload was cancelled.',
    canRetry: true,
    requiresAuth: false,
  },
  'storage/unknown': {
    message: 'Unknown storage error.',
    userFriendlyMessage: 'Upload failed. Please try again.',
    canRetry: true,
    requiresAuth: false,
  },
  'storage/invalid-format': {
    message: 'Invalid file format.',
    userFriendlyMessage: 'Invalid file format. Please use a supported file type.',
    canRetry: true,
    requiresAuth: false,
  },
  'storage/file-too-large': {
    message: 'File is too large.',
    userFriendlyMessage: 'File is too large. Please use a smaller file.',
    canRetry: true,
    requiresAuth: false,
  },
};

/**
 * Get error information for a Firebase error
 */
export function getFirebaseErrorInfo(error: any): FirebaseErrorInfo {
  const code = error?.code || error?.message || 'unknown';
  
  // Check if we have a mapping for this error code
  const errorInfo = FIREBASE_ERROR_MESSAGES[code];
  
  if (errorInfo) {
    return {
      code,
      ...errorInfo,
    };
  }

  // Default error message for unknown errors
  const errorMessage = error?.message || String(error);
  
  return {
    code,
    message: errorMessage,
    userFriendlyMessage: 'Something went wrong. Please try again.',
    canRetry: true,
    requiresAuth: false,
  };
}

/**
 * Handle Firebase error with user-friendly message
 * 
 * @param error - Firebase error
 * @param context - Context about where the error occurred
 * @param options - Options for error handling
 */
export function handleFirebaseError(
  error: any,
  context: {
    operation: string;
    feature?: string;
  },
  options: {
    showAlert?: boolean;
    logError?: boolean;
    onError?: (errorInfo: FirebaseErrorInfo) => void;
  } = {}
): FirebaseErrorInfo {
  const {
    showAlert = false,
    logError = true,
    onError,
  } = options;

  const errorInfo = getFirebaseErrorInfo(error);

  // Log error if requested
  if (logError) {
    devConsole.error(
      `❌ Firebase Error [${context.feature || 'Unknown'}] ${context.operation}:`,
      {
        code: errorInfo.code,
        message: errorInfo.message,
        userFriendlyMessage: errorInfo.userFriendlyMessage,
      }
    );
  }

  // Show alert if requested
  if (showAlert) {
    Alert.alert(
      'Error',
      errorInfo.userFriendlyMessage,
      [
        {
          text: 'OK',
          style: 'default',
        },
        ...(errorInfo.canRetry
          ? [
              {
                text: 'Retry',
                style: 'default',
                onPress: () => {
                  // Caller should handle retry logic
                },
              },
            ]
          : []),
      ]
    );
  }

  // Call custom error handler if provided
  if (onError) {
    onError(errorInfo);
  }

  return errorInfo;
}

/**
 * Check if error requires authentication
 */
export function requiresAuth(error: any): boolean {
  const errorInfo = getFirebaseErrorInfo(error);
  return errorInfo.requiresAuth;
}

/**
 * Check if error can be retried
 */
export function canRetry(error: any): boolean {
  const errorInfo = getFirebaseErrorInfo(error);
  return errorInfo.canRetry;
}

/**
 * Get user-friendly error message
 */
export function getUserFriendlyMessage(error: any): string {
  const errorInfo = getFirebaseErrorInfo(error);
  return errorInfo.userFriendlyMessage;
}

