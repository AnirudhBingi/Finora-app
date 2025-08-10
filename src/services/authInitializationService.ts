import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import app from './firebase';

class AuthInitializationService {
  private static instance: AuthInitializationService;
  private authInstance: any = null;
  private isInitialized = false;
  private initializationPromise: Promise<any> | null = null;

  static getInstance(): AuthInitializationService {
    if (!AuthInitializationService.instance) {
      AuthInitializationService.instance = new AuthInitializationService();
    }
    return AuthInitializationService.instance;
  }

  async initializeAuth(): Promise<any> {
    if (this.isInitialized && this.authInstance) {
      return this.authInstance;
    }

    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    this.initializationPromise = this.doInitializeAuth();
    return this.initializationPromise;
  }

  private async doInitializeAuth(): Promise<any> {
    try {
      console.log('Initializing Firebase Auth...');
      
      // Try to initialize auth with persistence
      this.authInstance = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage)
      });
      
      this.isInitialized = true;
      console.log('Firebase Auth initialized successfully');
      return this.authInstance;
    } catch (error: any) {
      console.log('Auth initialization error:', error.code, error.message);
      
      // If auth is already initialized, get the existing instance
      if (error.code === 'auth/already-initialized') {
        console.log('Getting existing Auth instance...');
        this.authInstance = getAuth(app);
        this.isInitialized = true;
        return this.authInstance;
      } else {
        console.warn('Firebase Auth initialization failed, using fallback:', error);
        this.authInstance = getAuth(app);
        this.isInitialized = true;
        return this.authInstance;
      }
    }
  }

  getAuth(): any {
    if (!this.isInitialized || !this.authInstance) {
      throw new Error('Auth not initialized. Call initializeAuth() first.');
    }
    return this.authInstance;
  }

  isAuthReady(): boolean {
    return this.isInitialized && this.authInstance !== null;
  }
}

export default AuthInitializationService;