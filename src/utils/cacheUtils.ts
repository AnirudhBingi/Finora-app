// CRYPTO BYPASS: Force crypto to be available before any Firebase operations
if (typeof global.crypto === 'undefined') {
  global.crypto = {} as any;
}

if (!(global.crypto as any).getRandomBase64) {
  (global.crypto as any).getRandomBase64 = (length: number) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };
  console.log("✅ Cache utils crypto bypass implemented");
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore } from '../lib/firebase';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';

/**
 * Utility functions to clear cached data that might contain old user information
 */
const db = getFirestore();

export const clearAllUserCaches = async (): Promise<void> => {
  try {
    console.log('🧹 Clearing all AsyncStorage caches...');
    
    const keysToRemove = [
      "user-storage",
      "auth-storage", 
      "expense-storage",
      "chore-storage",
      "user-guide-storage",
      "ride-logger-storage",
      "notification-storage"
    ];
    
    for (const key of keysToRemove) {
      await AsyncStorage.removeItem(key);
      console.log(`✅ Cleared cache: ${key}`);
    }
    
    console.log('🎉 All caches cleared successfully!');
  } catch (error) {
    console.warn('⚠️ Failed to clear some caches:', error);
  }
};

export const clearSpecificCache = async (cacheName: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(cacheName);
    console.log(`✅ Cleared cache: ${cacheName}`);
  } catch (error) {
    console.warn(`⚠️ Failed to clear cache ${cacheName}:`, error);
  }
};

export const listAllCaches = async (): Promise<string[]> => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const userCaches = keys.filter(key => 
      key.includes('storage') || 
      key.includes('user') || 
      key.includes('auth')
    );
    console.log('📋 Found user-related caches:', userCaches);
    return userCaches;
  } catch (error) {
    console.warn('⚠️ Failed to list caches:', error);
    return [];
  }
};

/**
 * Fallback function to manually load user data when subscriptions fail
 */
export const loadUserDataManually = async (userId: string): Promise<any> => {
  try {
    // Development logging removed for production
    
    if (!userId) {
      console.error('❌ No userId provided');
      return null;
    }
    
    if (userId.length < 10) {
      console.error('❌ User ID seems too short:', userId);
      return null;
    }
    
    // Firebase connection test removed for production
    
    // Load user profile
    const userDocRef = doc(db, "users", userId);
    
    const userDoc = await getDoc(userDocRef);
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      return userData;
    } else {
      console.warn('⚠️ No user document found in Firestore for UID:', userId);
      // Try to list documents in users collection
      try {
        const usersCollection = collection(db, "users");
        const snapshot = await getDocs(usersCollection);
      } catch (error) {
        console.error('❌ Failed to list users collection:', error);
      }
      
      return null;
    }
  } catch (error) {
    console.error('❌ Failed to load user data manually:', error);
    console.error('❌ Error details:', {
      message: error instanceof Error ? error.message : String(error),
      code: (error as any)?.code || 'unknown',
      stack: error instanceof Error ? error.stack : 'no stack'
    });
    throw error;
  }
};

// Development utility removed for production

// Development utility removed for production

// Development utility removed for production

// Development utility removed for production
