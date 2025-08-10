// Firebase Auth service temporarily disabled to prevent initialization errors
// This service is not currently used by the main app functionality
// The main app uses AuthenticationService.ts instead

import { User } from '../types';

export interface AuthError {
  code: string;
  message: string;
}

export interface PhoneAuthState {
  verificationId: string;
  confirmationResult: any | null;
}

// Stub AuthService that doesn't use Firebase Auth
class AuthService {
  private phoneAuthState: PhoneAuthState = {
    verificationId: '',
    confirmationResult: null
  };

  // All methods throw errors indicating Firebase Auth is disabled
  async signUpWithEmail(email: string, password: string, name: string): Promise<User> {
    throw new Error('Firebase Auth is disabled - use AuthenticationService instead');
  }

  async signInWithEmail(email: string, password: string): Promise<User> {
    throw new Error('Firebase Auth is disabled - use AuthenticationService instead');
  }

  async sendPhoneVerification(phoneNumber: string): Promise<void> {
    throw new Error('Firebase Auth is disabled - use AuthenticationService instead');
  }

  async verifyPhoneCode(verificationCode: string): Promise<User> {
    throw new Error('Firebase Auth is disabled - use AuthenticationService instead');
  }

  async signInWithGoogle(): Promise<User> {
    throw new Error('Firebase Auth is disabled - use AuthenticationService instead');
  }

  async signOut(): Promise<void> {
    throw new Error('Firebase Auth is disabled - use AuthenticationService instead');
  }

  async resetPassword(email: string): Promise<void> {
    throw new Error('Firebase Auth is disabled - use AuthenticationService instead');
  }

  async updateUserProfile(updates: Partial<User>): Promise<User> {
    throw new Error('Firebase Auth is disabled - use AuthenticationService instead');
  }

  getCurrentUser(): User | null {
    return null;
  }

  isAuthenticated(): boolean {
    return false;
  }

  // Helper methods
  private handleAuthError(error: any): AuthError {
    return {
      code: error.code || 'unknown',
      message: error.message || 'An unknown error occurred'
    };
  }

  private validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private validatePassword(password: string): boolean {
    return password.length >= 6;
  }

  private validatePhoneNumber(phoneNumber: string): boolean {
    const phoneRegex = /^\+?[\d\s\-\(\)]+$/;
    return phoneRegex.test(phoneNumber) && phoneNumber.replace(/\D/g, '').length >= 10;
  }

  // Observer methods (stubs)
  onAuthStateChanged(callback: (user: User | null) => void): () => void {
    callback(null);
    return () => {}; // Return empty unsubscribe function
  }

  addAuthStateListener(listener: (user: User | null) => void): () => void {
    return () => {}; // Return empty unsubscribe function
  }

  removeAuthStateListener(): void {
    // No-op
  }
}

// Export singleton instance
const authService = new AuthService();
export default authService;