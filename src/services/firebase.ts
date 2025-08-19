import { initializeApp } from "firebase/app";
import {
  getAuth,
  initializeAuth,
  connectAuthEmulator,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  GoogleAuthProvider,
  signInWithCredential,
  OAuthProvider,
  signInAnonymously,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  onSnapshot,
  writeBatch,
  serverTimestamp,
  Timestamp,
  DocumentData,
  QueryDocumentSnapshot,
} from "firebase/firestore";
import {
  getStorage,
  connectStorageEmulator,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
  listAll,
} from "firebase/storage";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Firebase configuration
export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Validate environment variables
const requiredEnvVars = [
  "EXPO_PUBLIC_FIREBASE_API_KEY",
  "EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "EXPO_PUBLIC_FIREBASE_PROJECT_ID",
  "EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "EXPO_PUBLIC_FIREBASE_APP_ID",
];

// Check for missing environment variables
const missingEnvVars = requiredEnvVars.filter((envVar) => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  console.warn(`⚠️ Missing required environment variables: ${missingEnvVars.join(", ")}`);
  // Don't throw error, just warn - this allows the app to continue with fallback values
}

console.log("✅ Firebase configuration loaded from environment variables");

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
const db = getFirestore(app);

// Initialize other services
const storage = getStorage(app);
const functions = getFunctions(app);

// Don't initialize Auth at module level - it will be initialized when needed
let auth: any = null;

// Setup emulators for development (if needed)
if (__DEV__) {
  try {
    // Uncomment these lines if you want to use Firebase emulators in development
    // connectAuthEmulator(auth, 'http://localhost:9099');
    // connectFirestoreEmulator(db, 'localhost', 8080);
    // connectFunctionsEmulator(functions, 'localhost', 5001);
    // connectStorageEmulator(storage, 'localhost', 9199);
    console.log("🚀 Development mode - Firebase emulators available but not connected");
  } catch (error) {
    console.log("⚠️ Firebase emulators not available:", error);
  }
}

let messaging = null;

// Export a function to initialize auth when needed
export function getAuthInstance() {
  if (!auth) {
    try {
      console.log("🔄 Initializing Firebase Auth on demand...");
      auth = initializeAuth(app);
      console.log("✅ Firebase Auth initialized successfully");
    } catch (error: any) {
      if (error.code === "auth/already-initialized") {
        auth = getAuth(app);
        console.log("✅ Firebase Auth already initialized, using existing instance");
      } else {
        console.error("❌ Firebase Auth initialization failed:", error);
        auth = getAuth(app);
      }
    }
  }
  return auth;
}

// Enhanced Firebase Authentication Service
export class FirebaseAuthService {
  private static instance: FirebaseAuthService;
  private auth: any;
  private currentUser: FirebaseUser | null = null;
  private authStateListeners: ((user: FirebaseUser | null) => void)[] = [];

  private constructor() {
    this.auth = getAuthInstance();
    this.setupAuthStateListener();
  }

  public static getInstance(): FirebaseAuthService {
    if (!FirebaseAuthService.instance) {
      FirebaseAuthService.instance = new FirebaseAuthService();
    }
    return FirebaseAuthService.instance;
  }

  private setupAuthStateListener() {
    onAuthStateChanged(this.auth, (user) => {
      console.log("🔐 Firebase Auth state changed:", user ? `User: ${user.email || user.uid}` : "No user");

      this.currentUser = user;
      this.authStateListeners.forEach((listener) => listener(user));

      if (user) {
        console.log("✅ User authenticated:", user.email || user.uid);
        // Update user's last active timestamp
        this.updateUserLastActive(user.uid);
      } else {
        console.log("👋 User signed out - clearing state");
      }
    });
  }

  // Sign up with email and password
  async signUpWithEmail(
    email: string,
    password: string,
    displayName: string,
  ): Promise<{ success: boolean; user?: any; error?: string }> {
    try {
      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      const user = userCredential.user;

      // Update profile with display name
      await updateProfile(user, { displayName });

      // Send email verification
      await sendEmailVerification(user);

      // Create user document in Firestore
      await this.createUserDocument(user.uid, {
        email: user.email!,
        name: displayName, // Use 'name' instead of 'displayName' to match User interface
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
            allowSearchByEmail: true,
          },
        },
      });

