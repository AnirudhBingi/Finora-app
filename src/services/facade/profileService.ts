import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateEmail,
  updatePassword,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { getAuth, getFirestore } from '../../lib/firebase';
import { User } from '../../types/user';

export interface AuthResult {
  success: boolean;
  user?: User | null;
  error?: string;
  message?: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  currentUser: User | null;
  onboardingCompleted: boolean | null;
  isLoading: boolean;
}

type AuthListener = (state: AuthState) => void;
type Unsubscribe = () => void;

// Lazy getters to avoid blocking module initialization
const getAuthInstance = () => {
  try {
    return getAuth();
  } catch (error) {
    console.error('❌ Failed to get auth instance:', error);
    throw error;
  }
};

const getFirestoreInstance = () => {
  try {
    return getFirestore();
  } catch (error) {
    console.error('❌ Failed to get firestore instance:', error);
    throw error;
  }
};

const CREDENTIALS_KEY = 'auth.credentials';
const AUTO_LOGIN_KEY = 'auth.autoLogin';
const BIOMETRIC_KEY = 'auth.biometricSettings';
const TWO_FACTOR_KEY = 'auth.twoFactorSettings';
const THEME_KEY = 'app_theme';

const toDate = (value?: Date | Timestamp | string): Date => {
  if (!value) {
    return new Date();
  }

  if (value instanceof Date) {
    return value;
  }

  if (value instanceof Timestamp) {
    return value.toDate();
  }

  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? new Date() : new Date(parsed);
  }

  if (typeof (value as any)?.toDate === 'function') {
    return (value as any).toDate();
  }

  return new Date();
};

const sanitizeUserPayload = (payload: Partial<User>): Partial<User> => {
  const sanitized = { ...payload };

  if (sanitized.createdAt) {
    sanitized.createdAt = toDate(sanitized.createdAt);
  }

  if (sanitized.joinedAt) {
    sanitized.joinedAt = toDate(sanitized.joinedAt);
  }

  if (sanitized.communityStats?.lastActiveAt) {
    sanitized.communityStats.lastActiveAt = toDate(sanitized.communityStats.lastActiveAt);
  }

  return sanitized;
};

const buildUser = (firebaseUser: FirebaseUser, docData?: any): User => {
  const normalized = docData ? sanitizeUserPayload(docData) : {};
  const createdAt =
    normalized.createdAt ??
    (firebaseUser.metadata?.creationTime ? new Date(firebaseUser.metadata.creationTime) : new Date());

  return {
    id: firebaseUser.uid,
    name:
      normalized.name ??
      firebaseUser.displayName ??
      firebaseUser.email?.split('@')[0] ??
      'New User',
    email: normalized.email ?? firebaseUser.email ?? 'unknown@example.com',
    profilePicture: normalized.profilePicture ?? firebaseUser.photoURL ?? undefined,
    phoneNumber: normalized.phoneNumber ?? firebaseUser.phoneNumber ?? undefined,
    avatar: normalized.avatar,
    isActive: normalized.isActive ?? true,
    joinedAt: normalized.joinedAt ?? createdAt,
    phone: normalized.phone,
    preferredCurrency: normalized.preferredCurrency,
    homeCurrency: normalized.homeCurrency,
    location: normalized.location,
    useCase: normalized.useCase,
    profileImage: normalized.profileImage ?? normalized.profilePicture ?? firebaseUser.photoURL ?? null,
    preferences: normalized.preferences,
    communityStats: normalized.communityStats,
    detailedLocation: normalized.detailedLocation,
    verificationStatus: normalized.verificationStatus,
    verificationMethod: normalized.verificationMethod,
    isPremium: normalized.isPremium,
    createdAt,
  };
};

