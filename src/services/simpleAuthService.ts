import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../types';
import CommunityIntegrationService from './communityIntegrationService';

export interface AuthResult {
  success: boolean;
  user?: User;
  error?: {
    code: string;
    message: string;
    userFriendlyMessage: string;
  };
  needsEmailVerification?: boolean;
}

export interface SignUpData {
  email: string;
  password: string;
  name: string;
  phoneNumber?: string;
}

class SimpleAuthService {
  private static instance: SimpleAuthService;
  private currentUser: User | null = null;
  private authStateListeners: ((user: User | null) => void)[] = [];

  static getInstance(): SimpleAuthService {
    if (!SimpleAuthService.instance) {
      SimpleAuthService.instance = new SimpleAuthService();
    }
    return SimpleAuthService.instance;
  }

  constructor() {
    this.loadStoredUser();
  }

  private async loadStoredUser(): Promise<void> {
    try {
      const storedUser = await AsyncStorage.getItem('billchop_current_user');
      if (storedUser) {
        this.currentUser = JSON.parse(storedUser);
        this.notifyAuthStateListeners(this.currentUser);
      }
    } catch (error) {
      console.error('Error loading stored user:', error);
    }
  }

  private async storeUser(user: User): Promise<void> {
    try {
      await AsyncStorage.setItem('billchop_current_user', JSON.stringify(user));
    } catch (error) {
      console.error('Error storing user:', error);
    }
  }

  private async clearStoredUser(): Promise<void> {
    try {
      await AsyncStorage.removeItem('billchop_current_user');
    } catch (error) {
      console.error('Error clearing stored user:', error);
    }
  }

  private notifyAuthStateListeners(user: User | null): void {
    this.authStateListeners.forEach(listener => listener(user));
  }

  // Auth State Management
  onAuthStateChanged(callback: (user: User | null) => void): () => void {
    this.authStateListeners.push(callback);
    
    // Immediately call with current user
    callback(this.currentUser);
    
    return () => {
      const index = this.authStateListeners.indexOf(callback);
      if (index > -1) {
        this.authStateListeners.splice(index, 1);
      }
    };
  }

  getCurrentUser(): User | null {
    return this.currentUser;
  }

