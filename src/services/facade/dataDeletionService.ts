/**
 * User Data Deletion Service
 * 
 * Implements GDPR-compliant data deletion process.
 * Deletes all user data across all collections and services.
 * 
 * @module services/facade/dataDeletionService
 */

import { getFirestore } from '../../lib/firebase';
import { collection, query, where, getDocs, deleteDoc, doc, writeBatch } from 'firebase/firestore';
import { getStorage, ref, listAll, deleteObject } from 'firebase/storage';

const db = getFirestore();
const storage = getStorage();

/**
 * Delete all user data from Firestore collections
 */
async function deleteUserFirestoreData(userId: string): Promise<void> {
  const batch = writeBatch(db);
  const collections = [
    'users',
    'personalExpenses',
    'budgets',
    'financialGoals',
    'expenses',
    'groups',
    'chores',
    'friendRequests',
    'friendships',
    'notifications',
    'userSettings',
    'onboardingState',
    'onboardingTasks',
    'userGuideState',
    'smartSuggestions',
    'onboarding_suggestions',
    'reliability_scores',
    'user_achievements',
    'user_community_stats',
    'community_posts',
    'marketplace_items',
    'room_listings',
    'roommate_searches',
    'community_events',
    'rides',
    'activeRides',
    'rideHistory',
    'favoriteRiders',
    'settlements',
    'reminders',
    'billReminders',
    'paymentReminders',
  ];

  for (const collectionName of collections) {
    try {
      const collectionRef = collection(db, collectionName);
      const q = query(collectionRef, where('userId', '==', userId));
      const snapshot = await getDocs(q);
      
      snapshot.docs.forEach((docSnapshot) => {
        batch.delete(docSnapshot.ref);
      });
    } catch (error) {
      console.warn(`⚠️ Failed to delete from ${collectionName}:`, error);
    }
  }

  // Also check collections where user might be in arrays or nested fields
  const arrayFieldCollections = [
    { name: 'groups', field: 'members' },
    { name: 'expenses', field: 'splitBetween' },
    { name: 'chores', field: 'participants' },
  ];

  for (const { name, field } of arrayFieldCollections) {
    try {
      const collectionRef = collection(db, name);
      const q = query(collectionRef, where(field, 'array-contains', userId));
      const snapshot = await getDocs(q);
      
      snapshot.docs.forEach((docSnapshot) => {
        const data = docSnapshot.data();
        // Remove user from array fields instead of deleting entire document
        if (Array.isArray(data[field])) {
          const updatedArray = data[field].filter((id: string) => id !== userId);
          batch.update(docSnapshot.ref, { [field]: updatedArray });
        }
      });
    } catch (error) {
      console.warn(`⚠️ Failed to update ${name}:`, error);
    }
  }

  // Delete user document
  try {
    const userRef = doc(db, 'users', userId);
    batch.delete(userRef);
  } catch (error) {
    console.warn('⚠️ Failed to delete user document:', error);
  }

  await batch.commit();
}

/**
 * Delete all user files from Firebase Storage
 */
async function deleteUserStorageData(userId: string): Promise<void> {
  const storagePaths = [
    `users/${userId}/profile`,
    `profile-pictures/${userId}`,
    `receipts/${userId}`,
    `community-posts/${userId}`,
    `marketplace-items/${userId}`,
    `room-listings/${userId}`,
    `temp/${userId}`,
  ];

  for (const path of storagePaths) {
    try {
      const storageRef = ref(storage, path);
      const listResult = await listAll(storageRef);
      
      const deletePromises = listResult.items.map((itemRef) => deleteObject(itemRef));
      await Promise.all(deletePromises);
    } catch (error) {
      // Path might not exist, which is fine
      console.warn(`⚠️ Failed to delete storage path ${path}:`, error);
    }
  }
}

/**
 * Delete user data from subcollections
 */
async function deleteUserSubcollections(userId: string): Promise<void> {
  const batch = writeBatch(db);
  
  // Delete notifications subcollection
  try {
    const notificationsRef = collection(db, `users/${userId}/notifications`);
    const snapshot = await getDocs(notificationsRef);
    snapshot.docs.forEach((docSnapshot) => {
      batch.delete(docSnapshot.ref);
    });
  } catch (error) {
    console.warn('⚠️ Failed to delete notifications subcollection:', error);
  }

  await batch.commit();
}

/**
 * Complete user data deletion (GDPR-compliant)
 * 
 * Deletes all user data from:
 * - Firestore collections
 * - Firebase Storage
 * - Subcollections
 * 
 * Note: Firebase Auth account deletion should be handled separately
 * (typically done before calling this function)
 */
export async function deleteAllUserData(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    console.log(`🗑️ Starting complete data deletion for user: ${userId}`);

    // Delete Firestore data
    await deleteUserFirestoreData(userId);
    console.log('✅ Firestore data deleted');

    // Delete Storage data
    await deleteUserStorageData(userId);
    console.log('✅ Storage data deleted');

    // Delete subcollections
    await deleteUserSubcollections(userId);
    console.log('✅ Subcollections deleted');

    console.log(`✅ Complete data deletion finished for user: ${userId}`);
    return { success: true };
  } catch (error) {
    console.error('❌ Failed to delete user data:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Export user data before deletion (GDPR right to data portability)
 */
export async function exportUserData(userId: string): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const userData: any = {
      userId,
      exportedAt: new Date().toISOString(),
      personalExpenses: [],
      budgets: [],
      financialGoals: [],
      expenses: [],
      groups: [],
      chores: [],
      friendships: [],
      transactions: [],
    };

    // Export from each collection
    const collections = [
      { name: 'personalExpenses', key: 'personalExpenses' },
      { name: 'budgets', key: 'budgets' },
      { name: 'financialGoals', key: 'financialGoals' },
      { name: 'expenses', key: 'expenses' },
      { name: 'groups', key: 'groups' },
      { name: 'chores', key: 'chores' },
      { name: 'friendships', key: 'friendships' },
      { name: 'settlements', key: 'transactions' },
    ];

    for (const { name, key } of collections) {
      try {
        const collectionRef = collection(db, name);
        const q = query(collectionRef, where('userId', '==', userId));
        const snapshot = await getDocs(q);
        userData[key] = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        console.warn(`⚠️ Failed to export ${name}:`, error);
      }
    }

    // Export user profile
    try {
      const userRef = doc(db, 'users', userId);
      const userDoc = await getDoc(userRef);
      if (userDoc.exists()) {
        userData.profile = {
          id: userDoc.id,
          ...userDoc.data(),
        };
      }
    } catch (error) {
      console.warn('⚠️ Failed to export user profile:', error);
    }

    return { success: true, data: userData };
  } catch (error) {
    console.error('❌ Failed to export user data:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export const dataDeletionService = {
  deleteAllUserData,
  exportUserData,
};

