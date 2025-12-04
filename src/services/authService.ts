import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  User as FirebaseUser,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  deleteUser,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp, deleteDoc } from "firebase/firestore";
import { firestore as db, auth } from "../lib/firebase";
import { getFirebaseConfig } from "../config/env";
import { User } from "../types";
import { dataSyncService } from './dataSyncService';
import { biometricService } from './biometricService';
import { twoFactorAuthService } from './twoFactorAuthService';
import { fraudDetectionService } from './fraudDetectionService';
import { sessionManagementService } from './sessionManagementService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUserGuideStore } from '../state/useUserGuideStore';
import { createOnboardingChecklist } from '../utils/onboardingHelpers';

// Helper function to safely get timestamp
const getSafeTimestamp = () => {
  try {
    // Try to use serverTimestamp first
    return serverTimestamp();
  } catch (error) {
    console.warn('⚠️ serverTimestamp failed, using regular Date:', error);
    // Fallback to regular Date if serverTimestamp fails
    return new Date();
  }
};

// Enhanced authentication configuration
const AUTH_STORAGE_KEYS = {
  SAVED_CREDENTIALS: 'auth_saved_credentials',
  BIOMETRIC_ENABLED: 'auth_biometric_enabled',
  REMEMBER_ME: 'auth_remember_me',
  LAST_LOGIN: 'auth_last_login',
  AUTO_LOGIN: 'auth_auto_login',
  USER_SESSION: 'auth_user_session',
  AUTH_TOKEN: 'auth_token',
};

// Enhanced auth result interface
export interface AuthResult {
  success: boolean;
  user?: User;
  error?: string;
  requiresBiometric?: boolean;
  biometricSupported?: boolean;
}

export interface SavedCredentials {
  email: string;
  password: string;
  timestamp: number;
  rememberMe: boolean;
}

export interface AuthState {
  isAuthenticated: boolean;
  currentUser: User | null;
  isLoading: boolean;
  onboardingCompleted: boolean;
  biometricSupported: boolean;
  biometricEnabled: boolean;
  rememberMeEnabled: boolean;
}

export type AuthStateListener = (state: AuthState) => void;

class AuthService {
  private static instance: AuthService;
  private auth: any;
  private currentUser: FirebaseUser | null = null;
  private authStateListeners: AuthStateListener[] = [];
  private onboardingCompleted: boolean = false; // Changed to false for new users

