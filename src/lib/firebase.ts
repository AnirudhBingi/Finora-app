import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth as getFirebaseAuth, Auth, connectAuthEmulator, initializeAuth } from "firebase/auth";
// Note: getReactNativePersistence may not be available in all Firebase versions
// @ts-ignore - TypeScript definitions may not include this export
import { getReactNativePersistence } from "firebase/auth";
import { getFirestore as getFirebaseFirestore, Firestore, connectFirestoreEmulator } from "firebase/firestore";
import { getStorage as getFirebaseStorage, FirebaseStorage, connectStorageEmulator } from "firebase/storage";
import { getFunctions as getFirebaseFunctions, Functions, connectFunctionsEmulator } from "firebase/functions";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFirebaseConfig, isDevelopment } from '../config/env';

/**
 * Firebase Manager - Singleton pattern for Expo Go compatibility
 * Handles initialization gracefully with hot reload support
 */
class FirebaseManager {
  private static instance: FirebaseManager;
  private _app: FirebaseApp | null = null;
  private _auth: Auth | null = null;
  private _firestore: Firestore | null = null;
  private _storage: FirebaseStorage | null = null;
  private _functions: Functions | null = null;
  private _initialized = false;

  private constructor() {}

  static getInstance(): FirebaseManager {
    if (!FirebaseManager.instance) {
      FirebaseManager.instance = new FirebaseManager();
    }
    return FirebaseManager.instance;
  }

  /**
   * Initialize Firebase App with hot reload support and environment validation
   */
  private initializeApp(): FirebaseApp {
    if (this._app) {
      return this._app;
    }

    try {
      // Get validated Firebase configuration from environment
      const firebaseConfig = getFirebaseConfig();
      
      // Check if app already exists (hot reload scenario)
      const existingApps = getApps();
      if (existingApps.length > 0) {
        this._app = existingApps[0];
        if (isDevelopment()) {
          console.log('✅ Using existing Firebase app (hot reload)');
        }
      } else {
        this._app = initializeApp(firebaseConfig);
        if (isDevelopment()) {
          console.log('✅ Firebase app initialized successfully');
          console.log(`🔧 Project: ${firebaseConfig.projectId}`);
          console.log(`🔧 Domain: ${firebaseConfig.authDomain}`);
        }
      }
    } catch (error) {
      // Enhanced error logging for development
      if (isDevelopment()) {
        console.error('❌ Firebase initialization failed:', error);
      }
      
      // Re-throw with more context
      if (error instanceof Error) {
        throw new Error(`Firebase initialization failed: ${error.message}`);
      }
      throw new Error('Firebase initialization failed: Unknown error');
    }

    return this._app;
  }

  /**
   * Get Firebase App instance
   */
  get app(): FirebaseApp {
    if (!this._app) {
      this._app = this.initializeApp();
    }
    return this._app;
  }

  /**
   * Initialize all Firebase services in parallel for faster startup
   * This is called automatically on first access to any service
   */
  private async initializeServicesInParallel(): Promise<void> {
    if (this._auth && this._firestore && this._storage && this._functions) {
      return; // Already initialized
    }

    const app = this.app; // Ensure app is initialized first
    const initPromises: Promise<void>[] = [];

    // Initialize Auth
    if (!this._auth) {
      initPromises.push(
        (async () => {
          try {
            this._auth = initializeAuth(app, {
              persistence: getReactNativePersistence(AsyncStorage)
            });
            if (isDevelopment()) {
              console.log('✅ Firebase Auth initialized with React Native persistence');
            }
          } catch (initError) {
            try {
              this._auth = getFirebaseAuth(app);
              if (isDevelopment()) {
                console.log('✅ Firebase Auth initialized');
              }
            } catch (error) {
              if (isDevelopment()) {
                console.error('❌ Firebase Auth initialization failed:', initError || error);
              }
              throw (initError || error);
            }
          }
        })()
      );
    }

    // Initialize Firestore
    if (!this._firestore) {
      initPromises.push(
        (async () => {
          this._firestore = getFirebaseFirestore(app);
          if (isDevelopment()) {
            console.log('✅ Firestore initialized');
          }
        })()
      );
    }

    // Initialize Storage
    if (!this._storage) {
      initPromises.push(
        (async () => {
          this._storage = getFirebaseStorage(app);
          if (isDevelopment()) {
            console.log('✅ Firebase Storage initialized');
          }
        })()
      );
    }

    // Initialize Functions
    if (!this._functions) {
      initPromises.push(
        (async () => {
          this._functions = getFirebaseFunctions(app, 'us-central1');
          if (isDevelopment()) {
            console.log('✅ Firebase Functions initialized (region: us-central1)');
          }
        })()
      );
    }

    // Wait for all services to initialize in parallel
    await Promise.all(initPromises);
    if (isDevelopment()) {
      console.log('✅ All Firebase services initialized in parallel');
    }
  }

