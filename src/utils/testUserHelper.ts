/**
 * Test-only user helper functions
 * 
 * These functions are only available in development builds.
 * In production, they return safe no-op responses.
 * Dead-code elimination will remove unused test helpers from production bundles.
 */

// ✅ FIXED: Use profile facade for auth operations
import { profileService } from '../services/facade/profileService';
const authService = profileService.auth;

export interface TestUserResult {
  success: boolean;
  message: string;
  user?: any;
  error?: string;
}

/**
 * Create a test user (development only)
 * In production builds, this returns a safe error response.
 */
export async function createTestUser(): Promise<TestUserResult> {
  // Guard: Only allow in development
  if (!__DEV__) {
    return {
      success: false,
      message: 'Test helpers are not available in production builds',
    };
  }

  const testEmail = `test-${Date.now()}@billchop.com`;
  const testPassword = 'Test123!';
  const testName = 'Test User';

  try {
    console.log('🔄 Creating test user...');
    console.log('📧 Email:', testEmail);
    console.log('🔒 Password:', testPassword);
    
    const result = await authService.signUp(testEmail, testPassword, testName);
    
    if (result.success) {
      return {
        success: true,
        message: 'Test user created successfully',
        user: result.user,
      };
    } else {
      return {
        success: false,
        message: 'Failed to create test user',
        error: result.error,
      };
    }
  } catch (error) {
    return {
      success: false,
      message: 'Error creating test user',
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Test sign in (development only)
 * In production builds, this returns a safe error response.
 */
export async function testSignIn(email: string, password: string): Promise<TestUserResult> {
  // Guard: Only allow in development
  if (!__DEV__) {
    return {
      success: false,
      message: 'Test helpers are not available in production builds',
    };
  }

  try {
    console.log('🔄 Testing sign in...');
    console.log('📧 Email:', email);
    
    const result = await authService.signIn(email, password);
    
    if (result.success) {
      return {
        success: true,
        message: 'Sign in successful',
        user: result.user,
      };
    } else {
      return {
        success: false,
        message: 'Sign in failed',
        error: result.error,
      };
    }
  } catch (error) {
    return {
      success: false,
      message: 'Error during sign in',
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
