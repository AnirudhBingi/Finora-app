import { 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  signInAnonymously
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import { db, getAuthInstance } from './firebase';
import { User } from '../types';

export interface AuthResult {
  success: boolean;
  user?: User;
  error?: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  currentUser: User | null;
  isLoading: boolean;
  onboardingCompleted: boolean;
}

export type AuthStateListener = (state: AuthState) => void;

class AuthService {
  private static instance: AuthService;
  private auth: any;
  private currentUser: FirebaseUser | null = null;
  private authStateListeners: AuthStateListener[] = [];
  private onboardingCompleted: boolean = false;

  private constructor() {
    this.auth = getAuthInstance();
    this.setupAuthStateListener();
    this.checkOnboardingStatus();
  }

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  private async checkOnboardingStatus() {
    try {
      const status = await this.getOnboardingStatus();
      this.onboardingCompleted = status;
      this.notifyListeners();
    } catch (error) {
      console.error('Failed to check onboarding status:', error);
    }
  }

  private setupAuthStateListener() {
    onAuthStateChanged(this.auth, async (user) => {
      console.log('🔐 Firebase Auth state changed:', user ? `User: ${user.email || user.uid}` : 'No user');
      
      this.currentUser = user;
      
      if (user) {
        console.log('✅ User authenticated:', user.email || user.uid);
        await this.updateUserLastActive(user.uid);
      } else {
        console.log('👋 User signed out - clearing state');
      }
      
      this.notifyListeners();
    });
  }

  private notifyListeners() {
    const state: AuthState = {
      isAuthenticated: !!this.currentUser,
      currentUser: this.currentUser ? this.mapFirebaseUserToAppUser(this.currentUser) : null,
      isLoading: false,
      onboardingCompleted: this.onboardingCompleted
    };
    
    this.authStateListeners.forEach(listener => listener(state));
  }

  // Public methods
  public onAuthStateChanged(callback: AuthStateListener): () => void {
    this.authStateListeners.push(callback);
    
    // Immediately call with current state
    const currentState: AuthState = {
      isAuthenticated: !!this.currentUser,
      currentUser: this.currentUser ? this.mapFirebaseUserToAppUser(this.currentUser) : null,
      isLoading: false,
      onboardingCompleted: this.onboardingCompleted
    };
    callback(currentState);
    
    // Return unsubscribe function
    return () => {
      const index = this.authStateListeners.indexOf(callback);
      if (index > -1) {
        this.authStateListeners.splice(index, 1);
      }
    };
  }

  public getCurrentUser(): User | null {
    return this.currentUser ? this.mapFirebaseUserToAppUser(this.currentUser) : null;
  }

  public isAuthenticated(): boolean {
    return !!this.currentUser;
  }

  public async signIn(email: string, password: string): Promise<AuthResult> {
    try {
      const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
      const user = userCredential.user;

      // Update last active timestamp
      await this.updateUserLastActive(user.uid);

      return { 
        success: true, 
        user: this.mapFirebaseUserToAppUser(user) 
      };
    } catch (error: any) {
      console.error('❌ Sign in failed:', error);
      return { 
        success: false, 
        error: this.getUserFriendlyErrorMessage(error.code) 
      };
    }
  }

  public async signUp(email: string, password: string, name: string): Promise<AuthResult> {
    try {
      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      const user = userCredential.user;

      // Update profile with display name
      await updateProfile(user, { displayName: name });

      // Send email verification
      await sendEmailVerification(user);

      // Create user document in Firestore
      await this.createUserDocument(user.uid, {
        email: user.email!,
        displayName: name,
        createdAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
        isActive: true,
        preferences: {
          currency: 'USD',
          language: 'en',
          notifications: true,
          privacySettings: {
            showInCommunity: true,
            showDependencyScore: true,
            showActivityLevel: true,
            allowSearchByEmail: true
          }
        }
      });

      return { 
        success: true, 
        user: this.mapFirebaseUserToAppUser(user) 
      };
    } catch (error: any) {
      console.error('❌ Sign up failed:', error);
      return { 
        success: false, 
        error: this.getUserFriendlyErrorMessage(error.code) 
      };
    }
  }

  public async signOut(): Promise<void> {
    try {
      await signOut(this.auth);
      console.log('✅ User signed out successfully');
    } catch (error) {
      console.error('❌ Sign out failed:', error);
      throw error;
    }
  }

  public async resetPassword(email: string): Promise<AuthResult> {
    try {
      await sendPasswordResetEmail(this.auth, email);
      return { success: true };
    } catch (error: any) {
      console.error('❌ Password reset failed:', error);
      return { 
        success: false, 
        error: this.getUserFriendlyErrorMessage(error.code) 
      };
    }
  }

  public async signInAsGuest(): Promise<AuthResult> {
    try {
      const cred = await signInAnonymously(this.auth);
      const user = cred.user;
      
      // Create minimal user document if missing
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        await this.createUserDocument(user.uid, {
          email: null,
          displayName: 'Demo User',
          createdAt: serverTimestamp(),
          lastActiveAt: serverTimestamp(),
          isActive: true,
          preferences: { 
            currency: 'USD', 
            language: 'en', 
            notifications: true 
          }
        });
      }
      
      return { 
        success: true, 
        user: this.mapFirebaseUserToAppUser(user) 
      };
    } catch (error: any) {
      console.error('❌ Guest sign in failed:', error);
      return { 
        success: false, 
        error: this.getUserFriendlyErrorMessage(error.code) 
      };
    }
  }

  public async completeOnboarding(): Promise<void> {
    try {
      await this.setOnboardingStatus(true);
      this.onboardingCompleted = true;
      this.notifyListeners();
      console.log('✅ Onboarding completed');
    } catch (error) {
      console.error('❌ Failed to complete onboarding:', error);
      throw error;
    }
  }

  public async getOnboardingStatus(): Promise<boolean> {
    try {
      const status = await this.getOnboardingStatusFromStorage();
      return status === 'true';
    } catch (error) {
      console.error('❌ Failed to get onboarding status:', error);
      return false;
    }
  }

  // Private helper methods
  private async createUserDocument(userId: string, userData: any): Promise<void> {
    try {
      const userRef = doc(db, 'users', userId);
      await setDoc(userRef, {
        ...userData,
        id: userId,
        createdAt: serverTimestamp(),
        lastActiveAt: serverTimestamp()
      });
      console.log('✅ User document created successfully');
    } catch (error) {
      console.error('❌ Failed to create user document:', error);
      throw error;
    }
  }

  private async updateUserLastActive(userId: string): Promise<void> {
    try {
      const userRef = doc(db, 'users', userId);
      await setDoc(userRef, { lastActiveAt: serverTimestamp() }, { merge: true });
    } catch (error) {
      console.error('❌ Failed to update user last active:', error);
    }
  }

  private mapFirebaseUserToAppUser(firebaseUser: FirebaseUser): User {
    return {
      id: firebaseUser.uid,
      name: firebaseUser.displayName || firebaseUser.email || 'User',
      email: firebaseUser.email || '',
      createdAt: new Date(),
      isActive: true,
      joinedAt: new Date()
    };
  }

  private getUserFriendlyErrorMessage(errorCode: string): string {
    switch (errorCode) {
      case 'auth/user-not-found':
        return 'No account found with this email address';
      case 'auth/wrong-password':
        return 'Incorrect password';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists';
      case 'auth/weak-password':
        return 'Password should be at least 6 characters';
      case 'auth/invalid-email':
        return 'Please enter a valid email address';
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please try again later';
      case 'auth/network-request-failed':
        return 'Network error. Please check your connection';
      default:
        return 'An error occurred. Please try again';
    }
  }

  private async setOnboardingStatus(completed: boolean): Promise<void> {
    try {
      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      await AsyncStorage.default.setItem('onboarding_completed', completed ? 'true' : 'false');
    } catch (error) {
      console.error('❌ Failed to set onboarding status:', error);
      throw error;
    }
  }

  private async getOnboardingStatusFromStorage(): Promise<string | null> {
    try {
      const AsyncStorage = await import('@react-native-async-storage/async-storage');
      return await AsyncStorage.default.getItem('onboarding_completed');
    } catch (error) {
      console.error('❌ Failed to get onboarding status from storage:', error);
      return null;
    }
  }
}

export const authService = AuthService.getInstance();
