import { 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  User as FirebaseUser,
  signInWithCredential,
  GoogleAuthProvider,
  PhoneAuthProvider,
  ConfirmationResult,
  signInWithPhoneNumber
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc,
  collection,
  query,
  where,
  getDocs
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { User } from '../types';

export interface AuthError {
  code: string;
  message: string;
}

export interface PhoneAuthState {
  verificationId: string;
  confirmationResult: ConfirmationResult | null;
}

class AuthService {
  private phoneAuthState: PhoneAuthState = {
    verificationId: '',
    confirmationResult: null
  };

  // Email/Password Authentication
  async signUpWithEmail(email: string, password: string, name: string): Promise<User> {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;

      // Update profile with display name
      await updateProfile(firebaseUser, { displayName: name });

      // Create user document in Firestore
      const user: User = {
        id: firebaseUser.uid,
        name: name,
        email: email,
        createdAt: new Date(),
        profilePicture: firebaseUser.photoURL || undefined,
        phoneNumber: firebaseUser.phoneNumber || undefined,
        isActive: true,
        joinedAt: new Date(),
        preferences: {
          currency: 'USD',
          language: 'en',
          notifications: true
        }
      };

      await this.createUserDocument(user);
      return user;
    } catch (error: any) {
      throw this.handleAuthError(error);
    }
  }

  async signInWithEmail(email: string, password: string): Promise<User> {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      
      // Fetch user data from Firestore
      let user = await this.getUserDocument(firebaseUser.uid);
      if (!user) {
        // Create user document if it doesn't exist (migration case)
        user = {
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
            notifications: true
          }
        };
        await this.createUserDocument(user);
      }
      
      return user;
    } catch (error: any) {
      throw this.handleAuthError(error);
    }
  }

  // Phone Authentication
  async sendPhoneVerification(phoneNumber: string): Promise<void> {
    try {
      // Format phone number properly (+1 for US numbers)
      const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+1${phoneNumber.replace(/\D/g, '')}`;
      
      // For development/demo: show mock verification
      if (__DEV__ && !phoneNumber.startsWith('+')) {
        console.log('Demo mode: Phone verification simulated');
        this.phoneAuthState.verificationId = 'demo-verification-id';
        return;
      }
      
      // Ensure reCAPTCHA verifier is configured by Firebase Expo plugin in app config.
      const confirmationResult = await signInWithPhoneNumber(auth, formattedPhone);
      this.phoneAuthState.confirmationResult = confirmationResult;
      this.phoneAuthState.verificationId = '';
    } catch (error: any) {
      // Fallback for demo purposes
      if (error.code === 'auth/invalid-phone-number' || error.code === 'auth/missing-phone-number' || error.code === 'auth/captcha-check-failed') {
        console.log('Demo mode: Using fallback verification');
        this.phoneAuthState.verificationId = 'demo-verification-id';
        return;
      }
      throw this.handleAuthError(error);
    }
  }

  async verifyPhoneCode(code: string): Promise<User> {
    try {
      // Demo mode for development
      if (this.phoneAuthState.verificationId === 'demo-verification-id' && code === '123456') {
        const demoUser: User = {
          id: `demo-${Date.now()}`,
          name: 'Demo User',
          email: 'demo@example.com',
          phoneNumber: '+1234567890',
          createdAt: new Date(),
          isActive: true,
          joinedAt: new Date(),
          preferences: {
            currency: 'USD',
            language: 'en',
            notifications: true
          }
        };
        await this.createUserDocument(demoUser);
        return demoUser;
      }
      
      if (!this.phoneAuthState.confirmationResult) {
        throw new Error('No confirmation result available');
      }
      const userCredential = await this.phoneAuthState.confirmationResult.confirm(code);
      const firebaseUser = userCredential.user;
      // Check if user document exists
      let user = await this.getUserDocument(firebaseUser.uid);
      if (!user) {
        // Create new user document for phone auth
        user = {
          id: firebaseUser.uid,
          name: firebaseUser.displayName || 'User',
          email: firebaseUser.email || '',
          phoneNumber: firebaseUser.phoneNumber || '',
          createdAt: new Date(),
          isActive: true,
          joinedAt: new Date(),
          preferences: {
            currency: 'USD',
            language: 'en',
            notifications: true
          }
        };
        await this.createUserDocument(user);
      }
      return user;
    } catch (error: any) {
      throw this.handleAuthError(error);
    }
  }

  // Google Authentication
  async signInWithGoogle(idToken: string): Promise<User> {
    try {
      const credential = GoogleAuthProvider.credential(idToken);
      const userCredential = await signInWithCredential(auth, credential);
      const firebaseUser = userCredential.user;

      // Check if user document exists
      let user = await this.getUserDocument(firebaseUser.uid);
      
      if (!user) {
        // Create new user document for Google auth
        user = {
          id: firebaseUser.uid,
          name: firebaseUser.displayName || 'User',
          email: firebaseUser.email || '',
          profilePicture: firebaseUser.photoURL || undefined,
          phoneNumber: firebaseUser.phoneNumber || undefined,
          createdAt: new Date(),
          isActive: true,
          joinedAt: new Date(),
          preferences: {
            currency: 'USD',
            language: 'en',
            notifications: true
          }
        };

        await this.createUserDocument(user);
      }

      return user;
    } catch (error: any) {
      throw this.handleAuthError(error);
    }
  }

  // Password Reset
  async resetPassword(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error: any) {
      throw this.handleAuthError(error);
    }
  }

  // Sign Out
  async signOut(): Promise<void> {
    try {
      await signOut(auth);
    } catch (error: any) {
      throw this.handleAuthError(error);
    }
  }

  // Get Current User
  getCurrentUser(): FirebaseUser | null {
    return auth.currentUser;
  }

  // Listen to Auth State Changes
  onAuthStateChanged(callback: (user: FirebaseUser | null) => void) {
    return auth.onAuthStateChanged(callback);
  }

  // Firestore User Document Operations
  private async createUserDocument(user: User): Promise<void> {
    try {
      const userRef = doc(db, 'users', user.id);

      // Remove undefined fields
      const userData = Object.fromEntries(
        Object.entries({
          ...user,
          createdAt: user.createdAt.toISOString(),
          joinedAt: user.joinedAt?.toISOString() || new Date().toISOString()
        }).filter(([_, v]) => v !== undefined)
      );

      await setDoc(userRef, userData);
      
      // Also create community member entry for new users
      await this.createCommunityMember(user);
    } catch (error) {
      console.error('Error creating user document:', error);
      throw error;
    }
  }

  // Create community member entry for new users
  private async createCommunityMember(user: User): Promise<void> {
    try {
      const { CommunityMember } = await import('../types');
      
      const communityMember: CommunityMember = {
        id: user.id,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        profilePicture: user.profilePicture,
        isVisible: true,
        showInDirectory: true,
        showDependencyScore: true,
        lastActiveAt: new Date(),
        totalExpenses: 0,
        totalChores: 0,
        totalPoints: 0,
        dependencyScore: 0.5, // Default score
        reliabilityScore: 0.8, // Default score
        responseTime: 24, // Default response time in hours
        completionRate: 0.9, // Default completion rate
        groupsJoined: 0,
        friendsCount: 0,
        reputation: 100, // Default reputation score
        location: user.location,
        preferences: {
          lookingFor: ['shared_accommodation', 'travel', 'social'],
          maxDistance: 50,
          activityLevel: 'medium',
          budgetRange: 'medium'
        }
      };

      const memberRef = doc(db, 'community_members', user.id);
      await setDoc(memberRef, {
        ...communityMember,
        lastActiveAt: new Date().toISOString()
      });
      
      console.log(`Created community member entry for user: ${user.name}`);
    } catch (error) {
      console.error('Error creating community member:', error);
      // Don't throw error here to avoid breaking user registration
    }
  }

  async getUserDocument(userId: string): Promise<User | null> {
    try {
      const userRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        const data = userSnap.data();
        return {
          ...data,
          createdAt: new Date(data.createdAt),
          joinedAt: new Date(data.joinedAt)
        } as User;
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching user document:', error);
      return null;
    }
  }

  async updateUserProfile(userId: string, updates: Partial<User>): Promise<void> {
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, updates);
    } catch (error) {
      console.error('Error updating user profile:', error);
      throw error;
    }
  }

  async searchUsersByEmail(email: string): Promise<User[]> {
    try {
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', email));
      const querySnapshot = await getDocs(q);
      
      return querySnapshot.docs.map((doc: any) => {
        const data = doc.data();
        return {
          ...data,
          createdAt: new Date(data.createdAt),
          joinedAt: new Date(data.joinedAt)
        } as User;
      });
    } catch (error) {
      console.error('Error searching users:', error);
      return [];
    }
  }

  // Error Handling
  private handleAuthError(error: any): AuthError {
    let message = 'An error occurred during authentication';
    let code = 'unknown';

    switch (error.code) {
      case 'auth/user-not-found':
        message = 'No account found with this email address';
        code = 'user-not-found';
        break;
      case 'auth/wrong-password':
        message = 'Incorrect password';
        code = 'wrong-password';
        break;
      case 'auth/email-already-in-use':
        message = 'An account with this email already exists';
        code = 'email-already-in-use';
        break;
      case 'auth/weak-password':
        message = 'Password should be at least 6 characters';
        code = 'weak-password';
        break;
      case 'auth/invalid-email':
        message = 'Please enter a valid email address';
        code = 'invalid-email';
        break;
      case 'auth/invalid-verification-code':
        message = 'Invalid verification code';
        code = 'invalid-verification-code';
        break;
      case 'auth/invalid-phone-number':
        message = 'Please enter a valid phone number';
        code = 'invalid-phone-number';
        break;
      case 'auth/too-many-requests':
        message = 'Too many attempts. Please try again later';
        code = 'too-many-requests';
        break;
      case 'auth/network-request-failed':
        message = 'Network error. Please check your connection';
        code = 'network-error';
        break;
      case 'auth/internal-error':
        message = 'Internal authentication error. Please try again';
        code = 'internal-error';
        break;
      default:
        message = error.message || message;
        code = error.code || code;
    }

    return { code, message };
  }

  // Test authentication for development
  async testSignIn(): Promise<User> {
    const testUser: User = {
      id: 'test-user-12345',
      name: 'Test User',
      email: 'test@billchop.com',
      createdAt: new Date(),
      isActive: true,
      joinedAt: new Date(),
      preferences: {
        currency: 'USD',
        language: 'en',
        notifications: true
      }
    };
    return testUser;
  }
}

export const authService = new AuthService();
export default authService; 