/**
 * Environment Variable Configuration and Validation
 * 
 * This module provides type-safe access to environment variables with runtime validation.
 * It ensures that all required Firebase configuration is present before the app runs.
 * 
 * @module config/env
 */

/**
 * Firebase configuration schema
 */
interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string; // Optional
}

/**
 * Environment variable schema
 */
interface EnvSchema {
  firebase: FirebaseConfig;
  isProduction: boolean;
  isDevelopment: boolean;
}

/**
 * Validation error with helpful message
 */
class EnvValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EnvValidationError';
  }
}

/**
 * Validates a required environment variable
 */
function validateRequired(key: string, value: string | undefined): string {
  if (!value || value.trim() === '' || value === 'undefined') {
    throw new EnvValidationError(
      `❌ Missing required environment variable: ${key}\n\n` +
      `Please ensure you have:\n` +
      `1. Created a .env file in the project root\n` +
      `2. Added ${key} to your .env file\n` +
      `3. Restarted the Metro bundler\n\n` +
      `See env.example for the complete list of required variables.`
    );
  }
  return value;
}

/**
 * Validates an optional environment variable
 */
function validateOptional(value: string | undefined): string | undefined {
  if (!value || value.trim() === '' || value === 'undefined') {
    return undefined;
  }
  return value;
}

/**
 * Validates Firebase configuration
 */
function validateFirebaseConfig(): FirebaseConfig {
  const config: FirebaseConfig = {
    apiKey: validateRequired(
      'EXPO_PUBLIC_FIREBASE_API_KEY',
      process.env.EXPO_PUBLIC_FIREBASE_API_KEY
    ),
    authDomain: validateRequired(
      'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN',
      process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN
    ),
    projectId: validateRequired(
      'EXPO_PUBLIC_FIREBASE_PROJECT_ID',
      process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID
    ),
    storageBucket: validateRequired(
      'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET',
      process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET
    ),
    messagingSenderId: validateRequired(
      'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
      process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
    ),
    appId: validateRequired(
      'EXPO_PUBLIC_FIREBASE_APP_ID',
      process.env.EXPO_PUBLIC_FIREBASE_APP_ID
    ),
    measurementId: validateOptional(process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID),
  };

  return config;
}

/**
 * Validates and returns all environment variables
 */
function validateEnv(): EnvSchema {
  try {
    const firebase = validateFirebaseConfig();
    
    return {
      firebase,
      isProduction: process.env.NODE_ENV === 'production',
      isDevelopment: process.env.NODE_ENV === 'development' || __DEV__,
    };
  } catch (error) {
    if (error instanceof EnvValidationError) {
      // In development, show a helpful error
      if (__DEV__) {
        console.error('\n' + '='.repeat(80));
        console.error(error.message);
        console.error('='.repeat(80) + '\n');
      }
      throw error;
    }
    // Re-throw unknown errors
    throw error;
  }
}

/**
 * Lazy-loaded and validated environment configuration
 * 
 * This is loaded once on first access and cached for subsequent uses.
 */
let cachedEnv: EnvSchema | null = null;

/**
 * Get validated environment configuration
 * 
 * @returns Validated environment schema
 * @throws {EnvValidationError} If required environment variables are missing
 */
export function getEnv(): EnvSchema {
  if (!cachedEnv) {
    cachedEnv = validateEnv();
  }
  return cachedEnv;
}

/**
 * Get Firebase configuration
 * 
 * @returns Validated Firebase configuration
 * @throws {EnvValidationError} If required Firebase variables are missing
 */
export function getFirebaseConfig(): FirebaseConfig {
  return getEnv().firebase;
}

/**
 * Check if running in production
 */
export function isProduction(): boolean {
  return getEnv().isProduction;
}

/**
 * Check if running in development
 */
export function isDevelopment(): boolean {
  return getEnv().isDevelopment;
}

/**
 * Reset cached environment (for testing purposes only)
 * @internal
 */
export function __resetEnvCache(): void {
  cachedEnv = null;
}

// Export types
export type { FirebaseConfig, EnvSchema };

