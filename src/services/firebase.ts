import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';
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

// Initialize Auth with React Native persistence
let auth;
try {
  // Try to initialize auth with persistence
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch (error: any) {
  // If auth is already initialized, get the existing instance
  if (error.code === 'auth/already-initialized') {
    auth = getAuth(app);
  } else {
    console.warn('Firebase Auth initialization failed:', error);
    auth = getAuth(app);
  }
}

// Initialize other services
const db = getFirestore(app);
const storage = getStorage(app);
const functions = getFunctions(app);

// Messaging will be initialized separately if needed
let messaging = null;

export { auth, db, storage, functions, messaging };
export default app; 