      return { success: true, user: await this.mapFirebaseUserToAppUser(user) };
    } catch (error: any) {
      console.error("❌ Sign up failed:", error);
      return {
        success: false,
        error: this.getUserFriendlyErrorMessage(error.code),
      };
    }
  }

  // Sign in anonymously (demo)
  async signInAsGuest(): Promise<{ success: boolean; user?: any; error?: string }> {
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
          preferences: { currency: "USD", language: "en", notifications: true },
        });
      }
      return { success: true, user: await this.mapFirebaseUserToAppUser(user) };
    } catch (error: any) {
      console.error("❌ Guest sign in failed:", error);
      return { success: false, error: this.getUserFriendlyErrorMessage(error.code) };
    }
  }

  // Sign in with email and password
  async signInWithEmail(email: string, password: string): Promise<{ success: boolean; user?: any; error?: string }> {
    try {
      const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
      const user = userCredential.user;

      // Update last active timestamp
      await this.updateUserLastActive(user.uid);

      return { success: true, user: await this.mapFirebaseUserToAppUser(user) };
    } catch (error: any) {
      console.error("❌ Sign in failed:", error);
      return {
        success: false,
        error: this.getUserFriendlyErrorMessage(error.code),
      };
    }
  }

  // Sign in with Google
  async signInWithGoogle(idToken: string): Promise<{ success: boolean; user?: any; error?: string }> {
    try {
      const credential = GoogleAuthProvider.credential(idToken);
      const userCredential = await signInWithCredential(this.auth, credential);
      const user = userCredential.user;

      // Check if user document exists, create if not
      const userDoc = await getDoc(doc(db, "users", user.uid));
      if (!userDoc.exists()) {
        await this.createUserDocument(user.uid, {
          email: user.email!,
          name: user.displayName || "Google User", // Use 'name' instead of 'displayName'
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
              allowSearchByEmail: true,
            },
          },
        });
      } else {
        // Update last active timestamp
        await this.updateUserLastActive(user.uid);
      }

      return { success: true, user: await this.mapFirebaseUserToAppUser(user) };
    } catch (error: any) {
      console.error("❌ Google sign in failed:", error);
      return {
        success: false,
        error: this.getUserFriendlyErrorMessage(error.code),
      };
    }
  }

  // Sign out
  async signOut(): Promise<{ success: boolean; error?: string }> {
    try {
      await signOut(this.auth);
      return { success: true };
    } catch (error: any) {
      console.error("❌ Sign out failed:", error);
      return {
        success: false,
        error: this.getUserFriendlyErrorMessage(error.code),
      };
    }
  }

  // Reset password
  async resetPassword(email: string): Promise<{ success: boolean; error?: string }> {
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

  // Get current user (synchronous - from Firebase Auth)
  getCurrentUser(): FirebaseUser | null {
    return this.currentUser;
  }

  // Get current user with Firestore data (asynchronous)
  async getCurrentUserWithFirestoreData(): Promise<any | null> {
    if (!this.currentUser) return null;

    try {
      return await this.mapFirebaseUserToAppUser(this.currentUser);
    } catch (error) {
      console.warn("⚠️ Failed to get current user with Firestore data:", error);
      return null;
    }
  }

  // Add auth state listener
  addAuthStateListener(listener: (user: FirebaseUser | null) => void): () => void {
    this.authStateListeners.push(listener);

    // Return unsubscribe function
    return () => {
      const index = this.authStateListeners.indexOf(listener);
      if (index > -1) {
        this.authStateListeners.splice(index, 1);
      }
    };
  }

  // Create user document in Firestore
  private async createUserDocument(uid: string, userData: any): Promise<void> {
    try {
      await setDoc(doc(db, "users", uid), {
        ...userData,
        uid,
        updatedAt: serverTimestamp(),
      });
      console.log("✅ User document created for:", uid);
    } catch (error) {
      console.error("❌ Failed to create user document:", error);
      throw error;
    }
  }

  // Update user's last active timestamp
  private async updateUserLastActive(uid: string): Promise<void> {
    if (!uid) return;
    try {
      await setDoc(doc(db, "users", uid), { lastActiveAt: serverTimestamp() }, { merge: true } as any);
    } catch (error) {
      // Swallow permission errors silently to avoid noisy logs in UI builds
    }
  }

  // Map Firebase user to app user format
  private async mapFirebaseUserToAppUser(firebaseUser: FirebaseUser): Promise<any> {
    try {
      // Try to get the actual user document from Firestore
      const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));

      if (userDoc.exists()) {
        const userData = userDoc.data();
        return {
          id: firebaseUser.uid,
          email: userData.email || firebaseUser.email,
          name:
            userData.name ||
            userData.displayName ||
            firebaseUser.displayName ||
            firebaseUser.email?.split("@")[0] ||
            "User",
          profilePicture: userData.profilePicture || firebaseUser.photoURL,
          isActive: userData.isActive ?? true,
          createdAt: userData.createdAt?.toDate() || new Date(),
          lastActiveAt: userData.lastActiveAt?.toDate() || new Date(),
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
      email: firebaseUser.email,
      name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "User",
      profilePicture: firebaseUser.photoURL,
      isActive: true,
      createdAt: new Date(),
      lastActiveAt: new Date(),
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

  // Get user-friendly error messages
  private getUserFriendlyErrorMessage(errorCode: string): string {
    switch (errorCode) {
      case "auth/email-already-in-use":
        return "An account with this email already exists.";
      case "auth/invalid-email":
        return "Please enter a valid email address.";
      case "auth/weak-password":
        return "Password should be at least 6 characters long.";
      case "auth/user-not-found":
        return "No account found with this email address.";
      case "auth/wrong-password":
        return "Incorrect password. Please try again.";
      case "auth/too-many-requests":
        return "Too many failed attempts. Please try again later.";
      case "auth/network-request-failed":
        return "Network error. Please check your connection.";
      default:
        return "An error occurred. Please try again.";
    }
  }
}

// Enhanced Firestore Service
export class FirestoreService {
  private static instance: FirestoreService;

  private constructor() {}

  public static getInstance(): FirestoreService {
    if (!FirestoreService.instance) {
      FirestoreService.instance = new FirestoreService();
    }
    return FirestoreService.instance;
  }

  // Generic document operations
  async createDocument<T>(collectionName: string, data: T): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, collectionName), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (error) {
      console.error(`❌ Failed to create document in ${collectionName}:`, error);
      throw error;
    }
  }

  async getDocument<T>(collectionName: string, id: string): Promise<T | null> {
    try {
      const docSnap = await getDoc(doc(db, collectionName, id));
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as T;
      }
      return null;
    } catch (error) {
      console.error(`❌ Failed to get document from ${collectionName}:`, error);
      throw error;
    }
  }

  async updateDocument<T>(collectionName: string, id: string, data: Partial<T>): Promise<void> {
    try {
      await updateDoc(doc(db, collectionName, id), {
        ...data,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error(`❌ Failed to update document in ${collectionName}:`, error);
      throw error;
    }
  }

  async deleteDocument(collectionName: string, id: string): Promise<void> {
    try {
      await deleteDoc(doc(db, collectionName, id));
    } catch (error) {
      console.error(`❌ Failed to delete document from ${collectionName}:`, error);
      throw error;
    }
  }

  // Query documents with filters
  async queryDocuments<T>(
    collectionName: string,
    filters: Array<{ field: string; operator: any; value: any }> = [],
    orderByField?: string,
    orderDirection: "asc" | "desc" = "desc",
    limitCount?: number,
  ): Promise<T[]> {
    try {
      let q: any = collection(db, collectionName);

      // Apply filters
      filters.forEach((filter) => {
        q = query(q, where(filter.field, filter.operator, filter.value));
      });

      // Apply ordering
      if (orderByField) {
        q = query(q, orderBy(orderByField, orderDirection));
      }

      // Apply limit
      if (limitCount) {
        q = query(q, limit(limitCount));
      }

      const querySnapshot: any = await getDocs(q);
      return querySnapshot.docs.map((doc: any) => ({
        id: doc.id,
        ...doc.data(),
      })) as T[];
    } catch (error: any) {
      console.error(`❌ Failed to query documents from ${collectionName}:`, error);
      throw error;
    }
  }

  // Real-time document listener
  subscribeToDocument<T>(collectionName: string, id: string, callback: (data: T | null) => void): () => void {
    return onSnapshot(
      doc(db, collectionName, id),
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          const data = docSnapshot.data();
          if (data) {
            callback({ id: docSnapshot.id, ...data } as T);
          } else {
            callback(null);
          }
        } else {
          callback(null);
        }
      },
      (error) => {
        console.error(`❌ Document subscription error in ${collectionName}:`, error);
        callback(null);
      },
    );
  }

  // Real-time collection listener
  subscribeToCollection<T>(
    collectionName: string,
    callback: (data: T[]) => void,
    filters: Array<{ field: string; operator: any; value: any }> = [],
    orderByField?: string,
    orderDirection: "asc" | "desc" = "desc",
    limitCount?: number,
  ): () => void {
    let q: any = collection(db, collectionName);

    // Apply filters
    filters.forEach((filter) => {
      q = query(q, where(filter.field, filter.operator, filter.value));
    });

    // Apply ordering
    if (orderByField) {
      q = query(q, orderBy(orderByField, orderDirection));
    }

    // Apply limit
    if (limitCount) {
      q = query(q, limit(limitCount));
    }

    return onSnapshot(
      q,
      (querySnapshot: any) => {
        const data = querySnapshot.docs.map((docSnapshot: any) => {
          const docData = docSnapshot.data();
          return {
            id: docSnapshot.id,
            ...docData,
          } as T;
        });
        callback(data);
      },
      (error: any) => {
        console.error(`❌ Collection subscription error in ${collectionName}:`, error);
        callback([]);
      },
    );
  }

  // Batch operations
  async batchWrite(
    operations: Array<{ type: "create" | "update" | "delete"; collection: string; id?: string; data?: any }>,
  ): Promise<void> {
    try {
      const batch = writeBatch(db);

      operations.forEach((op) => {
        if (op.type === "create") {
          const docRef = doc(collection(db, op.collection));
          batch.set(docRef, {
            ...op.data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (op.type === "update" && op.id) {
          const docRef = doc(db, op.collection, op.id);
          batch.update(docRef, {
            ...op.data,
            updatedAt: serverTimestamp(),
          });
        } else if (op.type === "delete" && op.id) {
          const docRef = doc(db, op.collection, op.id);
          batch.delete(docRef);
        }
      });

      await batch.commit();
    } catch (error) {
      console.error("❌ Batch write failed:", error);
      throw error;
    }
  }
}

// Enhanced Storage Service
export class FirebaseStorageService {
  private static instance: FirebaseStorageService;

  private constructor() {}

  public static getInstance(): FirebaseStorageService {
    if (!FirebaseStorageService.instance) {
      FirebaseStorageService.instance = new FirebaseStorageService();
    }
    return FirebaseStorageService.instance;
  }

  // Upload file
  async uploadFile(path: string, file: Blob | File, metadata?: any): Promise<string> {
    try {
      const storageRef = ref(storage, path);
      const snapshot = await uploadBytes(storageRef, file, metadata);
      const downloadURL = await getDownloadURL(snapshot.ref);
      return downloadURL;
    } catch (error) {
      console.error("❌ File upload failed:", error);
      throw error;
    }
  }

  // Get download URL
  async getDownloadURL(path: string): Promise<string> {
    try {
      const storageRef = ref(storage, path);
      return await getDownloadURL(storageRef);
    } catch (error) {
      console.error("❌ Failed to get download URL:", error);
      throw error;
    }
  }

  // Delete file
  async deleteFile(path: string): Promise<void> {
    try {
      const storageRef = ref(storage, path);
      await deleteObject(storageRef);
    } catch (error) {
      console.error("❌ File deletion failed:", error);
      throw error;
    }
  }

  // List files in directory
  async listFiles(path: string): Promise<string[]> {
    try {
      const storageRef = ref(storage, path);
      const result = await listAll(storageRef);
      return result.items.map((item) => item.fullPath);
    } catch (error) {
      console.error("❌ Failed to list files:", error);
      throw error;
    }
  }
}

// Enhanced Functions Service
export class FirebaseFunctionsService {
  private static instance: FirebaseFunctionsService;

  private constructor() {}

  public static getInstance(): FirebaseFunctionsService {
    if (!FirebaseFunctionsService.instance) {
      FirebaseFunctionsService.instance = new FirebaseFunctionsService();
    }
    return FirebaseFunctionsService.instance;
  }

  // Call Cloud Function
  async callFunction<T = any>(functionName: string, data?: any): Promise<T> {
    try {
      const functionRef = httpsCallable(functions, functionName);
      const result = await functionRef(data);
      return result.data as T;
    } catch (error) {
      console.error(`❌ Cloud function ${functionName} failed:`, error);
      throw error;
    }
  }
}

// Export services
export const firebaseAuthService = FirebaseAuthService.getInstance();
export const firestoreService = FirestoreService.getInstance();
export const storageService = FirebaseStorageService.getInstance();
export const functionsService = FirebaseFunctionsService.getInstance();

export { auth, db, storage, functions, messaging };
export default app;
