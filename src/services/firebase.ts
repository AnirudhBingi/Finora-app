import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getMessaging, isSupported } from 'firebase/messaging';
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
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch (error) {
  // If auth is already initialized, get the existing instance
  auth = getAuth(app);
}

const db = getFirestore(app);
const storage = getStorage(app);
const functions = getFunctions(app);

// Initialize Cloud Messaging (only if supported)
let messaging = null;
isSupported().then(supported => {
  if (supported) {
    messaging = getMessaging(app);
  }
});

export { auth, db, storage, functions, messaging };
export default app; 