  /**
   * Get Firebase Auth instance with lazy initialization
   */
  get auth(): Auth {
    if (!this._auth) {
      // Initialize all services in parallel for better performance
      this.initializeServicesInParallel().catch((error) => {
        if (isDevelopment()) {
          console.error('❌ Failed to initialize Firebase services:', error);
        }
      });
      // Fallback to synchronous initialization if parallel fails
      try {
        this._auth = initializeAuth(this.app, {
          persistence: getReactNativePersistence(AsyncStorage)
        });
      } catch (initError) {
        this._auth = getFirebaseAuth(this.app);
      }
    }
    return this._auth;
  }

  /**
   * Get Firestore instance with lazy initialization
   */
  get firestore(): Firestore {
    if (!this._firestore) {
      this.initializeServicesInParallel().catch(() => {
        // Fallback handled in getter
      });
      this._firestore = getFirebaseFirestore(this.app);
    }
    return this._firestore;
  }

  /**
   * Get Firebase Storage instance with lazy initialization
   */
  get storage(): FirebaseStorage {
    if (!this._storage) {
      this.initializeServicesInParallel().catch(() => {
        // Fallback handled in getter
      });
      this._storage = getFirebaseStorage(this.app);
    }
    return this._storage;
  }

  /**
   * Get Firebase Functions instance with lazy initialization
   * IMPORTANT: Functions are deployed to us-central1 region
   */
  get functions(): Functions {
    if (!this._functions) {
      this.initializeServicesInParallel().catch(() => {
        // Fallback handled in getter
      });
      this._functions = getFirebaseFunctions(this.app, 'us-central1');
    }
    return this._functions;
  }

  /**
   * Check if Firebase is initialized
   */
  get isInitialized(): boolean {
    return this._initialized || this._app !== null;
  }

  /**
   * Connect to Firebase emulators (development only)
   */
  connectToEmulators(): void {
    if (isDevelopment()) {
      try {
        // Connect Auth emulator
        if (!this._auth) {
          connectAuthEmulator(this.auth, 'http://localhost:9099');
          console.log('🔧 Connected to Auth emulator');
        }

        // Connect Firestore emulator
        if (!this._firestore) {
          connectFirestoreEmulator(this.firestore, 'localhost', 8080);
          console.log('🔧 Connected to Firestore emulator');
        }

        // Connect Storage emulator
        if (!this._storage) {
          connectStorageEmulator(this.storage, 'localhost', 9199);
          console.log('🔧 Connected to Storage emulator');
        }

        // Connect Functions emulator
        if (!this._functions) {
          connectFunctionsEmulator(this.functions, 'localhost', 5001);
          console.log('🔧 Connected to Functions emulator');
        }
      } catch (error) {
        console.warn('⚠️ Emulator connection failed (may already be connected):', error);
      }
    }
  }

  /**
   * Reset Firebase instances (for testing only)
   */
  reset(): void {
    this._app = null;
    this._auth = null;
    this._firestore = null;
    this._storage = null;
    this._functions = null;
    this._initialized = false;
    if (isDevelopment()) {
      console.log('🔄 Firebase instances reset');
    }
  }
}

// Create singleton instance
const firebaseManager = FirebaseManager.getInstance();

// Export instances via getters to avoid eager initialization on import
export function getFirebaseApp(): FirebaseApp {
  return firebaseManager.app;
}
export function getAuth(): Auth {
  return firebaseManager.auth;
}
export function getFirestore(): Firestore {
  return firebaseManager.firestore;
}
export function getStorage(): FirebaseStorage {
  return firebaseManager.storage;
}
export function getFunctions(): Functions {
  return firebaseManager.functions;
}

// Export manager for advanced usage
export { firebaseManager };

// Export types for TypeScript
export type { FirebaseApp, Auth, Firestore, FirebaseStorage, Functions };

// Default export
export default firebaseManager;