const ensureUserDocument = async (firebaseUser: FirebaseUser, overrides?: Partial<User>) => {
  const firestoreInstance = getFirestoreInstance();
  const userRef = doc(firestoreInstance, 'users', firebaseUser.uid);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    const payload = {
      id: firebaseUser.uid,
      name:
        overrides?.name ??
        firebaseUser.displayName ??
        firebaseUser.email?.split('@')[0] ??
        'New User',
      email: firebaseUser.email ?? overrides?.email ?? 'unknown@example.com',
      // ✅ CRITICAL: Sync verification status from Firebase Auth
      emailVerified: firebaseUser.emailVerified ?? false,
      phoneNumber: firebaseUser.phoneNumber ?? overrides?.phoneNumber ?? undefined,
      createdAt: serverTimestamp(),
      joinedAt: serverTimestamp(),
      isActive: true,
      location: overrides?.location ?? null,
      preferences: overrides?.preferences ?? {},
      profileImage: overrides?.profileImage ?? firebaseUser.photoURL ?? null,
      onboardingCompleted: false,
      ...overrides,
    };

    await setDoc(userRef, payload, { merge: true });
    return payload;
  }

  // ✅ CRITICAL: Sync verification status from Firebase Auth to Firestore
  const updates: any = {};
  if (firebaseUser.emailVerified !== undefined && snapshot.data()?.emailVerified !== firebaseUser.emailVerified) {
    updates.emailVerified = firebaseUser.emailVerified;
  }
  if (firebaseUser.phoneNumber && !snapshot.data()?.phoneNumber) {
    updates.phoneNumber = firebaseUser.phoneNumber;
  }
  if (Object.keys(updates).length > 0) {
    updates.updatedAt = serverTimestamp();
    await updateDoc(userRef, updates);
  }

  return snapshot.data();
};

const fetchUserDocument = async (userId: string): Promise<User | null> => {
  if (!userId) {
    return null;
  }

  const firestoreInstance = getFirestoreInstance();
  const userRef = doc(firestoreInstance, 'users', userId);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    return null;
  }

  const authInstance = getAuthInstance();
  const firebaseUser = authInstance.currentUser;
  if (!firebaseUser || firebaseUser.uid !== userId) {
    // Build user from stored data when firebase auth instance is missing (e.g., admin lookups)
    const storedData = sanitizeUserPayload(snapshot.data());
    return {
      id: userId,
      name: storedData.name ?? 'User',
      email: storedData.email ?? 'unknown@example.com',
      createdAt: storedData.createdAt ?? new Date(),
      ...storedData,
    } as User;
  }

  return buildUser(firebaseUser, snapshot.data());
};

class FirebaseBackedAuthService {
  private state: AuthState = {
    isAuthenticated: false,
    currentUser: null,
    onboardingCompleted: null,
    isLoading: false,
  };

  private listeners = new Set<AuthListener>();
  private biometricSettings: any = null;
  private twoFactorSettings: any = null;
  private twoFactorEnabled = false;
  private backupCodes: string[] = [];

  constructor() {
    // Don't block module initialization - run everything asynchronously
    // Use requestIdleCallback or setTimeout to defer initialization
    if (typeof requestIdleCallback !== 'undefined') {
      requestIdleCallback(() => {
        this.initializeAsync();
      });
    } else {
      // Fallback for React Native
      setTimeout(() => {
        this.initializeAsync();
      }, 200); // Longer delay to ensure Firebase is fully ready
    }
  }

  private initializeAsync() {
    // Restore security settings asynchronously
    Promise.resolve().then(() => {
      this.restorePersistedSecuritySettings().catch((error) => {
        console.warn('⚠️ Failed to restore security settings:', error);
      });
    });
    
    // Attach listener asynchronously to avoid blocking module initialization
    try {
      this.attachAuthListener();
    } catch (error) {
      console.error('❌ Failed to attach auth listener:', error);
      // Retry after a delay if it fails
      setTimeout(() => {
        try {
          this.attachAuthListener();
        } catch (retryError) {
          console.error('❌ Failed to attach auth listener on retry:', retryError);
        }
      }, 1000);
    }
  }

  private notify() {
    for (const listener of this.listeners) {
      listener({ ...this.state });
    }
  }

