import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  signInAnonymously,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { db, getAuthInstance } from "./firebase";
import { User } from "../types";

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
      console.error("Failed to check onboarding status:", error);
    }
  }

  private setupAuthStateListener() {
    onAuthStateChanged(this.auth, async (user) => {
      console.log("🔐 Firebase Auth state changed:", user ? `User: ${user.email || user.uid}` : "No user");

      this.currentUser = user;

      if (user) {
        console.log("✅ User authenticated:", user.email || user.uid);
        await this.updateUserLastActive(user.uid);
      } else {
        console.log("👋 User signed out - clearing state");
      }

      await this.notifyListeners();
    });
  }

  private async notifyListeners() {
    let currentUser = null;
    if (this.currentUser) {
      try {
        currentUser = await this.mapFirebaseUserToAppUser(this.currentUser);
      } catch (error) {
        console.warn("⚠️ Failed to map user data:", error);
      }
    }

    const state: AuthState = {
      isAuthenticated: !!this.currentUser,
      currentUser: currentUser,
      isLoading: false,
      onboardingCompleted: this.onboardingCompleted,
    };

    this.authStateListeners.forEach((listener) => listener(state));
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
        notifications: true,
        privacySettings: {
          showInCommunity: true,
          showDependencyScore: true,
          showActivityLevel: true,
          allowSearchByEmailName: true,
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
      const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
      const user = userCredential.user;

      // Update last active timestamp
      await this.updateUserLastActive(user.uid);

      return {
        success: true,
        user: await this.mapFirebaseUserToAppUser(user),
      };
    } catch (error: any) {
      console.error("❌ Sign in failed:", error);
      return {
        success: false,
        error: this.getUserFriendlyErrorMessage(error.code),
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
        name: name, // Use 'name' instead of 'displayName' to match User interface
        createdAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
        isActive: true,
        preferences: {
          currency: "USD",
          language: "en",
          notifications: true,
          privacySettings: {
            showInCommunity: true,
            showDependencyScore: true,
            showActivityLevel: true,
            allowSearchByEmailName: true,
          },
        },
      });

      return {
        success: true,
        user: await this.mapFirebaseUserToAppUser(user),
      };
    } catch (error: any) {
      console.error("❌ Sign up failed:", error);
      return {
        success: false,
        error: this.getUserFriendlyErrorMessage(error.code),
      };
    }
  }

  public async signOut(): Promise<void> {
    try {
      await signOut(this.auth);
      console.log("✅ User signed out successfully");
    } catch (error) {
      console.error("❌ Sign out failed:", error);
      throw error;
    }
  }

  public async resetPassword(email: string): Promise<AuthResult> {
    try {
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

  public async signInAsGuest(): Promise<AuthResult> {
    try {
      const cred = await signInAnonymously(this.auth);
      const user = cred.user;

      // Create minimal user document if missing
      const userDoc = await getDoc(doc(db, "users", user.uid));
      if (!userDoc.exists()) {
        await this.createUserDocument(user.uid, {
          email: null,
          name: "Demo User", // Use 'name' instead of 'displayName'
          createdAt: serverTimestamp(),
          lastActiveAt: serverTimestamp(),
          isActive: true,
          preferences: {
            currency: "USD",
            language: "en",
            notifications: true,
          },
        });
      }

      return {
        success: true,
        user: await this.mapFirebaseUserToAppUser(user),
      };
    } catch (error: any) {
      console.error("❌ Guest sign in failed:", error);
      return {
        success: false,
        error: this.getUserFriendlyErrorMessage(error.code),
      };
    }
  }

  public async completeOnboarding(): Promise<void> {
    try {
      await this.setOnboardingStatus(true);
      this.onboardingCompleted = true;
      this.notifyListeners();
      console.log("✅ Onboarding completed");
    } catch (error) {
      console.error("❌ Failed to complete onboarding:", error);
      throw error;
    }
  }

  public async getOnboardingStatus(): Promise<boolean> {
    try {
      const status = await this.getOnboardingStatusFromStorage();
      return status === "true";
    } catch (error) {
      console.error("❌ Failed to get onboarding status:", error);
      return false;
    }
  }

  // Private helper methods
  private async createUserDocument(userId: string, userData: any): Promise<void> {
    try {
      const userRef = doc(db, "users", userId);
      await setDoc(userRef, {
        ...userData,
        id: userId,
        createdAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      });
      console.log("✅ User document created successfully");
    } catch (error) {
      console.error("❌ Failed to create user document:", error);
      throw error;
    }
  }

  private async updateUserLastActive(userId: string): Promise<void> {
    try {
      const userRef = doc(db, "users", userId);
      await setDoc(userRef, { lastActiveAt: serverTimestamp() }, { merge: true });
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
        return {
          id: firebaseUser.uid,
          name:
            userData.name ||
            userData.displayName ||
            firebaseUser.displayName ||
            firebaseUser.email?.split("@")[0] ||
            "User",
          email: userData.email || firebaseUser.email || "",
          profilePicture: userData.profilePicture || firebaseUser.photoURL,
          createdAt: userData.createdAt?.toDate() || new Date(),
          joinedAt: userData.joinedAt?.toDate() || new Date(),
          isActive: userData.isActive ?? true,
          preferences: userData.preferences || {
            currency: "USD",
            language: "en",
            notifications: true,
            privacySettings: {
              showInCommunity: true,
              showDependencyScore: true,
              showActivityLevel: true,
              allowSearchByEmail: true,
            },
          },
        };
      }
    } catch (error) {
      console.warn("⚠️ Failed to fetch user document from Firestore:", error);
    }

    // Fallback to basic user data if Firestore fetch fails
    return {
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
        notifications: true,
        privacySettings: {
          showInCommunity: true,
          showDependencyScore: true,
          showActivityLevel: true,
          allowSearchByEmail: true,
        },
      },
    };
  }

  private getUserFriendlyErrorMessage(errorCode: string): string {
    switch (errorCode) {
      case "auth/user-not-found":
        return "No account found with this email address";
      case "auth/wrong-password":
        return "Incorrect password";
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
      default:
        return "An error occurred. Please try again";
    }
  }

  private async setOnboardingStatus(completed: boolean): Promise<void> {
    try {
      const AsyncStorage = await import("@react-native-async-storage/async-storage");
      await AsyncStorage.default.setItem("onboarding_completed", completed ? "true" : "false");
    } catch (error) {
      console.error("❌ Failed to set onboarding status:", error);
      throw error;
    }
  }

  private async getOnboardingStatusFromStorage(): Promise<string | null> {
    try {
      const AsyncStorage = await import("@react-native-async-storage/async-storage");
      return await AsyncStorage.default.getItem("onboarding_completed");
    } catch (error) {
      console.error("❌ Failed to get onboarding status from storage:", error);
      return null;
    }
  }
}

export const authService = AuthService.getInstance();