  private constructor() {
    this.auth = auth;
    this.setupAuthStateListener();
    // Make onboarding check non-blocking to avoid navigation issues
    this.checkOnboardingStatus().catch(error => {
      console.warn("⚠️ Onboarding status check failed, using default:", error);
      // Keep onboardingCompleted as false for new users
      this.onboardingCompleted = false;
      this.notifyListeners();
    });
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
      console.warn("⚠️ Failed to check onboarding status, using default:", error);
      // Keep onboardingCompleted as false for new users
      this.onboardingCompleted = false;
      this.notifyListeners();
    }
  }

  private setupAuthStateListener() {
    console.log('🔄 Setting up Firebase auth state listener...');
    
    onAuthStateChanged(this.auth, async (user) => {
      console.log("🔐 Firebase Auth state changed:", user ? `User: ${user.email || user.uid}` : "No user");

      this.currentUser = user;

      if (user) {
        console.log("✅ User authenticated:", user.email || user.uid);
        await this.updateUserLastActive(user.uid);
        
        // Save user session for persistence
        try {
          const userData = await this.getUserData(user.uid);
          if (userData) {
            await this.saveUserSession(userData);
          }
        } catch (error) {
          console.warn('⚠️ Failed to save user session:', error);
        }
      } else {
        console.log("👋 User signed out - clearing state");
        // Clear local session when user signs out
        await this.clearUserSession();
      }

      console.log("🔄 Notifying auth state listeners...");
      await this.notifyListeners();
      console.log("✅ Auth state listeners notified");
    });
    
    console.log('✅ Firebase auth state listener setup complete');
  }

  private async notifyListeners() {
    console.log('🔄 notifyListeners called, current user:', this.currentUser ? this.currentUser.uid : 'null');
    console.log('🔄 Number of listeners:', this.authStateListeners.length);
    
    let currentUser = null;
    if (this.currentUser) {
      try {
        currentUser = await this.mapFirebaseUserToAppUser(this.currentUser);
        console.log('✅ User mapped successfully:', currentUser.name);
      } catch (error) {
        console.warn("⚠️ Failed to map user data:", error);
      }
    }

    const state: AuthState = {
      isAuthenticated: !!this.currentUser,
      currentUser: currentUser,
      isLoading: false,
      onboardingCompleted: this.onboardingCompleted,
      biometricSupported: false, // Placeholder, will be updated
      biometricEnabled: false, // Placeholder, will be updated
      rememberMeEnabled: false, // Placeholder, will be updated
    };

    console.log('🔄 Auth state to notify:', {
      isAuthenticated: state.isAuthenticated,
      hasUser: !!state.currentUser,
      onboardingCompleted: state.onboardingCompleted
    });

    this.authStateListeners.forEach((listener, index) => {
      try {
        console.log(`🔄 Notifying listener ${index + 1}/${this.authStateListeners.length}`);
        listener(state);
        console.log(`✅ Listener ${index + 1} notified successfully`);
      } catch (error) {
        console.error(`❌ Error notifying listener ${index + 1}:`, error);
      }
    });
    
    console.log('✅ All listeners notified');
  }

  // Public methods
  public onAuthStateChanged(callback: AuthStateListener): () => void {
    this.authStateListeners.push(callback);

    // Immediately call with current state (async)
    this.notifyListeners();

    // Return unsubscribe function
    return () => {
      const index = this.authStateListeners.indexOf(callback);
      if (index > -1) {
        this.authStateListeners.splice(index, 1);
      }
    };
  }

  public getCurrentUser(): User | null {
    // Return cached user data synchronously
    if (!this.currentUser) return null;

    // Return basic user data from Firebase Auth (synchronous)
    return {
      id: this.currentUser.uid,
      name: this.currentUser.displayName || this.currentUser.email?.split("@")[0] || "User",
      email: this.currentUser.email || "",
      profilePicture: this.currentUser.photoURL || undefined,
      createdAt: new Date(),
      joinedAt: new Date(),
      isActive: true,
      preferences: {
        currency: "USD",
        language: "en",
        notifications: {
          email: true,
          sms: true,
          push: true
        },
        privacySettings: {
          showInCommunity: true,
          showDependencyScore: true,
          showActivityLevel: true,
          allowSearchByEmailName: true,
          profileVisibility: 'friends',
          expenseVisibility: 'friends',
        },
      },
    };
  }

  public async getCurrentUserFromFirestore(): Promise<User | null> {
    // Get fresh user data from Firestore (asynchronous)
    if (!this.currentUser) return null;

    try {
      return await this.mapFirebaseUserToAppUser(this.currentUser);
    } catch (error) {
      console.warn("⚠️ Failed to get current user from Firestore:", error);
      return null;
    }
  }

  public isAuthenticated(): boolean {
    return !!this.currentUser;
  }

  public async signIn(email: string, password: string): Promise<AuthResult> {
    try {
      // Enhanced input validation
      if (!email || !password) {
        return {
          success: false,
          error: 'Email and password are required'
        };
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return {
          success: false,
          error: 'Please enter a valid email address'
        };
      }

      if (password.length < 6) {
        return {
          success: false,
          error: 'Password must be at least 6 characters'
        };
      }

      const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
      const user = userCredential.user;

      // Update last active timestamp
      await this.updateUserLastActive(user.uid);

      const mappedUser = await this.mapFirebaseUserToAppUser(user);

      // Initialize UserGuide store for returning user
      try {
        useUserGuideStore.getState().setUserId(user.uid);
        console.log('✅ UserGuide store initialized for returning user:', user.uid);
      } catch (error) {
        console.warn('⚠️ Failed to initialize UserGuide store:', error);
        // Non-critical error, continue with sign in
      }

      return {
        success: true,
        user: mappedUser,
      };
    } catch (error: any) {
      console.error("❌ Sign in failed:", error);
      console.error("❌ Error code:", error.code);
      console.error("❌ Error message:", error.message);
      
      // Additional debugging for invalid credential errors
      if (error.code === 'auth/invalid-credential') {
        console.error("🔍 Invalid credential debug info:");
        console.error("🔍 Email provided:", email);
        console.error("🔍 Password length:", password?.length || 0);
        const config = getFirebaseConfig();
        console.error("🔍 Firebase project:", config.projectId);
        console.error("🔍 Auth domain:", config.authDomain);
      }
      
      return {
        success: false,
        error: this.getUserFriendlyErrorMessage(error.code),
      };
    }
  }

  public async signUp(email: string, password: string, name: string, userData?: any): Promise<AuthResult> {
    try {
      console.log('🔄 Starting sign up process for:', email);
      
      // Enhanced input validation
      if (!email || !password || !name) {
        return {
          success: false,
          error: 'Email, password, and name are required'
        };
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return {
          success: false,
          error: 'Please enter a valid email address'
        };
      }

      if (password.length < 6) {
        return {
          success: false,
          error: 'Password must be at least 6 characters'
        };
      }

      if (name.trim().length < 2) {
        return {
          success: false,
          error: 'Name must be at least 2 characters'
        };
      }

      // Check for strong password
      const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;
      if (!passwordRegex.test(password)) {
        return {
          success: false,
          error: 'Password must contain at least one uppercase letter, one lowercase letter, and one number'
        };
      }
      
      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      const user = userCredential.user;

      console.log('✅ Firebase user created:', user.uid);

      // Update profile with display name
      await updateProfile(user, { displayName: name });
      console.log('✅ User profile updated with name:', name);

      // Send email verification
      await sendEmailVerification(user);
      console.log('✅ Email verification sent');

      // Create enhanced user document in Firestore
      const userDocument = {
        email: user.email!,
        name: name,
        createdAt: getSafeTimestamp(),
        lastActiveAt: getSafeTimestamp(),
        isActive: true,
        // Enhanced user data
        phone: userData?.phone || '',
        preferredCurrency: userData?.preferredCurrency || 'USD',
        location: userData?.location || '',
        useCase: userData?.useCase || 'personal',
        profileImage: userData?.profileImage || null,
        preferences: {
          currency: userData?.preferredCurrency || "USD",
          language: "en",
          notifications: {
            email: true,
            sms: true,
            push: true
          },
          privacySettings: {
            showInCommunity: true,
            showDependencyScore: true,
            showActivityLevel: true,
            allowSearchByEmailName: true,
            profileVisibility: (userData?.preferences?.privacy?.profileVisibility || 'friends') as 'public' | 'friends' | 'private',
            expenseVisibility: (userData?.preferences?.privacy?.expenseVisibility || 'friends') as 'public' | 'friends' | 'private',
          },
        },
      };

      console.log('🔄 About to create user document with data:', userDocument);
      
          // Firebase connection test removed for production
      
      // Create user document - this is critical for the app to work
      try {
        await this.createUserDocument(user.uid, userDocument);
        console.log('✅ Enhanced user document created in Firestore');
        
        // Verify the document was actually created
        const verifyDoc = await getDoc(doc(db, "users", user.uid));
        if (verifyDoc.exists()) {
          console.log('✅ User document verification successful:', verifyDoc.data());
        } else {
          throw new Error('User document verification failed - document does not exist after creation');
        }
      } catch (docError) {
        console.error('❌ CRITICAL: Failed to create user document in Firestore:', docError);
        console.error('❌ User signup cannot proceed without Firestore document');
        
        // Clean up the Firebase Auth user since Firestore failed
        try {
          await deleteUser(user);
          console.log('🧹 Cleaned up Firebase Auth user due to Firestore failure');
        } catch (cleanupError) {
          console.error('❌ Failed to cleanup Firebase Auth user:', cleanupError);
        }
        
        throw new Error(`Failed to create user profile: ${docError instanceof Error ? docError.message : 'Unknown error'}`);
      }
      
          // Demo service removed for production

      // Update current user and notify listeners
      this.currentUser = user;
      this.onboardingCompleted = true; // New users should have onboarding completed
      
      // Sync onboarding status to Firebase for new users
      try {
        await this.setOnboardingStatus(true);
        console.log('✅ Onboarding status synced to Firebase for new user');
      } catch (error) {
        console.warn('⚠️ Failed to sync onboarding status to Firebase:', error);
        // Non-critical error, continue with signup
      }
      
      // Notify listeners immediately to update the UI
      await this.notifyListeners();
      console.log('✅ Auth state listeners notified after sign up');

      const mappedUser = await this.mapFirebaseUserToAppUser(user);
      console.log('✅ User mapping completed:', mappedUser.name);

      // Initialize UserGuide store for the new user
      try {
        useUserGuideStore.getState().setUserId(user.uid);
        console.log('✅ UserGuide store initialized for new user:', user.uid);
      } catch (error) {
        console.warn('⚠️ Failed to initialize UserGuide store:', error);
        // Non-critical error, continue with signup
      }

      // Create onboarding checklist for the new user
      try {
        const checklistId = await createOnboardingChecklist(user.uid, {
          userType: userData?.useCase || 'student',
          location: userData?.location || 'US',
          currency: userData?.preferredCurrency || 'USD',
        });
        if (checklistId) {
          console.log('✅ Onboarding checklist created for new user:', checklistId);
        }
      } catch (error) {
        console.warn('⚠️ Failed to create onboarding checklist:', error);
        // Non-critical error, continue with signup
      }

      return {
        success: true,
        user: mappedUser,
      };
    } catch (error: any) {
      console.error('❌ Sign up failed:', error);
      
      // Run Firebase diagnostics if user creation failed
      // try { // Removed as per edit hint
      //   console.log('🔍 Running Firebase diagnostics due to sign-up failure...');
      //   await FirebaseTestService.runFullDiagnostic();
      // } catch (diagnosticError) {
      //   console.error('❌ Firebase diagnostic failed:', diagnosticError);
      // }
      
      return {
        success: false,
        error: this.getUserFriendlyErrorMessage(error.code),
      };
    }
  }

  public async signOut(): Promise<void> {
    try {
      console.log('🔄 Starting sign out process...');
      
      // Clear any cached user data
      this.currentUser = null;
      this.onboardingCompleted = false;
      
      // Clear all auth state listeners
      this.authStateListeners.forEach(listener => {
        try {
          listener({ 
            isAuthenticated: false, 
            currentUser: null, 
            isLoading: false, 
            onboardingCompleted: false,
            biometricSupported: false,
            biometricEnabled: false,
            rememberMeEnabled: false,
          });
        } catch (error) {
          console.warn('⚠️ Error in auth state listener during sign out:', error);
        }
      });
      
      // Clear listeners array
      this.authStateListeners = [];
      
      // Sign out from Firebase
      await signOut(this.auth);
      
      console.log("✅ User signed out successfully from Firebase");
      
      // Demo service removed for production
      
    } catch (error) {
      console.error("❌ Sign out failed:", error);
      throw error;
    }
  }

  public async resetPassword(email: string): Promise<AuthResult> {
    try {
      // Enhanced input validation
      if (!email) {
        return {
          success: false,
          error: 'Email is required'
        };
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return {
          success: false,
          error: 'Please enter a valid email address'
        };
      }

      await sendPasswordResetEmail(this.auth, email);
      return { success: true };
    } catch (error: any) {
      console.error("❌ Password reset failed:", error);
      return {
        success: false,
        error: this.getUserFriendlyErrorMessage(error.code),
      };
    }
  }

  public async completeOnboarding(): Promise<void> {
    try {
      // For new users who haven't signed up yet, store onboarding status locally
      // This will be synced to Firebase after they create an account
      if (!this.currentUser) {
        console.log("📝 New user completing onboarding - storing locally");
        // Store in memory for now, will sync to Firebase after signup
        this.onboardingCompleted = true;
        this.notifyListeners();
        console.log("✅ Onboarding completed locally for new user");
        return;
      }
      
      // For existing users, update Firebase
      console.log("🔄 Existing user completing onboarding - updating Firebase");
      await this.setOnboardingStatus(true);
      this.onboardingCompleted = true;
      this.notifyListeners();
      console.log("✅ Onboarding completed and synced to Firebase");
    } catch (error) {
      console.error("❌ Failed to complete onboarding:", error);
      throw error;
    }
  }

  public async getOnboardingStatus(): Promise<boolean> {
    try {
      // Get onboarding status from Firebase instead of AsyncStorage
      if (!this.currentUser) return false;
      
      const userRef = doc(db, "users", this.currentUser.uid);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        const userData = userSnap.data();
        return userData.onboardingCompleted || false;
      }
      
      return false;
    } catch (error) {
      console.error("❌ Failed to get onboarding status:", error);
      return false;
    }
  }
  
  // Development utility removed for production

  // Enhanced authentication methods
  async checkBiometricSupport(): Promise<boolean> {
    try {
      // For now, return false since we don't have expo-local-authentication
      // This can be enhanced later when the package is available
      console.log('🔐 Checking biometric support...');
      return false;
    } catch (error) {
      console.warn('⚠️ Biometric support check failed:', error);
      return false;
    }
  }

  async saveCredentials(email: string, password: string, rememberMe: boolean = false): Promise<void> {
    try {
      if (rememberMe) {
        const credentials: SavedCredentials = {
          email,
          password,
          timestamp: Date.now(),
          rememberMe: true,
        };
        await AsyncStorage.setItem(AUTH_STORAGE_KEYS.SAVED_CREDENTIALS, JSON.stringify(credentials));
        await AsyncStorage.setItem(AUTH_STORAGE_KEYS.REMEMBER_ME, 'true');
        console.log('✅ Credentials saved successfully');
      } else {
        // Clear saved credentials if remember me is disabled
        await AsyncStorage.removeItem(AUTH_STORAGE_KEYS.SAVED_CREDENTIALS);
        await AsyncStorage.setItem(AUTH_STORAGE_KEYS.REMEMBER_ME, 'false');
        console.log('✅ Credentials cleared (remember me disabled)');
      }
    } catch (error) {
      console.error('❌ Failed to save credentials:', error);
    }
  }

  async getSavedCredentials(): Promise<SavedCredentials | null> {
    try {
      const rememberMe = await AsyncStorage.getItem(AUTH_STORAGE_KEYS.REMEMBER_ME);
      if (rememberMe !== 'true') {
        return null;
      }

      const credentialsData = await AsyncStorage.getItem(AUTH_STORAGE_KEYS.SAVED_CREDENTIALS);
      if (!credentialsData) {
        return null;
      }

      const credentials: SavedCredentials = JSON.parse(credentialsData);
      
      // Check if credentials are still valid (not older than 30 days)
      const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
      if (credentials.timestamp < thirtyDaysAgo) {
        await this.clearSavedCredentials();
        return null;
      }

      console.log('✅ Retrieved saved credentials');
      return credentials;
    } catch (error) {
      console.error('❌ Failed to get saved credentials:', error);
      return null;
    }
  }

  async clearSavedCredentials(): Promise<void> {
    try {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEYS.SAVED_CREDENTIALS);
      await AsyncStorage.removeItem(AUTH_STORAGE_KEYS.REMEMBER_ME);
      await AsyncStorage.removeItem(AUTH_STORAGE_KEYS.LAST_LOGIN);
      await AsyncStorage.removeItem(AUTH_STORAGE_KEYS.AUTO_LOGIN);
      console.log('✅ Saved credentials cleared');
    } catch (error) {
      console.error('❌ Failed to clear saved credentials:', error);
    }
  }

  async setAutoLogin(enabled: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(AUTH_STORAGE_KEYS.AUTO_LOGIN, enabled ? 'true' : 'false');
      console.log(`✅ Auto-login ${enabled ? 'enabled' : 'disabled'}`);
    } catch (error) {
      console.error('❌ Failed to set auto-login:', error);
    }
  }

  async isAutoLoginEnabled(): Promise<boolean> {
    try {
      const autoLogin = await AsyncStorage.getItem(AUTH_STORAGE_KEYS.AUTO_LOGIN);
      return autoLogin === 'true';
    } catch (error) {
      console.error('❌ Failed to check auto-login status:', error);
      return false;
    }
  }

  async updateLastLogin(): Promise<void> {
    try {
      await AsyncStorage.setItem(AUTH_STORAGE_KEYS.LAST_LOGIN, Date.now().toString());
    } catch (error) {
      console.error('❌ Failed to update last login:', error);
    }
  }

  // Enhanced session management
  async saveUserSession(user: User): Promise<void> {
    try {
      const sessionData = {
        user,
        timestamp: Date.now(),
        expiresAt: Date.now() + (365 * 24 * 60 * 60 * 1000), // 1 year
      };
      
      await AsyncStorage.setItem(AUTH_STORAGE_KEYS.USER_SESSION, JSON.stringify(sessionData));
      console.log('✅ User session saved successfully');
    } catch (error) {
      console.error('❌ Failed to save user session:', error);
    }
  }

  async getUserSession(): Promise<User | null> {
    try {
      const sessionData = await AsyncStorage.getItem(AUTH_STORAGE_KEYS.USER_SESSION);
      if (!sessionData) return null;

      const session = JSON.parse(sessionData);
      
      // Check if session is expired
      if (session.expiresAt < Date.now()) {
        await this.clearUserSession();
        return null;
      }

      console.log('✅ User session retrieved successfully');
      return session.user;
    } catch (error) {
      console.error('❌ Failed to get user session:', error);
      return null;
    }
  }

  async clearUserSession(): Promise<void> {
    try {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEYS.USER_SESSION);
      await AsyncStorage.removeItem(AUTH_STORAGE_KEYS.AUTH_TOKEN);
      console.log('✅ User session cleared');
    } catch (error) {
      console.error('❌ Failed to clear user session:', error);
    }
  }

  // Check if user is already authenticated
  async isUserAuthenticated(): Promise<boolean> {
    try {
      // First check Firebase auth state
      if (this.currentUser) {
        return true;
      }

      // Then check local session
      const session = await this.getUserSession();
      if (session) {
        // Restore Firebase auth state
        this.currentUser = session as any;
        return true;
      }

      return false;
    } catch (error) {
      console.error('❌ Error checking authentication status:', error);
      return false;
    }
  }

  // Enhanced sign in with proper session management
  async signInWithCredentials(email: string, password: string, rememberMe: boolean = false): Promise<AuthResult> {
    try {
      console.log('🔐 Enhanced sign in with credentials...');
      
      // Perform sign in
      const result = await this.signIn(email, password);
      
      if (result.success && result.user) {
        // Save user session for persistent authentication
        await this.saveUserSession(result.user);
        
        // Save credentials if remember me is enabled
        if (rememberMe) {
          await this.saveCredentials(email, password, true);
          console.log('✅ Credentials saved for future use');
        }
        
        await this.updateLastLogin();
        console.log('✅ Enhanced sign in successful');
      }
      
      return result;
    } catch (error) {
      console.error('❌ Enhanced sign in failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Enhanced sign in failed'
      };
    }
  }

  // Auto-login method with session restoration
  async attemptAutoLogin(): Promise<AuthResult> {
    try {
      console.log('🔄 Attempting auto-login...');
      
      // First try to restore from session
      const session = await this.getUserSession();
      if (session) {
        console.log('✅ Found valid session, restoring user...');
        this.currentUser = session as any;
        return {
          success: true,
          user: session,
        };
      }

      // Then try saved credentials
      const autoLoginEnabled = await this.isAutoLoginEnabled();
      if (!autoLoginEnabled) {
        console.log('⚠️ Auto-login is disabled');
        return { success: false, error: 'Auto-login is disabled' };
      }

      const savedCredentials = await this.getSavedCredentials();
      if (!savedCredentials) {
        console.log('⚠️ No saved credentials found');
        return { success: false, error: 'No saved credentials' };
      }

      console.log('✅ Found saved credentials, attempting sign in...');
      return await this.signInWithCredentials(
        savedCredentials.email, 
        savedCredentials.password, 
        savedCredentials.rememberMe
      );
    } catch (error) {
      console.error('❌ Auto-login failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Auto-login failed'
      };
    }
  }

  // Private helper methods
  private async createUserDocument(userId: string, userData: any): Promise<void> {
    try {
      // Validate inputs
      if (!userId || !userData) {
        throw new Error('Invalid userId or userData provided');
      }
      
      const userRef = doc(db, "users", userId);
      const documentData = {
        ...userData,
        id: userId,
        createdAt: getSafeTimestamp(),
        lastActiveAt: getSafeTimestamp(),
      };
      
      // Attempt to create the document
      await setDoc(userRef, documentData);
      
      // Verify the document was created
      const verifyDoc = await getDoc(userRef);
      if (!verifyDoc.exists()) {
        throw new Error('Document verification failed - document does not exist after creation');
      }
      
    } catch (error: any) {
      console.error("❌ Failed to create user document:", error);
      
      // Provide specific error messages for common issues
      if (error.code === 'permission-denied') {
        throw new Error('Permission denied: Check Firebase security rules for users collection');
      } else if (error.code === 'unavailable') {
        throw new Error('Firebase service unavailable: Check network connection and Firebase status');
      } else if (error.code === 'invalid-argument') {
        throw new Error('Invalid data provided for user document');
      } else {
        throw new Error(`Firestore error: ${error.message || 'Unknown error occurred'}`);
      }
    }
  }

  private async updateUserLastActive(userId: string): Promise<void> {
    try {
      const userRef = doc(db, "users", userId);
      await setDoc(userRef, { lastActiveAt: getSafeTimestamp() }, { merge: true });
    } catch (error) {
      console.error("❌ Failed to update user last active:", error);
    }
  }

  private async mapFirebaseUserToAppUser(firebaseUser: FirebaseUser): Promise<User> {
    try {
      // Try to get the actual user document from Firestore
      const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));

      if (userDoc.exists()) {
        const userData = userDoc.data();
        
        const mappedUser = {
          id: firebaseUser.uid,
          name:
            userData.name ||
            userData.displayName ||
            firebaseUser.displayName ||
            firebaseUser.email?.split("@")[0] ||
            "User",
          email: userData.email || firebaseUser.email || "",
          profilePicture: userData.profilePicture || firebaseUser.photoURL,
          createdAt: userData.createdAt?.toDate?.() || new Date(),
          joinedAt: userData.joinedAt?.toDate?.() || new Date(),
          isActive: userData.isActive ?? true,
          preferences: userData.preferences || {
            currency: "USD",
            language: "en",
            notifications: {
              email: true,
              sms: true,
              push: true
            },
            privacySettings: {
              showInCommunity: true,
              showDependencyScore: true,
              showActivityLevel: true,
              allowSearchByEmailName: true,
              profileVisibility: 'friends',
              expenseVisibility: 'friends',
            },
          },
        };
        
        console.log('✅ Mapped user from Firestore:', mappedUser);
        return mappedUser;
      } else {
        console.log('⚠️ No user document found in Firestore for UID:', firebaseUser.uid);
      }
    } catch (error) {
      console.warn("⚠️ Failed to fetch user document from Firestore:", error);
    }

    // Fallback to basic user data if Firestore fetch fails
    const fallbackUser = {
      id: firebaseUser.uid,
      name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "User",
      email: firebaseUser.email || "",
      profilePicture: firebaseUser.photoURL || undefined,
      createdAt: new Date(),
      joinedAt: new Date(),
      isActive: true,
      preferences: {
        currency: "USD",
        language: "en",
        notifications: {
          email: true,
          sms: true,
          push: true
        },
        privacySettings: {
          showInCommunity: true,
          showDependencyScore: true,
          showActivityLevel: true,
          allowSearchByEmailName: true,
          profileVisibility: 'friends' as 'public' | 'friends' | 'private',
          expenseVisibility: 'friends' as 'public' | 'friends' | 'private',
        },
      },
    };
    
    console.log('🔄 Using fallback user data:', fallbackUser);
    return fallbackUser;
  }

  private getUserFriendlyErrorMessage(errorCode: string): string {
    switch (errorCode) {
      case "auth/user-not-found":
        return "No account found with this email address";
      case "auth/wrong-password":
        return "Incorrect password";
      case "auth/invalid-credential":
        return "Invalid email or password. Please check your credentials and try again";
      case "auth/email-already-in-use":
        return "An account with this email already exists";
      case "auth/weak-password":
        return "Password should be at least 6 characters";
      case "auth/invalid-email":
        return "Please enter a valid email address";
      case "auth/too-many-requests":
        return "Too many failed attempts. Please try again later";
      case "auth/network-request-failed":
        return "Network error. Please check your connection";
      case "auth/user-disabled":
        return "This account has been disabled. Please contact support";
      case "auth/operation-not-allowed":
        return "This sign-in method is not enabled. Please contact support";
      case "auth/invalid-verification-code":
        return "Invalid verification code. Please try again";
      case "auth/invalid-verification-id":
        return "Verification session expired. Please request a new code";
      default:
        return "An error occurred. Please try again";
    }
  }

  private async setOnboardingStatus(completed: boolean): Promise<void> {
    try {
      if (!this.currentUser) {
        throw new Error("No authenticated user");
      }
      
      // Store onboarding status in Firebase instead of AsyncStorage
      const userRef = doc(db, "users", this.currentUser.uid);
      await setDoc(userRef, { 
        onboardingCompleted: completed,
        lastActiveAt: getSafeTimestamp()
      }, { merge: true });
      
      console.log("✅ Onboarding status updated in Firebase");
    } catch (error) {
      console.error("❌ Failed to set onboarding status:", error);
      throw error;
    }
  }

  // Update user profile information
  async updateUserProfile(userId: string, updates: Partial<User>): Promise<AuthResult> {
    try {
      if (!userId) {
        return {
          success: false,
          error: 'User ID is required'
        };
      }

      if (!updates || Object.keys(updates).length === 0) {
        return {
          success: false,
          error: 'No updates provided'
        };
      }

      // Validate specific fields if provided
      if (updates.name && updates.name.trim().length < 2) {
        return {
          success: false,
          error: 'Name must be at least 2 characters'
        };
      }

      if (updates.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)) {
        return {
          success: false,
          error: 'Please enter a valid email address'
        };
      }

      const userRef = doc(db, "users", userId);
      const updateData = {
        ...updates,
        updatedAt: getSafeTimestamp(),
        lastActiveAt: getSafeTimestamp()
      };

      await setDoc(userRef, updateData, { merge: true });

      // Update Firebase Auth profile if name or email changed
      if (this.currentUser && (updates.name || updates.email)) {
        const profileUpdates: any = {};
        if (updates.name) profileUpdates.displayName = updates.name;
        if (updates.email) profileUpdates.email = updates.email;
        
        await updateProfile(this.currentUser, profileUpdates);
      }

      return { success: true };
    } catch (error: any) {
      console.error('❌ Failed to update user profile:', error);
      return {
        success: false,
        error: this.getUserFriendlyErrorMessage(error.code) || 'Failed to update profile'
      };
    }
  }

  // Get user data from Firestore
  async getUserData(userId: string): Promise<User | null> {
    try {
      const userDoc = await getDoc(doc(db, "users", userId));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        return {
          id: userDoc.id,
          name: userData.name || '',
          email: userData.email || '',
          profilePicture: userData.profilePicture || null,
          phoneNumber: userData.phoneNumber || null,
          avatar: userData.avatar || null,
          isActive: userData.isActive || true,
          joinedAt: userData.joinedAt?.toDate?.() || new Date(),
          phone: userData.phone || null,
          preferredCurrency: userData.preferredCurrency || 'USD',
          location: userData.location || null,
          useCase: userData.useCase || 'personal',
          profileImage: userData.profileImage || null,
          createdAt: userData.createdAt?.toDate?.() || new Date(),
          preferences: userData.preferences || {
            currency: 'USD',
            language: 'en',
            notifications: {
              email: true,
              sms: true,
              push: true
            }
          },
          communityStats: userData.communityStats || null,
          detailedLocation: userData.detailedLocation || null,
          verificationStatus: userData.verificationStatus || 'unverified',
          verificationMethod: userData.verificationMethod || null,
          isPremium: userData.isPremium || false,
        };
      }
      return null;
    } catch (error) {
      console.error('❌ Failed to get user data:', error);
      return null;
    }
  }

  /**
   * Enable biometric authentication for user
   */
  async enableBiometricAuthentication(userId: string, settings?: any): Promise<AuthResult> {
    try {
      if (!userId) {
        return { success: false, error: 'User ID is required' };
      }

      const result = await biometricService.enableBiometric(userId, settings);
      
      if (result) {
        // Update auth state
        this.notifyListeners();
        return { success: true };
      } else {
        return { success: false, error: 'Failed to enable biometric authentication' };
      }
    } catch (error: any) {
      console.error('❌ Failed to enable biometric authentication:', error);
      return { 
        success: false, 
        error: 'Failed to enable biometric authentication' 
      };
    }
  }

  /**
   * Disable biometric authentication for user
   */
  async disableBiometricAuthentication(userId: string): Promise<AuthResult> {
    try {
      if (!userId) {
        return { success: false, error: 'User ID is required' };
      }

      const result = await biometricService.disableBiometric(userId);
      
      if (result) {
        // Update auth state
        this.notifyListeners();
        return { success: true };
      } else {
        return { success: false, error: 'Failed to disable biometric authentication' };
      }
    } catch (error: any) {
      console.error('❌ Failed to disable biometric authentication:', error);
      return { 
        success: false, 
        error: 'Failed to disable biometric authentication' 
      };
    }
  }

  /**
   * Authenticate using biometrics
   */
  async authenticateWithBiometric(reason?: string): Promise<AuthResult> {
    try {
      const biometricResult = await biometricService.authenticate(reason);
      
      if (biometricResult.success && biometricResult.authenticated) {
        // Biometric authentication successful
        return { 
          success: true, 
          biometricSupported: true,
          requiresBiometric: false 
        };
      } else {
        // Biometric authentication failed
        return { 
          success: false, 
          error: biometricResult.error || 'Biometric authentication failed',
          requiresBiometric: biometricResult.requiresFallback,
          biometricSupported: true
        };
      }
    } catch (error: any) {
      console.error('❌ Biometric authentication error:', error);
      return { 
        success: false, 
        error: 'Biometric authentication failed',
        requiresBiometric: true,
        biometricSupported: false
      };
    }
  }

  /**
   * Check if biometric authentication is available and enabled
   */
  async checkBiometricStatus(): Promise<{ available: boolean; enabled: boolean; type?: string }> {
    try {
      const capabilities = await biometricService.checkCapabilities();
      const enabled = await biometricService.isBiometricEnabled();
      
      return {
        available: capabilities.isAvailable,
        enabled: enabled,
        type: capabilities.biometricType
      };
    } catch (error: any) {
      console.error('❌ Failed to check biometric status:', error);
      return {
        available: false,
        enabled: false
      };
    }
  }

  /**
   * Get biometric settings
   */
  async getBiometricSettings(): Promise<any> {
    try {
      return await biometricService.getSettings();
    } catch (error: any) {
      console.error('❌ Failed to get biometric settings:', error);
      return null;
    }
  }

  /**
   * Update biometric settings
   */
  async updateBiometricSettings(userId: string, updates: any): Promise<AuthResult> {
    try {
      if (!userId) {
        return { success: false, error: 'User ID is required' };
      }

      const result = await biometricService.updateSettings(userId, updates);
      
      if (result) {
        return { success: true };
      } else {
        return { success: false, error: 'Failed to update biometric settings' };
      }
    } catch (error: any) {
      console.error('❌ Failed to update biometric settings:', error);
      return { 
        success: false, 
        error: 'Failed to update biometric settings' 
      };
    }
  }

  /**
   * Enable two-factor authentication
   */
  async enableTwoFactorAuthentication(userId: string, method: string, contactInfo: string): Promise<AuthResult> {
    try {
      if (!userId) {
        return { success: false, error: 'User ID is required' };
      }

      if (!method || !contactInfo) {
        return { success: false, error: 'Method and contact info are required' };
      }

      const result = await twoFactorAuthService.enableTwoFactor(userId, method as any, contactInfo);
      
      return {
        success: result.success,
        error: result.error,
        requiresBiometric: false,
        biometricSupported: false
      };
    } catch (error: any) {
      console.error('❌ Failed to enable 2FA:', error);
      return { 
        success: false, 
        error: 'Failed to enable 2FA' 
      };
    }
  }

  /**
   * Verify 2FA code and complete setup
   */
  async verifyTwoFactorSetup(userId: string, code: string): Promise<AuthResult> {
    try {
      if (!userId || !code) {
        return { success: false, error: 'User ID and code are required' };
      }

      const result = await twoFactorAuthService.verifyAndCompleteSetup(userId, code);
      
      return {
        success: result.success,
        error: result.error,
        requiresBiometric: false,
        biometricSupported: false
      };
    } catch (error: any) {
      console.error('❌ Failed to verify 2FA setup:', error);
      return { 
        success: false, 
        error: 'Failed to verify 2FA setup' 
      };
    }
  }

  /**
   * Disable two-factor authentication
   */
  async disableTwoFactorAuthentication(userId: string): Promise<AuthResult> {
    try {
      if (!userId) {
        return { success: false, error: 'User ID is required' };
      }

      const result = await twoFactorAuthService.disableTwoFactor(userId);
      
      return {
        success: result.success,
        error: result.error,
        requiresBiometric: false,
        biometricSupported: false
      };
    } catch (error: any) {
      console.error('❌ Failed to disable 2FA:', error);
      return { 
        success: false, 
        error: 'Failed to disable 2FA' 
      };
    }
  }

  /**
   * Verify 2FA code during login
   */
  async verifyTwoFactorCode(userId: string, code: string): Promise<AuthResult> {
    try {
      if (!userId || !code) {
        return { success: false, error: 'User ID and code are required' };
      }

      const result = await twoFactorAuthService.verifyTwoFactor(userId, code);
      
      return {
        success: result.success,
        error: result.error,
        requiresBiometric: false,
        biometricSupported: false
      };
    } catch (error: any) {
      console.error('❌ Failed to verify 2FA code:', error);
      return { 
        success: false, 
        error: 'Failed to verify 2FA code' 
      };
    }
  }

  /**
   * Check if 2FA is enabled
   */
  async isTwoFactorEnabled(): Promise<boolean> {
    try {
      return await twoFactorAuthService.isTwoFactorEnabled();
    } catch (error: any) {
      console.error('❌ Failed to check 2FA status:', error);
      return false;
    }
  }

  /**
   * Get 2FA settings
   */
  async getTwoFactorSettings(): Promise<any> {
    try {
      return await twoFactorAuthService.getSettings();
    } catch (error: any) {
      console.error('❌ Failed to get 2FA settings:', error);
      return null;
    }
  }

  /**
   * Get backup codes
   */
  async getBackupCodes(): Promise<any[]> {
    try {
      return await twoFactorAuthService.getBackupCodesForUser();
    } catch (error: any) {
      console.error('❌ Failed to get backup codes:', error);
      return [];
    }
  }

  /**
   * Analyze transaction for fraud
   */
  async analyzeTransactionForFraud(userId: string, transaction: any): Promise<any> {
    try {
      if (!userId || !transaction) {
        return { success: false, error: 'User ID and transaction data are required' };
      }

      const result = await fraudDetectionService.analyzeTransaction(userId, transaction);
      
      return {
        success: true,
        result: result
      };
    } catch (error: any) {
      console.error('❌ Failed to analyze transaction for fraud:', error);
      return { 
        success: false, 
        error: 'Failed to analyze transaction for fraud' 
      };
    }
  }

  /**
   * Get user fraud risk score
   */
  async getUserFraudRiskScore(userId: string): Promise<number> {
    try {
      if (!userId) {
        return 0;
      }

      return await fraudDetectionService.getUserRiskScore(userId);
    } catch (error: any) {
      console.error('❌ Failed to get user fraud risk score:', error);
      return 0;
    }
  }

  /**
   * Clear fraud detection data
   */
  async clearFraudDetectionData(): Promise<AuthResult> {
    try {
      await fraudDetectionService.clearFraudData();
      return { success: true };
    } catch (error: any) {
      console.error('❌ Failed to clear fraud detection data:', error);
      return { 
        success: false, 
        error: 'Failed to clear fraud detection data' 
      };
    }
  }

  /**
   * Create user session
   */
  async createUserSession(userId: string, deviceInfo: any, loginMethod: string = 'password', metadata: any = {}): Promise<AuthResult> {
    try {
      if (!userId) {
        return { success: false, error: 'User ID is required' };
      }

      const session = await sessionManagementService.createSession(userId, deviceInfo, loginMethod, metadata);
      
      return {
        success: true,
        user: { id: userId } as User, // Minimal user object for compatibility
      };
    } catch (error: any) {
      console.error('❌ Failed to create user session:', error);
      return { 
        success: false, 
        error: 'Failed to create user session' 
      };
    }
  }

  /**
   * Update session activity
   */
  async updateSessionActivity(activity: string, metadata?: any): Promise<AuthResult> {
    try {
      await sessionManagementService.updateSessionActivity(activity, metadata);
      return { success: true };
    } catch (error: any) {
      console.error('❌ Failed to update session activity:', error);
      return { 
        success: false, 
        error: 'Failed to update session activity' 
      };
    }
  }

  /**
   * Extend user session
   */
  async extendUserSession(minutes?: number): Promise<AuthResult> {
    try {
      const result = await sessionManagementService.extendSession(minutes);
      
      if (result) {
        return { success: true };
      } else {
        return { success: false, error: 'Failed to extend session' };
      }
    } catch (error: any) {
      console.error('❌ Failed to extend user session:', error);
      return { 
        success: false, 
        error: 'Failed to extend user session' 
      };
    }
  }

  /**
   * Terminate user session
   */
  async terminateUserSession(reason: string = 'user_logout'): Promise<AuthResult> {
    try {
      await sessionManagementService.terminateSession(reason);
      return { success: true };
    } catch (error: any) {
      console.error('❌ Failed to terminate user session:', error);
      return { 
        success: false, 
        error: 'Failed to terminate user session' 
      };
    }
  }

  /**
   * Suspend user session
   */
  async suspendUserSession(reason: string, severity: string = 'medium'): Promise<AuthResult> {
    try {
      await sessionManagementService.suspendSession(reason, severity as any);
      return { success: true };
    } catch (error: any) {
      console.error('❌ Failed to suspend user session:', error);
      return { 
        success: false, 
        error: 'Failed to suspend user session' 
      };
    }
  }

  /**
   * Check session validity
   */
  async isSessionValid(): Promise<boolean> {
    try {
      return await sessionManagementService.isSessionValid();
    } catch (error: any) {
      console.error('❌ Failed to check session validity:', error);
      return false;
    }
  }

  /**
   * Get current session info
   */
  async getCurrentSessionInfo(): Promise<any> {
    try {
      return sessionManagementService.getCurrentSession();
    } catch (error: any) {
      console.error('❌ Failed to get current session info:', error);
      return null;
    }
  }

  /**
   * Get active sessions for user
   */
  async getActiveUserSessions(userId: string): Promise<any[]> {
    try {
      if (!userId) {
        return [];
      }

      return await sessionManagementService.getActiveSessions(userId);
    } catch (error: any) {
      console.error('❌ Failed to get active user sessions:', error);
      return [];
    }
  }

  /**
   * Terminate all sessions for user
   */
  async terminateAllUserSessions(userId: string, reason: string = 'security_logout'): Promise<AuthResult> {
    try {
      if (!userId) {
        return { success: false, error: 'User ID is required' };
      }

      await sessionManagementService.terminateAllSessions(userId, reason);
      return { success: true };
    } catch (error: any) {
      console.error('❌ Failed to terminate all user sessions:', error);
      return { 
        success: false, 
        error: 'Failed to terminate all user sessions' 
      };
    }
  }

  /**
   * Update session settings
   */
  async updateSessionSettings(userId: string, updates: any): Promise<AuthResult> {
    try {
      if (!userId) {
        return { success: false, error: 'User ID is required' };
      }

      const result = await sessionManagementService.updateSessionSettings(userId, updates);
      
      if (result) {
        return { success: true };
      } else {
        return { success: false, error: 'Failed to update session settings' };
      }
    } catch (error: any) {
      console.error('❌ Failed to update session settings:', error);
      return { 
        success: false, 
        error: 'Failed to update session settings' 
      };
    }
  }

  /**
   * Get session settings
   */
  async getSessionSettings(): Promise<any> {
    try {
      return await sessionManagementService.getSessionSettings();
    } catch (error: any) {
      console.error('❌ Failed to get session settings:', error);
      return null;
    }
  }

  /**
   * Clear session data
   */
  async clearSessionData(): Promise<AuthResult> {
    try {
      await sessionManagementService.clearSessionData();
      return { success: true };
    } catch (error: any) {
      console.error('❌ Failed to clear session data:', error);
      return { 
        success: false, 
        error: 'Failed to clear session data' 
      };
    }
  }
}

export const authService = AuthService.getInstance();
