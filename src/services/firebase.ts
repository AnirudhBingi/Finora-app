import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Firebase configuration
export const firebaseConfig = {
  apiKey: "AIzaSyADPWbJhD3zMUjCPQwpKXNgA2np1kvpIZE",
  authDomain: "billchop-f89a5.firebaseapp.com",
  projectId: "billchop-f89a5",
  storageBucket: "billchop-f89a5.appspot.com",
  messagingSenderId: "443074497945",
  appId: "1:443074497945:web:915665efaa86e6d14a5708",
  measurementId: "G-50C6L2T57B"
};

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
    console.log('🚀 Development mode - Firebase emulators available but not connected');
  } catch (error) {
    console.log('⚠️ Firebase emulators not available:', error);
  }
}

let messaging = null;

// Export a function to initialize auth when needed
export function getAuthInstance() {
  if (!auth) {
    try {
      console.log('🔄 Initializing Firebase Auth on demand...');
      auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage)
      });
      console.log('✅ Firebase Auth initialized successfully');
    } catch (error: any) {
      if (error.code === 'auth/already-initialized') {
        auth = getAuth(app);
        console.log('✅ Firebase Auth already initialized, using existing instance');
      } else {
        console.error('❌ Firebase Auth initialization failed:', error);
        auth = getAuth(app);
      }
    }
  }
  return auth;
}

export { auth, db, storage, functions, messaging };
export default app; 