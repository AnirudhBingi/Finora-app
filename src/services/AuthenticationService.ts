import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../types';

export interface AuthResponse {
  success: boolean;
  user?: User;
  error?: string;
  token?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupData {
  name: string;
  email: string;
  password: string;
  phoneNumber?: string;
}

class AuthenticationService {
  private static instance: AuthenticationService;
  private currentUser: User | null = null;
  private authToken: string | null = null;

  static getInstance(): AuthenticationService {
    if (!AuthenticationService.instance) {
      AuthenticationService.instance = new AuthenticationService();
    }
    return AuthenticationService.instance;
  }

  // Initialize authentication state from storage
  async initialize(): Promise<void> {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      const userData = await AsyncStorage.getItem('user_data');
      
      if (token && userData) {
        this.authToken = token;
        this.currentUser = JSON.parse(userData);
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error);
    }
  }

  // Sign up new user
  async signUp(data: SignupData): Promise<AuthResponse> {
    try {
      // Validate input
      if (!this.validateEmail(data.email)) {
        return { success: false, error: 'Invalid email format' };
      }

      if (data.password.length < 6) {
        return { success: false, error: 'Password must be at least 6 characters' };
      }

      // Check if user already exists
      const existingUser = await this.getUserByEmail(data.email);
      if (existingUser) {
        return { success: false, error: 'User already exists with this email' };
      }

      // Create new user
      const user: User = {
        id: this.generateUserId(),
        name: data.name,
        email: data.email.toLowerCase(),
        phoneNumber: data.phoneNumber,
        createdAt: new Date(),
        isActive: true,
        joinedAt: new Date(),
        preferences: {
          currency: 'USD',
          language: 'en',
          notifications: true
        }
      };

      // Generate auth token
      const token = this.generateAuthToken(user.id);

      // Store user data and credentials
      await this.storeUserCredentials(data.email, data.password);
      await this.storeUserData(user, token);

      this.currentUser = user;
      this.authToken = token;

      return { success: true, user, token };
    } catch (error) {
      return { success: false, error: 'Failed to create account' };
    }
  }

