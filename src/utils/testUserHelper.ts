import { authService } from '../services/authService';

export interface TestUserResult {
  success: boolean;
  message: string;
  user?: any;
  error?: string;
}

export async function createTestUser(): Promise<TestUserResult> {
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

export async function testSignIn(email: string, password: string): Promise<TestUserResult> {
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
