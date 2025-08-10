import { 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  User as FirebaseUser,
  GoogleAuthProvider,
  signInWithCredential,
  onAuthStateChanged,
  sendEmailVerification,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  deleteUser
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase';
import AuthInitializationService from './authInitializationService';
import { User } from '../types';
import dataSyncService from './dataSyncService';
import CommunityIntegrationService from './communityIntegrationService';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface AuthError {
  code: string;
  message: string;
  userFriendlyMessage: string;
}

export interface AuthResult {
  success: boolean;
  user?: User;
  error?: AuthError;
  needsEmailVerification?: boolean;
  needsAdditionalInfo?: boolean;
}

export interface SignUpData {
  email: string;
  password: string;
  name: string;
  phoneNumber?: string;
}

class FirebaseAuthService {
  private static instance: FirebaseAuthService;
  private authStateListeners: ((user: User | null) => void)[] = [];
  private authInitService = AuthInitializationService.getInstance();
  private auth: any = null;

  static getInstance(): FirebaseAuthService {
    if (!FirebaseAuthService.instance) {
      FirebaseAuthService.instance = new FirebaseAuthService();
    }
    return FirebaseAuthService.instance;
  }

  constructor() {
    this.initializeAuth();
  }

  private async initializeAuth() {
    try {
      this.auth = await this.authInitService.initializeAuth();
      this.initializeAuthStateListener();
    } catch (error) {
      console.error('Failed to initialize Firebase Auth:', error);
    }
  }

  private initializeAuthStateListener() {
    if (!this.auth) {
      console.warn('Auth not initialized, cannot set up auth state listener');
      return;
    }

    onAuthStateChanged(this.auth, async (firebaseUser) => {
      if (firebaseUser) {
        const user = await this.getOrCreateUserDocument(firebaseUser);
        this.notifyAuthStateListeners(user);
      } else {
        this.notifyAuthStateListeners(null);
      }
    });
  }

  private notifyAuthStateListeners(user: User | null) {
    this.authStateListeners.forEach(listener => listener(user));
  }

  // Auth State Management
  onAuthStateChanged(callback: (user: User | null) => void): () => void {
    this.authStateListeners.push(callback);
    return () => {
      const index = this.authStateListeners.indexOf(callback);
      if (index > -1) {
        this.authStateListeners.splice(index, 1);
      }
    };
  }

  getCurrentUser(): User | null {
    if (!this.auth) return null;
    const firebaseUser = this.auth.currentUser;
    return firebaseUser ? this.convertFirebaseUserToUser(firebaseUser) : null;
  }

  // Email/Password Authentication
  async signUpWithEmail(data: SignUpData): Promise<AuthResult> {
    try {
      // Ensure auth is initialized
      if (!this.auth) {
        this.auth = await this.authInitService.initializeAuth();
      }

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

      // Create Firebase user
      const userCredential = await createUserWithEmailAndPassword(this.auth, data.email, data.password);
      const firebaseUser = userCredential.user;

      // Update profile with display name
      await updateProfile(firebaseUser, { 
        displayName: data.name 
      });

      // Send email verification
      await sendEmailVerification(firebaseUser);

      // Create user document in Firestore
      const user: User = {
        id: firebaseUser.uid,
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
        verificationStatus: 'pending',
        verificationMethod: 'email'
      };

      await this.createUserDocument(user);
      
      // Initialize user in community
      await this.initializeUserInCommunity(user);

      return {
        success: true,
        user,
        needsEmailVerification: true
      };
    } catch (error: any) {
      return {
        success: false,
        error: this.handleAuthError(error)
      };
    }
  }

  async signInWithEmail(email: string, password: string): Promise<AuthResult> {
    try {
      // Ensure auth is initialized
      if (!this.auth) {
        this.auth = await this.authInitService.initializeAuth();
      }

      const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
      const firebaseUser = userCredential.user;
      
      // Get user data from Firestore
      const user = await this.getOrCreateUserDocument(firebaseUser);
      
      // Update last login time
      await this.updateLastLoginTime(user.id);

      return {
        success: true,
        user
      };
    } catch (error: any) {
      return {
        success: false,
        error: this.handleAuthError(error)
      };
    }
  }

  // Google Sign-In
  async signInWithGoogle(): Promise<AuthResult> {
    try {
      // Note: In a real implementation, you'd use @react-native-google-signin/google-signin
      // For now, we'll return a placeholder
      return {
        success: false,
        error: {
          code: 'not-implemented',
          message: 'Google Sign-In not implemented yet',
          userFriendlyMessage: 'Google Sign-In will be available soon. Please use email for now.'
        }
      };
    } catch (error: any) {
      return {
        success: false,
        error: this.handleAuthError(error)
      };
    }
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

      // Ensure auth is initialized
      if (!this.auth) {
        this.auth = await this.authInitService.initializeAuth();
      }

      await sendPasswordResetEmail(this.auth, email);
      
      return {
        success: true
      };
    } catch (error: any) {
      return {
        success: false,
        error: this.handleAuthError(error)
      };
    }
  }

  // Change Password
  async changePassword(currentPassword: string, newPassword: string): Promise<AuthResult> {
    try {
      // Ensure auth is initialized
      if (!this.auth) {
        this.auth = await this.authInitService.initializeAuth();
      }

      const user = this.auth.currentUser;
      if (!user || !user.email) {
        return {
          success: false,
          error: {
            code: 'no-user',
            message: 'No user logged in',
            userFriendlyMessage: 'Please log in to change your password'
          }
        };
      }

      // Reauthenticate user
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);

      // Update password
      await updatePassword(user, newPassword);

      return {
        success: true
      };
    } catch (error: any) {
      return {
        success: false,
        error: this.handleAuthError(error)
      };
    }
  }

  // Sign Out
  async signOut(): Promise<void> {
    try {
      // Ensure auth is initialized
      if (!this.auth) {
        this.auth = await this.authInitService.initializeAuth();
      }

      await signOut(this.auth);
      // Clear any cached data
      await AsyncStorage.removeItem('onboarding_completed');
    } catch (error) {
      console.error('Sign out error:', error);
      throw error;
    }
  }

  // Delete Account
  async deleteAccount(password: string): Promise<AuthResult> {
    try {
      // Ensure auth is initialized
      if (!this.auth) {
        this.auth = await this.authInitService.initializeAuth();
      }

      const user = this.auth.currentUser;
      if (!user || !user.email) {
        return {
          success: false,
          error: {
            code: 'no-user',
            message: 'No user logged in',
            userFriendlyMessage: 'Please log in to delete your account'
          }
        };
      }

      // Reauthenticate user
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);

      // Delete user data from Firestore
      await dataSyncService.deleteUser(user.uid);

      // Delete Firebase user
      await deleteUser(user);

      return {
        success: true
      };
    } catch (error: any) {
      return {
        success: false,
        error: this.handleAuthError(error)
      };
    }
  }

  // User Document Management
  private async createUserDocument(user: User): Promise<void> {
    try {
      const userRef = doc(db, 'users', user.id);
      await setDoc(userRef, {
        ...user,
        createdAt: serverTimestamp(),
        joinedAt: serverTimestamp(),
        lastLoginAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error creating user document:', error);
      throw error;
    }
  }

  private async getOrCreateUserDocument(firebaseUser: FirebaseUser): Promise<User> {
    try {
      const userRef = doc(db, 'users', firebaseUser.uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        return { id: userSnap.id, ...userSnap.data() } as User;
      } else {
        // Create user document for existing Firebase user (migration case)
        const user: User = this.convertFirebaseUserToUser(firebaseUser);
        await this.createUserDocument(user);
        await this.initializeUserInCommunity(user);
        return user;
      }
    } catch (error) {
      console.error('Error getting/creating user document:', error);
      throw error;
    }
  }

  private convertFirebaseUserToUser(firebaseUser: FirebaseUser): User {
    return {
      id: firebaseUser.uid,
      name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
      email: firebaseUser.email || '',
      phoneNumber: firebaseUser.phoneNumber || undefined,
      profilePicture: firebaseUser.photoURL || undefined,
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
      verificationStatus: firebaseUser.emailVerified ? 'verified' : 'pending',
      verificationMethod: 'email'
    };
  }

  private async updateLastLoginTime(userId: string): Promise<void> {
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        lastLoginAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error updating last login time:', error);
    }
  }

  private async initializeUserInCommunity(user: User): Promise<void> {
    try {
      // Add user to community members
      try {
        await dataSyncService.createUser(user);
      } catch (error) {
        console.log('Firebase not available, skipping Firebase user creation');
      }
      
      // Initialize user in community with full integration
      const communityService = CommunityIntegrationService.getInstance();
      await communityService.initializeNewUser(user);
    } catch (error) {
      console.error('Error initializing user in community:', error);
    }
  }

  // Validation Helpers
  private validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private validatePassword(password: string): boolean {
    return password.length >= 6;
  }

  // Error Handling
  private handleAuthError(error: any): AuthError {
    const code = error.code || 'unknown';
    const message = error.message || 'An unknown error occurred';
    
    let userFriendlyMessage: string;
    
    switch (code) {
      case 'auth/email-already-in-use':
        userFriendlyMessage = 'This email is already registered. Try signing in instead.';
        break;
      case 'auth/invalid-email':
        userFriendlyMessage = 'Please enter a valid email address.';
        break;
      case 'auth/weak-password':
        userFriendlyMessage = 'Please choose a stronger password (at least 6 characters).';
        break;
      case 'auth/user-not-found':
        userFriendlyMessage = 'No account found with this email. Please check or create a new account.';
        break;
      case 'auth/wrong-password':
        userFriendlyMessage = 'Incorrect password. Please try again.';
        break;
      case 'auth/too-many-requests':
        userFriendlyMessage = 'Too many failed attempts. Please try again later.';
        break;
      case 'auth/network-request-failed':
        userFriendlyMessage = 'Network error. Please check your connection and try again.';
        break;
      case 'auth/requires-recent-login':
        userFriendlyMessage = 'Please sign in again to complete this action.';
        break;
      default:
        userFriendlyMessage = 'Something went wrong. Please try again.';
    }

    return {
      code,
      message,
      userFriendlyMessage
    };
  }
}

export default FirebaseAuthService;