  // Sign in existing user
  async signIn(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      // Validate credentials
      const isValid = await this.validateCredentials(credentials.email, credentials.password);
      if (!isValid) {
        return { success: false, error: 'Invalid email or password' };
      }

      // Get user data
      const user = await this.getUserByEmail(credentials.email);
      if (!user || !user.isActive) {
        return { success: false, error: 'Account not found or disabled' };
      }

      // Generate new auth token
      const token = this.generateAuthToken(user.id);

      // Store auth state
      await AsyncStorage.setItem('auth_token', token);
      await AsyncStorage.setItem('user_data', JSON.stringify(user));

      this.currentUser = user;
      this.authToken = token;

      return { success: true, user, token };
    } catch (error) {
      return { success: false, error: 'Login failed' };
    }
  }

  // Sign out user
  async signOut(): Promise<void> {
    try {
      await AsyncStorage.removeItem('auth_token');
      await AsyncStorage.removeItem('user_data');
      
      this.currentUser = null;
      this.authToken = null;
    } catch (error) {
      console.error('Sign out error:', error);
    }
  }

  // Get current user
  getCurrentUser(): User | null {
    return this.currentUser;
  }

  // Get auth token
  getAuthToken(): string | null {
    return this.authToken;
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!(this.currentUser && this.authToken);
  }

  // Update user profile
  async updateProfile(updates: Partial<User>): Promise<AuthResponse> {
    try {
      if (!this.currentUser) {
        return { success: false, error: 'Not authenticated' };
      }

      const updatedUser = { ...this.currentUser, ...updates };
      await AsyncStorage.setItem('user_data', JSON.stringify(updatedUser));
      
      // Update in users storage
      await this.updateStoredUser(updatedUser);
      
      this.currentUser = updatedUser;
      return { success: true, user: updatedUser };
    } catch (error) {
      return { success: false, error: 'Failed to update profile' };
    }
  }

  // Password reset
  async resetPassword(email: string): Promise<{ success: boolean; error?: string }> {
    try {
      const user = await this.getUserByEmail(email);
      if (!user) {
        return { success: false, error: 'No account found with this email' };
      }

      // In a real app, this would send an email
      // For now, we'll just return success
      return { success: true };
    } catch (error) {
      return { success: false, error: 'Failed to reset password' };
    }
  }

  // Private helper methods
  private validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private generateUserId(): string {
    return 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  private generateAuthToken(userId: string): string {
    return 'token_' + userId + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  private async storeUserCredentials(email: string, password: string): Promise<void> {
    const credentials = { email: email.toLowerCase(), password };
    const existingCreds = await AsyncStorage.getItem('user_credentials');
    const credsList = existingCreds ? JSON.parse(existingCreds) : {};
    credsList[email.toLowerCase()] = credentials;
    await AsyncStorage.setItem('user_credentials', JSON.stringify(credsList));
  }

  private async validateCredentials(email: string, password: string): Promise<boolean> {
    try {
      const credsList = await AsyncStorage.getItem('user_credentials');
      if (!credsList) return false;
      
      const credentials = JSON.parse(credsList);
      const userCreds = credentials[email.toLowerCase()];
      
      return userCreds && userCreds.password === password;
    } catch (error) {
      return false;
    }
  }

  private async storeUserData(user: User, token: string): Promise<void> {
    await AsyncStorage.setItem('auth_token', token);
    await AsyncStorage.setItem('user_data', JSON.stringify(user));
    
    // Store in users list
    const existingUsers = await AsyncStorage.getItem('all_users');
    const usersList = existingUsers ? JSON.parse(existingUsers) : {};
    usersList[user.id] = user;
    await AsyncStorage.setItem('all_users', JSON.stringify(usersList));
  }

  private async getUserByEmail(email: string): Promise<User | null> {
    try {
      const usersData = await AsyncStorage.getItem('all_users');
      if (!usersData) return null;
      
      const users = JSON.parse(usersData);
      const foundUser = Object.values(users).find((user: any) => user.email === email.toLowerCase()) as any;
      return foundUser && foundUser.id && foundUser.name && foundUser.email ? foundUser as User : null;
    } catch (error) {
      return null;
    }
  }

  private async updateStoredUser(user: User): Promise<void> {
    const existingUsers = await AsyncStorage.getItem('all_users');
    const usersList = existingUsers ? JSON.parse(existingUsers) : {};
    usersList[user.id] = user;
    await AsyncStorage.setItem('all_users', JSON.stringify(usersList));
  }

  // Get all users (for admin/analytics)
  async getAllUsers(): Promise<User[]> {
    try {
      const usersData = await AsyncStorage.getItem('all_users');
      if (!usersData) return [];
      
      const users = JSON.parse(usersData);
      return Object.values(users) as User[];
    } catch (error) {
      return [];
    }
  }

  // Delete user account
  async deleteAccount(): Promise<{ success: boolean; error?: string }> {
    try {
      if (!this.currentUser) {
        return { success: false, error: 'Not authenticated' };
      }

      // Remove from all users
      const existingUsers = await AsyncStorage.getItem('all_users');
      if (existingUsers) {
        const usersList = JSON.parse(existingUsers);
        delete usersList[this.currentUser.id];
        await AsyncStorage.setItem('all_users', JSON.stringify(usersList));
      }

      // Remove credentials
      const credsList = await AsyncStorage.getItem('user_credentials');
      if (credsList) {
        const credentials = JSON.parse(credsList);
        delete credentials[this.currentUser.email];
        await AsyncStorage.setItem('user_credentials', JSON.stringify(credentials));
      }

      // Sign out
      await this.signOut();

      return { success: true };
    } catch (error) {
      return { success: false, error: 'Failed to delete account' };
    }
  }
}

export default AuthenticationService;