  private async restorePersistedSecuritySettings() {
    try {
      const [biometricRaw, twoFactorRaw] = await Promise.all([
        AsyncStorage.getItem(BIOMETRIC_KEY),
        AsyncStorage.getItem(TWO_FACTOR_KEY),
      ]);

      this.biometricSettings = biometricRaw ? JSON.parse(biometricRaw) : null;
      const parsedTwoFactor = twoFactorRaw ? JSON.parse(twoFactorRaw) : null;
      if (parsedTwoFactor) {
        this.twoFactorEnabled = Boolean(parsedTwoFactor.enabled);
        this.twoFactorSettings = parsedTwoFactor.settings ?? null;
        this.backupCodes = parsedTwoFactor.backupCodes ?? [];
      }
    } catch (error) {
      console.warn('⚠️ Failed to restore security settings:', error);
    }
  }

  private attachAuthListener() {
    // Get auth instance lazily to avoid blocking
    let authInstance;
    try {
      authInstance = getAuthInstance();
    } catch (error) {
      console.error('❌ Failed to get auth instance for listener:', error);
      return; // Can't attach listener without auth
    }

    onAuthStateChanged(authInstance, (firebaseUser) => {
      // Don't block - handle async operations in background
      if (firebaseUser) {
        // Set state immediately to unblock UI
        this.state = {
          isAuthenticated: true,
          currentUser: buildUser(firebaseUser, null), // Temporary user object
          onboardingCompleted: null,
          isLoading: false,
        };
        this.notify();

        // Load full user data asynchronously without blocking
        ensureUserDocument(firebaseUser)
          .then((docData) => {
            const user = buildUser(firebaseUser, docData);
            this.state = {
              isAuthenticated: true,
              currentUser: user,
              onboardingCompleted: Boolean(docData?.onboardingCompleted ?? false),
              isLoading: false,
            };
            this.notify();
          })
          .catch((error) => {
            console.error('❌ Failed to hydrate user profile:', error);
            // Keep the temporary user object, don't reset to null
            this.state = {
              ...this.state,
              onboardingCompleted: false,
              isLoading: false,
            };
            this.notify();
          });
      } else {
        this.state = {
          isAuthenticated: false,
          currentUser: null,
          onboardingCompleted: false,
          isLoading: false,
        };
        this.notify();
      }
    });
  }

  onAuthStateChanged(listener: AuthListener): Unsubscribe {
    this.listeners.add(listener);
    listener({ ...this.state });
    return () => this.listeners.delete(listener);
  }

  private updateState(partial: Partial<AuthState>) {
    this.state = { ...this.state, ...partial };
    this.notify();
  }

  private async persistCredentials(payload: { email: string; rememberMe: boolean }) {
    await AsyncStorage.setItem(CREDENTIALS_KEY, JSON.stringify(payload));
  }

