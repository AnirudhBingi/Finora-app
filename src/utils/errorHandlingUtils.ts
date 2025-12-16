/**
 * Error Handling Utilities
 * 
 * Provides comprehensive error handling functions for the application.
 * Used by ErrorBoundary and other components for consistent error management.
 */

export interface ErrorContext {
  feature: string;
  action: string;
  additionalData?: Record<string, any>;
}

export interface ErrorOptions {
  showAlert?: boolean;
  logError?: boolean;
  severity?: 'low' | 'medium' | 'high' | 'critical';
  fallbackMessage?: string;
}

/**
 * Main error handling function
 * @param error - The error object
 * @param context - Context about where the error occurred
 * @param options - Error handling options
 */
export function handleError(
  error: Error | unknown,
  context: ErrorContext,
  options: ErrorOptions = {}
): void {
  const {
    showAlert = false,
    logError = true,
    severity = 'medium',
    fallbackMessage = 'An unexpected error occurred'
  } = options;

  // Extract error message
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorStack = error instanceof Error ? error.stack : undefined;

  // Log error if requested
  if (logError) {
    console.error(`🚨 [${severity.toUpperCase()}] Error in ${context.feature}:`, {
      message: errorMessage,
      action: context.action,
      context: context.additionalData,
      stack: errorStack,
      timestamp: new Date().toISOString()
    });
  }

  // Show alert if requested (in a real app, this would use a proper alert system)
  if (showAlert && typeof window !== 'undefined') {
    // In React Native, you might want to use Alert.alert instead
    console.warn(`⚠️ User Alert: ${errorMessage}`);
  }
}

/**
 * Safe error handler that won't throw
 * @param error - The error object
 * @param context - Context about where the error occurred
 * @param options - Error handling options
 */
export function safeHandleError(
  error: Error | unknown,
  context: ErrorContext,
  options: ErrorOptions = {}
): void {
  try {
    handleError(error, context, options);
  } catch (handlingError) {
    // Fallback error handling
    console.error('🚨 Error in error handler:', handlingError);
    console.error('🚨 Original error:', error);
  }
}

/**
 * Create error context for a specific feature
 * @param feature - The feature name
 * @param action - The action being performed
 * @param additionalData - Additional context data
 */
export function createErrorContext(
  feature: string,
  action: string,
  additionalData?: Record<string, any>
): ErrorContext {
  return {
    feature,
    action,
    additionalData
  };
}

/**
 * Wrap async functions with error handling
 * @param fn - The async function to wrap
 * @param context - Error context
 * @param options - Error handling options
 */
export function withErrorHandling<T extends any[], R>(
  fn: (...args: T) => Promise<R>,
  context: ErrorContext,
  options: ErrorOptions = {}
): (...args: T) => Promise<R | undefined> {
  return async (...args: T): Promise<R | undefined> => {
    try {
      return await fn(...args);
    } catch (error) {
      handleError(error, context, options);
      return undefined;
    }
  };
}

/**
 * Wrap sync functions with error handling
 * @param fn - The sync function to wrap
 * @param context - Error context
 * @param options - Error handling options
 */
export function withSyncErrorHandling<T extends any[], R>(
  fn: (...args: T) => R,
  context: ErrorContext,
  options: ErrorOptions = {}
): (...args: T) => R | undefined {
  return (...args: T): R | undefined => {
    try {
      return fn(...args);
    } catch (error) {
      handleError(error, context, options);
      return undefined;
    }
  };
}

/**
 * Validate error object
 * @param error - The error to validate
 */
export function isValidError(error: unknown): error is Error {
  return Boolean(error instanceof Error && error.message && error.stack);
}

/**
 * Extract error message safely
 * @param error - The error object
 * @param fallback - Fallback message if error is invalid
 */
export function getErrorMessage(error: unknown, fallback = 'Unknown error'): string {
  if (error instanceof Error) {
    return error.message || fallback;
  }
  if (typeof error === 'string') {
    return error;
  }
  return fallback;
}

/**
 * Create a standardized error object
 * @param message - Error message
 * @param code - Error code
 * @param context - Additional context
 */
export function createError(
  message: string,
  code?: string,
  context?: Record<string, any>
): Error {
  const error = new Error(message);
  if (code) {
    (error as any).code = code;
  }
  if (context) {
    (error as any).context = context;
  }
  return error;
}

