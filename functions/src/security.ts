/**
 * Security Utilities for Cloud Functions
 * 
 * Provides rate limiting, input validation, and security checks.
 * 
 * @module functions/src/security
 */

import * as functions from 'firebase-functions';

/**
 * Rate limit configuration
 */
interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

/**
 * In-memory rate limit store (for Cloud Functions)
 * In production, consider using Redis or Firestore for distributed rate limiting
 */
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

/**
 * Rate limit middleware for Cloud Functions
 */
export function rateLimit(
  config: RateLimitConfig = { maxRequests: 10, windowMs: 60000 } // Default: 10 requests per minute
) {
  return (data: any, context: functions.https.CallableContext) => {
    const identifier = context.auth?.uid || context.rawRequest.ip || 'anonymous';
    const key = `rateLimit:${identifier}`;
    const now = Date.now();

    // Get or create rate limit record
    let record = rateLimitStore.get(key);
    if (!record || record.resetTime < now) {
      record = { count: 0, resetTime: now + config.windowMs };
      rateLimitStore.set(key, record);
    }

    // Check if limit exceeded
    if (record.count >= config.maxRequests) {
      throw new functions.https.HttpsError(
        'resource-exhausted',
        `Rate limit exceeded. Maximum ${config.maxRequests} requests per ${config.windowMs / 1000} seconds.`
      );
    }

    // Increment count
    record.count++;
    rateLimitStore.set(key, record);

    // Clean up old records periodically (every 5 minutes)
    if (Math.random() < 0.01) { // 1% chance to clean up
      for (const [k, v] of rateLimitStore.entries()) {
        if (v.resetTime < now) {
          rateLimitStore.delete(k);
        }
      }
    }
  };
}

/**
 * Validate that user is authenticated
 */
export function requireAuth(context: functions.https.CallableContext): string {
  if (!context.auth || !context.auth.uid) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated to perform this action.'
    );
  }
  return context.auth.uid;
}

/**
 * Validate input data structure
 */
export function validateInput<T>(
  data: any,
  validator: (data: any) => { isValid: boolean; errors?: string[]; sanitized?: T }
): T {
  const result = validator(data);
  if (!result.isValid) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      `Invalid input: ${result.errors?.join(', ') || 'Unknown error'}`
    );
  }
  return result.sanitized || data;
}

/**
 * Sanitize string input
 */
export function sanitizeString(input: any): string {
  if (typeof input !== 'string') {
    return '';
  }
  return input
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim();
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  if (!email || typeof email !== 'string') {
    return false;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

/**
 * Validate user ID format
 */
export function validateUserId(userId: string): boolean {
  if (!userId || typeof userId !== 'string') {
    return false;
  }
  // Firebase user IDs are typically 28 characters alphanumeric
  return /^[a-zA-Z0-9]{20,}$/.test(userId);
}

/**
 * Security wrapper for callable functions
 */
export function secureCallable<T = any, D = any>(
  handler: (data: D, context: functions.https.CallableContext) => Promise<T>,
  options: {
    requireAuth?: boolean;
    rateLimit?: RateLimitConfig;
  } = {}
): functions.CloudFunction<functions.https.CallableRequest> {
  return functions.https.onCall(async (data, context) => {
    // Rate limiting
    if (options.rateLimit) {
      rateLimit(options.rateLimit)(data, context);
    }

    // Authentication check
    if (options.requireAuth !== false) {
      requireAuth(context);
    }

    // Execute handler
    return handler(data, context);
  });
}