  // Email/Password Authentication
  async signUpWithEmail(data: SignUpData): Promise<AuthResult> {
    try {
      // Validate input
      if (!this.validateEmail(data.email)) {
        return {
          success: false,
          error: {
            code: 'invalid-email',
            message: 'Invalid email format',
            userFriendlyMessage: 'Please enter a valid email address'
          }
        };
      }

      if (!this.validatePassword(data.password)) {
        return {
          success: false,
          error: {
            code: 'weak-password',
            message: 'Password too weak',
            userFriendlyMessage: 'Password must be at least 6 characters long'
          }
        };
      }

      // Check if user already exists
      const existingUser = await this.getUserByEmail(data.email);
      if (existingUser) {
        return {
          success: false,
          error: {
            code: 'email-already-in-use',
            message: 'Email already in use',
            userFriendlyMessage: 'This email is already registered. Try signing in instead.'
          }
        };
      }

      // Create new user
      const user: User = {
        id: this.generateUserId(),
        name: data.name,
        email: data.email,
        phoneNumber: data.phoneNumber,
        createdAt: new Date(),
        isActive: true,
        joinedAt: new Date(),
        preferences: {
          currency: 'USD',
          language: 'en',
          notifications: true,
          privacySettings: {
            showInCommunity: true,
            showDependencyScore: true,
            showActivityLevel: true,
            showInCommunityDirectory: true,
            allowSearchByEmailName: true
          }
        },
        verificationStatus: 'verified', // Auto-verify for demo
        verificationMethod: 'email'
      };

      // Store user credentials
      await this.storeUserCredentials(data.email, data.password);
      
      // Store user
      await this.storeUserInDB(user);
      
      // Set as current user
      this.currentUser = user;
      await this.storeUser(user);
      
      // Initialize in community
      await this.initializeUserInCommunity(user);
      
      this.notifyAuthStateListeners(user);

      return {
        success: true,
        user
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'unknown',
          message: error.message || 'Unknown error',
          userFriendlyMessage: 'Something went wrong. Please try again.'
        }
      };
    }
  }

  async signInWithEmail(email: string, password: string): Promise<AuthResult> {
    try {
      // Validate credentials
      const isValid = await this.validateCredentials(email, password);
      if (!isValid) {
        return {
          success: false,
          error: {
            code: 'wrong-password',
            message: 'Invalid credentials',
            userFriendlyMessage: 'Invalid email or password. Please try again.'
          }
        };
      }

      // Get user data
      const user = await this.getUserByEmail(email);
      if (!user) {
        return {
          success: false,
          error: {
            code: 'user-not-found',
            message: 'User not found',
            userFriendlyMessage: 'No account found with this email. Please check or create a new account.'
          }
        };
      }

      // Set as current user
      this.currentUser = user;
      await this.storeUser(user);
      
      this.notifyAuthStateListeners(user);

      return {
        success: true,
        user
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'unknown',
          message: error.message || 'Unknown error',
          userFriendlyMessage: 'Something went wrong. Please try again.'
        }
      };
    }
  }

  // Google Sign-In (placeholder)
  async signInWithGoogle(): Promise<AuthResult> {
    return {
      success: false,
      error: {
        code: 'not-implemented',
        message: 'Google Sign-In not implemented yet',
        userFriendlyMessage: 'Google Sign-In will be available soon. Please use email for now.'
      }
    };
  }

  // Password Reset
  async resetPassword(email: string): Promise<AuthResult> {
    try {
      if (!this.validateEmail(email)) {
        return {
          success: false,
          error: {
            code: 'invalid-email',
            message: 'Invalid email format',
            userFriendlyMessage: 'Please enter a valid email address'
          }
        };
      }

      const user = await this.getUserByEmail(email);
      if (!user) {
        return {
          success: false,
          error: {
            code: 'user-not-found',
            message: 'User not found',
            userFriendlyMessage: 'No account found with this email address.'
          }
        };
      }

      // In a real app, this would send an email
      // For demo, we'll just return success
      return {
        success: true
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'unknown',
          message: error.message || 'Unknown error',
          userFriendlyMessage: 'Something went wrong. Please try again.'
        }
      };
    }
  }

  // Change Password
  async changePassword(currentPassword: string, newPassword: string): Promise<AuthResult> {
    try {
      if (!this.currentUser) {
        return {
          success: false,
          error: {
            code: 'no-user',
            message: 'No user logged in',
            userFriendlyMessage: 'Please log in to change your password'
          }
        };
      }

      // Validate current password
      const isValid = await this.validateCredentials(this.currentUser.email, currentPassword);
      if (!isValid) {
        return {
          success: false,
          error: {
            code: 'wrong-password',
            message: 'Wrong current password',
            userFriendlyMessage: 'Current password is incorrect'
          }
        };
      }

      // Update password
      await this.storeUserCredentials(this.currentUser.email, newPassword);

      return {
        success: true
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'unknown',
          message: error.message || 'Unknown error',
          userFriendlyMessage: 'Something went wrong. Please try again.'
        }
      };
    }
  }

  // Sign Out
  async signOut(): Promise<void> {
    try {
      this.currentUser = null;
      await this.clearStoredUser();
      this.notifyAuthStateListeners(null);
    } catch (error) {
      console.error('Sign out error:', error);
    }
  }

  // Delete Account
  async deleteAccount(password: string): Promise<AuthResult> {
    try {
      if (!this.currentUser) {
        return {
          success: false,
          error: {
            code: 'no-user',
            message: 'No user logged in',
            userFriendlyMessage: 'Please log in to delete your account'
          }
        };
      }

      // Validate password
      const isValid = await this.validateCredentials(this.currentUser.email, password);
      if (!isValid) {
        return {
          success: false,
          error: {
            code: 'wrong-password',
            message: 'Wrong password',
            userFriendlyMessage: 'Password is incorrect'
          }
        };
      }

      // Delete user data
      await this.deleteUserData(this.currentUser.email);
      
      // Sign out
      await this.signOut();

      return {
        success: true
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'unknown',
          message: error.message || 'Unknown error',
          userFriendlyMessage: 'Something went wrong. Please try again.'
        }
      };
    }
  }

  // Helper methods
  private generateUserId(): string {
    return 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  private validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private validatePassword(password: string): boolean {
    return password.length >= 6;
  }

  private async storeUserCredentials(email: string, password: string): Promise<void> {
    try {
      const credentials = { email: email.toLowerCase(), password };
      const existingCreds = await AsyncStorage.getItem('billchop_credentials');
      const credsList = existingCreds ? JSON.parse(existingCreds) : {};
      credsList[email.toLowerCase()] = credentials;
      await AsyncStorage.setItem('billchop_credentials', JSON.stringify(credsList));
    } catch (error) {
      console.error('Error storing credentials:', error);
    }
  }

  private async validateCredentials(email: string, password: string): Promise<boolean> {
    try {
      const credsList = await AsyncStorage.getItem('billchop_credentials');
      if (!credsList) return false;
      
      const credentials = JSON.parse(credsList);
      const userCreds = credentials[email.toLowerCase()];
      
      return userCreds && userCreds.password === password;
    } catch (error) {
      return false;
    }
  }

  private async storeUserInDB(user: User): Promise<void> {
    try {
      const existingUsers = await AsyncStorage.getItem('billchop_users');
      const usersList = existingUsers ? JSON.parse(existingUsers) : {};
      usersList[user.email.toLowerCase()] = user;
      await AsyncStorage.setItem('billchop_users', JSON.stringify(usersList));
    } catch (error) {
      console.error('Error storing user in DB:', error);
    }
  }

  private async getUserByEmail(email: string): Promise<User | null> {
    try {
      const usersData = await AsyncStorage.getItem('billchop_users');
      if (!usersData) return null;
      
      const users = JSON.parse(usersData);
      return users[email.toLowerCase()] || null;
    } catch (error) {
      return null;
    }
  }

  private async deleteUserData(email: string): Promise<void> {
    try {
      // Remove from users
      const usersData = await AsyncStorage.getItem('billchop_users');
      if (usersData) {
        const users = JSON.parse(usersData);
        delete users[email.toLowerCase()];
        await AsyncStorage.setItem('billchop_users', JSON.stringify(users));
      }

      // Remove credentials
      const credsData = await AsyncStorage.getItem('billchop_credentials');
      if (credsData) {
        const creds = JSON.parse(credsData);
        delete creds[email.toLowerCase()];
        await AsyncStorage.setItem('billchop_credentials', JSON.stringify(creds));
      }
    } catch (error) {
      console.error('Error deleting user data:', error);
    }
  }

  private async initializeUserInCommunity(user: User): Promise<void> {
    try {
      // Note: We skip Firebase dataSyncService.createUser since we're using local storage
      // Initialize user in community with full integration
      const communityService = CommunityIntegrationService.getInstance();
      await communityService.initializeNewUser(user);
    } catch (error) {
      console.error('Error initializing user in community:', error);
      // Don't throw error to avoid breaking registration
    }
  }
}

export default SimpleAuthService;