  signIn = async (email: string, password: string): Promise<AuthResult> => {
    this.updateState({ isLoading: true });
    try {
      const authInstance = getAuthInstance();
      const credential = await signInWithEmailAndPassword(authInstance, email, password);
      const docData = await ensureUserDocument(credential.user);
      const user = buildUser(credential.user, docData);
      this.updateState({
        isAuthenticated: true,
        currentUser: user,
        onboardingCompleted: Boolean(docData?.onboardingCompleted ?? false),
        isLoading: false,
      });
      return { success: true, user };
    } catch (error) {
      this.updateState({ isLoading: false });
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Sign in failed',
      };
    }
  };

  signUp = async (email: string, password: string, name: string, userData?: Partial<User>): Promise<AuthResult> => {
    this.updateState({ isLoading: true });
    try {
      const authInstance = getAuthInstance();
      const credential = await createUserWithEmailAndPassword(authInstance, email, password);
      await updateProfile(credential.user, { displayName: name });

      const payload = {
        name,
        email,
        ...userData,
        onboardingCompleted: false,
      };

      const docData = await ensureUserDocument(credential.user, payload);
      const user = buildUser(credential.user, docData);

      this.updateState({
        isAuthenticated: true,
        currentUser: user,
        onboardingCompleted: false,
        isLoading: false,
      });

      await sendEmailVerification(credential.user).catch(() => undefined);

      return { success: true, user };
    } catch (error) {
      this.updateState({ isLoading: false });
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Sign up failed',
      };
    }
  };

  signOut = async (): Promise<void> => {
    this.updateState({ isLoading: true });
    try {
      const authInstance = getAuthInstance();
      await firebaseSignOut(authInstance);
    } finally {
      this.updateState({
        isAuthenticated: false,
        currentUser: null,
        onboardingCompleted: false,
        isLoading: false,
      });
    }
  };

  resetPassword = async (email: string): Promise<AuthResult> => {
    try {
      // Use account recovery service for enhanced recovery with rate limiting
      const { accountRecoveryService } = await import('./internal/auth/accountRecoveryService');
      const result = await accountRecoveryService.recoverViaEmail(email);
      
      if (result.success) {
        return { success: true, message: result.message || 'Password reset email sent' };
      }
      
      return {
        success: false,
        error: result.error || 'Password reset failed',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Password reset failed',
      };
    }
  };

  completeOnboarding = async (): Promise<void> => {
    const authInstance = getAuthInstance();
    const currentUser = authInstance.currentUser;
    if (!currentUser) return;

    const firestoreInstance = getFirestoreInstance();
    const userRef = doc(firestoreInstance, 'users', currentUser.uid);
    await setDoc(
      userRef,
      {
        onboardingCompleted: true,
        onboardingCompletedAt: serverTimestamp(),
      },
      { merge: true },
    );

    this.updateState({ onboardingCompleted: true });
  };

  signInWithCredentials = async (email: string, password: string, rememberMe = false): Promise<AuthResult> => {
    const result = await this.signIn(email, password);
    if (result.success && rememberMe) {
      await this.persistCredentials({ email, rememberMe });
    }
    return result;
  };

  attemptAutoLogin = async (): Promise<AuthResult> => {
    const authInstance = getAuthInstance();
    const current = authInstance.currentUser;
    if (!current) {
      return { success: false };
    }

    const docData = await ensureUserDocument(current);
    const user = buildUser(current, docData);
    this.updateState({
      isAuthenticated: true,
      currentUser: user,
      onboardingCompleted: Boolean(docData?.onboardingCompleted ?? false),
    });
    return { success: true, user };
  };

  saveCredentials = async (email: string, _password: string, rememberMe = false): Promise<void> => {
    await this.persistCredentials({ email, rememberMe });
    await AsyncStorage.setItem(AUTO_LOGIN_KEY, JSON.stringify({ enabled: rememberMe }));
  };

  clearSavedCredentials = async (): Promise<void> => {
    await Promise.all([
      AsyncStorage.removeItem(CREDENTIALS_KEY),
      AsyncStorage.removeItem(AUTO_LOGIN_KEY),
    ]);
  };

  setAutoLogin = async (enabled: boolean): Promise<void> => {
    await AsyncStorage.setItem(AUTO_LOGIN_KEY, JSON.stringify({ enabled }));
  };

  isAutoLoginEnabled = async (): Promise<boolean> => {
    const payload = await AsyncStorage.getItem(AUTO_LOGIN_KEY);
    if (!payload) return false;
    try {
      const parsed = JSON.parse(payload);
      return Boolean(parsed.enabled);
    } catch {
      return false;
    }
  };

  updateUserProfile = async (userId: string, updates: Partial<User>): Promise<AuthResult> => {
    const authInstance = getAuthInstance();
    const currentUser = authInstance.currentUser;
    if (!currentUser || currentUser.uid !== userId) {
      return { success: false, error: 'Not authorized to update this user' };
    }

    try {
      const sanitized = sanitizeUserPayload(updates);
      const firestoreInstance = getFirestoreInstance();
      const userRef = doc(firestoreInstance, 'users', userId);
      await setDoc(userRef, { ...sanitized, updatedAt: serverTimestamp() }, { merge: true });

      if (sanitized.name || sanitized.profileImage || sanitized.profilePicture) {
        await updateProfile(currentUser, {
          displayName: sanitized.name ?? currentUser.displayName ?? undefined,
          photoURL: sanitized.profileImage ?? sanitized.profilePicture ?? currentUser.photoURL ?? undefined,
        }).catch(() => undefined);
      }

      const freshDoc = await getDoc(userRef);
      const user = buildUser(currentUser, freshDoc.data());
      this.updateState({ currentUser: user });

      return { success: true, user };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Profile update failed',
      };
    }
  };

  getUserData = async (userId: string): Promise<User | null> => {
    try {
      return await fetchUserDocument(userId);
    } catch (error) {
      console.error('❌ Failed to fetch user data:', error);
      return null;
    }
  };

  getCurrentUser = () => this.state.currentUser;

  enableBiometricAuthentication = async (_userId: string, settings?: any): Promise<AuthResult> => {
    try {
      const { LocalAuthentication } = await import('expo-local-authentication');
      
      // Check if biometric hardware is available
      const compatible = await LocalAuthentication.hasHardwareAsync();
      if (!compatible) {
        return { success: false, error: 'Biometric authentication is not available on this device' };
      }

      // Check if biometrics are enrolled
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!enrolled) {
        return { success: false, error: 'No biometric credentials enrolled. Please set up Face ID, Touch ID, or fingerprint in your device settings.' };
      }

      // Test authentication to ensure it works
      const testResult = await LocalAuthentication.authenticateAsync({
        promptMessage: settings?.prompt || 'Enable biometric authentication',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });

      if (!testResult.success) {
        return { success: false, error: 'Biometric authentication test failed' };
      }

      // Save settings
      this.biometricSettings = settings ?? { prompt: 'Authenticate to access your account' };
      await AsyncStorage.setItem(BIOMETRIC_KEY, JSON.stringify(this.biometricSettings));
      
      return { success: true, user: this.state.currentUser };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to enable biometric authentication',
      };
    }
  };

  disableBiometricAuthentication = async (): Promise<AuthResult> => {
    try {
      this.biometricSettings = null;
      await AsyncStorage.removeItem(BIOMETRIC_KEY);
      return { success: true, user: this.state.currentUser };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to disable biometric authentication',
      };
    }
  };

  authenticateWithBiometric = async (): Promise<AuthResult> => {
    try {
      const { LocalAuthentication } = await import('expo-local-authentication');
      
      // Check if biometric is enabled
      if (!this.biometricSettings) {
        return { success: false, error: 'Biometric authentication is not enabled' };
      }

      // Check if user is already authenticated (we need credentials to authenticate)
      if (!this.state.currentUser) {
        return { success: false, error: 'No user session found. Please sign in first.' };
      }

      // Check hardware availability
      const compatible = await LocalAuthentication.hasHardwareAsync();
      if (!compatible) {
        return { success: false, error: 'Biometric authentication is not available on this device' };
      }

      // Check if enrolled
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!enrolled) {
        return { success: false, error: 'No biometric credentials enrolled' };
      }

      // Get supported authentication types
      const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
      const biometricType = supportedTypes.includes(1) ? 'Face ID' : supportedTypes.includes(2) ? 'Touch ID' : 'Fingerprint';

      // Authenticate with biometric
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: this.biometricSettings.prompt || 'Authenticate to access your account',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
        fallbackLabel: 'Use passcode',
      });

      if (!result.success) {
        if (result.error === 'user_cancel') {
          return { success: false, error: 'Biometric authentication was cancelled' };
        }
        return { success: false, error: `Biometric authentication failed: ${result.error || 'Unknown error'}` };
      }

      // Authentication successful, return current user
      return { success: true, user: this.state.currentUser };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Biometric authentication failed',
      };
    }
  };

  checkBiometricStatus = async () => {
    try {
      const { LocalAuthentication } = await import('expo-local-authentication');
      
      const compatible = await LocalAuthentication.hasHardwareAsync();
      if (!compatible) {
        return { available: false, enabled: false };
      }

      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!enrolled) {
        return { available: true, enabled: false, type: 'not_enrolled' };
      }

      const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
      let type = 'Unknown';
      if (supportedTypes.includes(1)) {
        type = 'Face ID';
      } else if (supportedTypes.includes(2)) {
        type = 'Touch ID';
      } else if (supportedTypes.includes(3)) {
        type = 'Fingerprint';
      }

      return {
        available: true,
        enabled: Boolean(this.biometricSettings),
        type,
      };
    } catch (error) {
      console.error('❌ Failed to check biometric status:', error);
      return { available: false, enabled: false };
    }
  };

  getBiometricSettings = async () => this.biometricSettings ?? {};

  updateBiometricSettings = async (_userId: string, updates: any): Promise<AuthResult> => {
    this.biometricSettings = { ...(this.biometricSettings ?? {}), ...updates };
    await AsyncStorage.setItem(BIOMETRIC_KEY, JSON.stringify(this.biometricSettings));
    return { success: true };
  };

  enableTwoFactorAuthentication = async (userId: string, method: string, contactInfo: string): Promise<AuthResult> => {
    const authInstance = getAuthInstance();
    const currentUser = authInstance.currentUser;
    if (!currentUser || currentUser.uid !== userId) {
      return { success: false, error: 'User not authenticated' };
    }

    this.twoFactorEnabled = true;
    this.twoFactorSettings = { method, contactInfo };
    this.backupCodes = Array.from({ length: 8 }).map(
      (_, idx) => `CODE-${idx + 1}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    );

    // Save to AsyncStorage
    await AsyncStorage.setItem(
      TWO_FACTOR_KEY,
      JSON.stringify({
        enabled: true,
        settings: this.twoFactorSettings,
        backupCodes: this.backupCodes,
      }),
    );

    // ✅ CRITICAL: Save to Firestore user document for reliability scoring
    try {
      const firestoreInstance = getFirestoreInstance();
      await updateDoc(doc(firestoreInstance, 'users', userId), {
        twoFactorEnabled: true,
        securitySettings: {
          twoFactorEnabled: true,
          twoFactorMethod: method,
          twoFactorContactInfo: contactInfo,
          updatedAt: serverTimestamp(),
        },
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.warn('⚠️ Failed to save 2FA to Firestore:', error);
      // Continue anyway - AsyncStorage is saved
    }

    return { success: true };
  };

  verifyTwoFactorSetup = async (): Promise<AuthResult> => ({ success: true });

  disableTwoFactorAuthentication = async (): Promise<AuthResult> => {
    const authInstance = getAuthInstance();
    const currentUser = authInstance.currentUser;
    if (!currentUser) {
      return { success: false, error: 'User not authenticated' };
    }

    this.twoFactorEnabled = false;
    this.twoFactorSettings = null;
    this.backupCodes = [];
    
    // Save to AsyncStorage
    await AsyncStorage.setItem(
      TWO_FACTOR_KEY,
      JSON.stringify({ enabled: false, settings: null, backupCodes: [] }),
    );

    // ✅ CRITICAL: Update Firestore user document
    try {
      const firestoreInstance = getFirestoreInstance();
      await updateDoc(doc(firestoreInstance, 'users', currentUser.uid), {
        twoFactorEnabled: false,
        securitySettings: {
          twoFactorEnabled: false,
          updatedAt: serverTimestamp(),
        },
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.warn('⚠️ Failed to update 2FA in Firestore:', error);
      // Continue anyway - AsyncStorage is saved
    }

    return { success: true };
  };

  verifyTwoFactorCode = async (): Promise<AuthResult> => ({ success: true });

  isTwoFactorEnabled = async (): Promise<boolean> => this.twoFactorEnabled;

  getTwoFactorSettings = async () => this.twoFactorSettings ?? { method: 'totp', enabled: false };

  getBackupCodes = async () => this.backupCodes;

  changePassword = async (_currentPassword: string, newPassword: string): Promise<AuthResult> => {
    const authInstance = getAuthInstance();
    const currentUser = authInstance.currentUser;
    if (!currentUser) {
      return { success: false, error: 'No active user' };
    }

    try {
      await updatePassword(currentUser, newPassword);
      return { success: true, user: this.state.currentUser };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to change password',
      };
    }
  };

  changeEmail = async (newEmail: string, currentPassword: string): Promise<AuthResult> => {
    const authInstance = getAuthInstance();
    const currentUser = authInstance.currentUser;
    if (!currentUser || !currentUser.email) {
      return { success: false, error: 'No active user' };
    }

    try {
      const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
      await reauthenticateWithCredential(currentUser, credential);
      await updateEmail(currentUser, newEmail);
      const firestoreInstance = getFirestoreInstance();
      await updateDoc(doc(firestoreInstance, 'users', currentUser.uid), {
        email: newEmail,
        updatedAt: serverTimestamp(),
      });

      const refreshedUser = await this.getUserData(currentUser.uid);
      this.updateState({ currentUser: refreshedUser });

      return { success: true, user: refreshedUser };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to change email',
      };
    }
  };

  deleteAccount = async (password: string): Promise<AuthResult> => {
    const authInstance = getAuthInstance();
    const currentUser = authInstance.currentUser;
    if (!currentUser || !currentUser.email) {
      return { success: false, error: 'No active user' };
    }

    try {
      const credential = EmailAuthProvider.credential(currentUser.email, password);
      await reauthenticateWithCredential(currentUser, credential);
      await deleteUser(currentUser);
      const firestoreInstance = getFirestoreInstance();
      await updateDoc(doc(firestoreInstance, 'users', currentUser.uid), {
        isActive: false,
        deletedAt: serverTimestamp(),
      }).catch(() => undefined);

      this.updateState({
        isAuthenticated: false,
        currentUser: null,
        onboardingCompleted: false,
      });

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete account',
      };
    }
  };
}

const authService = new FirebaseBackedAuthService();

const userApi = {
  async update(userId: string, updates: Partial<User>) {
    const authInstance = getAuthInstance();
    if (authInstance.currentUser?.uid === userId) {
      const result = await authService.updateUserProfile(userId, updates);
      return result.user ?? null;
    }

    const firestoreInstance = getFirestoreInstance();
    const userRef = doc(firestoreInstance, 'users', userId);
    await setDoc(userRef, { ...sanitizeUserPayload(updates), updatedAt: serverTimestamp() }, { merge: true });
    return fetchUserDocument(userId);
  },
  async get(userId: string) {
    return fetchUserDocument(userId);
  },
};

const preferences = {
  async update(userId: string, updates: Record<string, unknown>) {
    const firestoreInstance = getFirestoreInstance();
    const userRef = doc(firestoreInstance, 'users', userId);
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };

    Object.entries(updates).forEach(([key, value]) => {
      payload[`preferences.${key}`] = value;
    });

    await setDoc(userRef, payload, { merge: true });
  },
  async updateCurrency(userId: string, currency: string) {
    await this.update(userId, { currency });
  },
  async updateHomeCurrency(userId: string, currency: string) {
    await this.update(userId, { homeCurrency: currency });
  },
  async updateLanguage(userId: string, language: string) {
    await this.update(userId, { language });
  },
  async updateThemePreference(userId: string, themePreference: string) {
    await this.update(userId, { themePreference });
  },
  async updateAccessibility(userId: string, accessibility: unknown) {
    await this.update(userId, { accessibility });
  },
  async updateNotifications(userId: string, notifications: unknown) {
    await this.update(userId, { notifications });
  },
  get: async (userId: string) => {
    const user = await fetchUserDocument(userId);
    return user?.preferences ?? null;
  },
};

const theme = {
  async saveLocal(themeValue: string) {
    await AsyncStorage.setItem(THEME_KEY, themeValue);
  },
};

export const profileService = {
  auth: authService,
  user: userApi,
  preferences,
  theme,
};

export type { User };

export default profileService;