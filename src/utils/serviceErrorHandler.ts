/**
 * Standardized Error Handling Utilities for Services
 * 
 * Provides consistent error handling patterns across all services:
 * - Write operations: Throw errors (caller should handle)
 * - Read operations: Return empty/null with logging (graceful degradation)
 * 
 * @module serviceErrorHandler
 */

export interface ServiceErrorContext {
  serviceName: string;
  operation: string;
  details?: Record<string, any>;
}

export interface ServiceError extends Error {
  serviceContext: ServiceErrorContext;
  originalError: unknown;
}

/**
 * Standard error handler for write operations (create, update, delete)
 * Logs error and re-throws for caller to handle
 * 
 * @param error - The error that occurred
 * @param context - Service and operation context
 * @returns Never (always throws)
 */
export function handleWriteError(
  error: unknown,
  context: ServiceErrorContext
): never {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorCode = (error as any)?.code || 'unknown';
  
  console.error(
    `❌ [${context.serviceName}] Failed to ${context.operation}:`,
    errorMessage,
    context.details ? `\nContext: ${JSON.stringify(context.details)}` : ''
  );
  
  // Log Firebase-specific error codes
  if (errorCode === 'permission-denied') {
    console.error(`🚨 [${context.serviceName}] Permission denied - check Firestore rules`);
  } else if (errorCode === 'unavailable') {
    console.error(`🚨 [${context.serviceName}] Firebase service unavailable`);
  } else if (errorCode === 'not-found') {
    console.warn(`⚠️ [${context.serviceName}] Resource not found for ${context.operation}`);
  }
  
  // Create enhanced error with context
  const serviceError = new Error(
    `[${context.serviceName}] ${context.operation} failed: ${errorMessage}`
  ) as ServiceError;
  
  serviceError.serviceContext = context;
  serviceError.originalError = error;
  
  throw serviceError;
}

/**
 * Standard error handler for read operations (get, list, query)
 * Logs error and returns empty array/null for graceful degradation
 * 
 * @param error - The error that occurred
 * @param context - Service and operation context
 * @param fallbackValue - Value to return on error (default: empty array)
 * @returns Fallback value (empty array or null)
 */
export function handleReadError<T = any[]>(
  error: unknown,
  context: ServiceErrorContext,
  fallbackValue: T = [] as T
): T {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorCode = (error as any)?.code || 'unknown';
  
  // Use warning for read errors (they're less critical)
  console.warn(
    `⚠️ [${context.serviceName}] Failed to ${context.operation}:`,
    errorMessage,
    context.details ? `\nContext: ${JSON.stringify(context.details)}` : ''
  );
  
  // Log specific Firebase errors but don't fail
  if (errorCode === 'permission-denied') {
    console.warn(`⚠️ [${context.serviceName}] Permission denied - user may not have access`);
  } else if (errorCode === 'unavailable') {
    console.warn(`⚠️ [${context.serviceName}] Firebase service temporarily unavailable`);
  }
  
  return fallbackValue;
}

/**
 * Wrapper for async operations with standardized error handling
 * Use for write operations that should throw
 * 
 * @param operation - Async function to execute
 * @param context - Service and operation context
 * @returns Result of operation or throws ServiceError
 */
export async function executeWriteOperation<T>(
  operation: () => Promise<T>,
  context: ServiceErrorContext
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    handleWriteError(error, context);
  }
}

/**
 * Wrapper for async operations with standardized error handling
 * Use for read operations that should return fallback on error
 * 
 * @param operation - Async function to execute
 * @param context - Service and operation context
 * @param fallbackValue - Value to return on error (default: empty array)
 * @returns Result of operation or fallback value
 */
export async function executeReadOperation<T = any[]>(
  operation: () => Promise<T>,
  context: ServiceErrorContext,
  fallbackValue: T = [] as T
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    return handleReadError(error, context, fallbackValue);
  }
}

/**
 * Validate required string parameters (userId, groupId, etc.)
 * Returns early with warning if invalid
 * 
 * @param value - Value to validate
 * @param paramName - Name of parameter for error message
 * @returns true if valid, false if invalid
 */
export function validateStringParam(
  value: string | null | undefined,
  paramName: string
): value is string {
  if (!value || typeof value !== 'string' || value.trim().length === 0) {
    console.warn(`⚠️ Invalid ${paramName}: value is empty or invalid`);
    return false;
  }
  return true;
}

/**
 * Standardized input validation error
 */
export class ValidationError extends Error {
  constructor(
    public paramName: string,
    public value: unknown,
    message?: string
  ) {
    super(message || `Invalid ${paramName}: ${JSON.stringify(value)}`);
    this.name = 'ValidationError';
  }
}

