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

// Firebase Authentication Service - Moved to authService.ts to avoid conflicts

// Authentication methods moved to authService.ts to avoid conflicts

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
// firebaseAuthService removed - use authService instead
export const firestoreService = FirestoreService.getInstance();
export const storageService = FirebaseStorageService.getInstance();
export const functionsService = FirebaseFunctionsService.getInstance();

export { auth, db, storage, functions, messaging };
export default app;
