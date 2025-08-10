import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';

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

// Initialize services that don't require auth
const db = getFirestore(app);
const storage = getStorage(app);
const functions = getFunctions(app);

// Don't initialize auth or messaging since we're not using them
// This prevents the "Component auth has not been registered yet" error
let auth = null;
let messaging = null;

export { auth, db, storage, functions, messaging };
export default app; 