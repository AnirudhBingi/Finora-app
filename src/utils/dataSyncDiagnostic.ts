import { getAuth, getFirestore } from '../lib/firebase';
import { doc as fsDoc, setDoc as fsSetDoc, getDoc as fsGetDoc, deleteDoc as fsDeleteDoc, collection as fsCollection } from 'firebase/firestore';
import { useAuthStore } from '../state/useAuthStore';
import { useSharedExpenseStore } from '../state/stores/useSharedExpenseStore';
import { usePersonalFinanceStore } from '../state/stores/usePersonalFinanceStore';
import { useProfileStore } from '../state/stores/useProfileStore';
import { getCurrentUserId } from './authUtils';
import { personalFinanceService } from '../services/facade/personalFinanceService';
import { profileService } from '../services/facade/profileService';

export interface DataSyncDiagnostic {
  authentication: {
    isAuthenticated: boolean;
    currentUser: any;
    firebaseUID: string | null;
  };
  firebase: {
    authConnected: boolean;
    firestoreConnected: boolean;
    canRead: boolean;
    canWrite: boolean;
  };
  data: {
    personalExpenses: {
      local: number;
      firebase: number;
      synced: boolean;
    };
    userProfile: {
      local: any;
      firebase: any;
      synced: boolean;
    };
    preferences: {
      local: any;
      firebase: any;
      synced: boolean;
    };
  };
  issues: string[];
  recommendations: string[];
}

export async function runDataSyncDiagnostic(): Promise<DataSyncDiagnostic> {
  console.log('🔍 Running comprehensive data sync diagnostic...');
  const auth = getAuth();
  const db = getFirestore();
  
  const diagnostic: DataSyncDiagnostic = {
    authentication: {
      isAuthenticated: false,
      currentUser: null,
      firebaseUID: null
    },
    firebase: {
      authConnected: false,
      firestoreConnected: false,
      canRead: false,
      canWrite: false
    },
    data: {
      personalExpenses: {
        local: 0,
        firebase: 0,
        synced: false
      },
      userProfile: {
        local: null,
        firebase: null,
        synced: false
      },
      preferences: {
        local: null,
        firebase: null,
        synced: false
      }
    },
    issues: [],
    recommendations: []
  };

  try {
    // 1. Check Authentication
    console.log('🔐 Checking authentication...');
    const authStore = useAuthStore.getState();
    const currentUser = authStore.currentUser;
    
    diagnostic.authentication.isAuthenticated = !!currentUser;
    diagnostic.authentication.currentUser = currentUser;
    diagnostic.authentication.firebaseUID = currentUser?.id || null;

    if (!currentUser) {
      diagnostic.issues.push('No authenticated user found');
      diagnostic.recommendations.push('User needs to sign in');
      return diagnostic;
    }

    // 2. Check Firebase Connection
    console.log('🔥 Checking Firebase connection...');
    diagnostic.firebase.authConnected = !!getCurrentUserId();
    diagnostic.firebase.firestoreConnected = !!db;

    // Test Firebase read/write capabilities
    try {
      const testDocRef = fsDoc(db, 'test', 'connection-test');
      await fsSetDoc(testDocRef, { test: true, timestamp: new Date() });
      diagnostic.firebase.canWrite = true;
      
      const testDoc = await fsGetDoc(testDocRef);
      diagnostic.firebase.canRead = testDoc.exists();
      
      // Cleanup test document
      await fsDeleteDoc(testDocRef);
    } catch (error) {
      diagnostic.issues.push(`Firebase read/write test failed: ${error}`);
    }

    // 3. Check Data Synchronization
    console.log('📊 Checking data synchronization...');
    
    // Get local data
    const sharedExpenseStore = useSharedExpenseStore.getState();
    const personalFinanceStore = usePersonalFinanceStore.getState();
    const profileStore = useProfileStore.getState();
    
    diagnostic.data.personalExpenses.local = personalFinanceStore.personalExpenses.length;
    diagnostic.data.userProfile.local = profileStore.currentUser;
    diagnostic.data.preferences.local = profileStore.currentUser?.preferences;

    // Get Firebase data
    try {
      const firebasePersonalExpenses = await personalFinanceService.getPersonalExpenses(currentUser.id);
      diagnostic.data.personalExpenses.firebase = firebasePersonalExpenses.length;
      
      // Check if local and Firebase data match
      const localExpenseIds = new Set(personalFinanceStore.personalExpenses.map(e => e.id));
      const firebaseExpenseIds = new Set(firebasePersonalExpenses.map(e => e.id));
      
      diagnostic.data.personalExpenses.synced = 
        localExpenseIds.size === firebaseExpenseIds.size &&
        [...localExpenseIds].every(id => firebaseExpenseIds.has(id));

      if (!diagnostic.data.personalExpenses.synced) {
        diagnostic.issues.push('Personal expenses not synchronized between local and Firebase');
        diagnostic.recommendations.push('Run data reconciliation or refresh the app');
      }

    } catch (error) {
      diagnostic.issues.push(`Failed to fetch Firebase personal expenses: ${error}`);
    }

    // 4. Check User Profile Sync
    try {
      const firebaseUserProfile = await profileService.user.get(currentUser.id);
      diagnostic.data.userProfile.firebase = firebaseUserProfile;
      
      diagnostic.data.userProfile.synced = 
        JSON.stringify(diagnostic.data.userProfile.local) === 
        JSON.stringify(firebaseUserProfile);

      if (!diagnostic.data.userProfile.synced) {
        diagnostic.issues.push('User profile not synchronized');
        diagnostic.recommendations.push('Update user profile or refresh the app');
      }

    } catch (error) {
      diagnostic.issues.push(`Failed to fetch Firebase user profile: ${error}`);
    }

    // 5. Check Preferences Sync
    try {
      const userDocRef = fsDoc(db, 'users', currentUser.id);
      const userDocSnap = await fsGetDoc(userDocRef);
      const firebasePreferences = userDocSnap.exists() ? (userDocSnap.data() as any)?.preferences ?? null : null;
      diagnostic.data.preferences.firebase = firebasePreferences;
      
      diagnostic.data.preferences.synced = 
        JSON.stringify(diagnostic.data.preferences.local) === 
        JSON.stringify(firebasePreferences);
      
      if (!diagnostic.data.preferences.synced) {
        diagnostic.issues.push('User preferences not synchronized');
        diagnostic.recommendations.push('Update preferences or refresh the app');
      }

    } catch (error) {
      diagnostic.issues.push(`Failed to fetch Firebase preferences: ${error}`);
    }

    // 6. Generate Recommendations
    if (diagnostic.issues.length === 0) {
      diagnostic.recommendations.push('All systems are synchronized and working correctly');
    } else {
      if (!diagnostic.firebase.canRead || !diagnostic.firebase.canWrite) {
        diagnostic.recommendations.push('Check Firebase configuration and permissions');
      }
      if (diagnostic.data.personalExpenses.local === 0 && diagnostic.data.personalExpenses.firebase > 0) {
        diagnostic.recommendations.push('Local data not loaded - try refreshing the app');
      }
      if (diagnostic.data.personalExpenses.local > 0 && diagnostic.data.personalExpenses.firebase === 0) {
        diagnostic.recommendations.push('Data not synced to Firebase - check network connection');
      }
    }

  } catch (error) {
    diagnostic.issues.push(`Diagnostic failed: ${error}`);
    diagnostic.recommendations.push('Check app configuration and try again');
  }

  console.log('✅ Data sync diagnostic complete');
  return diagnostic;
}

export function logDataSyncDiagnostic(diagnostic: DataSyncDiagnostic) {
  console.log('\n📋 === DATA SYNC DIAGNOSTIC REPORT ===');
  console.log('🔐 Authentication:', diagnostic.authentication.isAuthenticated ? '✅ Authenticated' : '❌ Not authenticated');
  console.log('👤 User ID:', diagnostic.authentication.firebaseUID || 'None');
  console.log('🔥 Firebase Auth:', diagnostic.firebase.authConnected ? '✅ Connected' : '❌ Disconnected');
  console.log('🔥 Firebase Firestore:', diagnostic.firebase.firestoreConnected ? '✅ Connected' : '❌ Disconnected');
  console.log('📖 Firebase Read:', diagnostic.firebase.canRead ? '✅ Working' : '❌ Failed');
  console.log('✍️ Firebase Write:', diagnostic.firebase.canWrite ? '✅ Working' : '❌ Failed');
  
  console.log('\n📊 Data Synchronization:');
  console.log('💰 Personal Expenses:');
  console.log(`   Local: ${diagnostic.data.personalExpenses.local}`);
  console.log(`   Firebase: ${diagnostic.data.personalExpenses.firebase}`);
  console.log(`   Synced: ${diagnostic.data.personalExpenses.synced ? '✅' : '❌'}`);
  
  console.log('👤 User Profile:');
  console.log(`   Synced: ${diagnostic.data.userProfile.synced ? '✅' : '❌'}`);
  
  console.log('⚙️ Preferences:');
  console.log(`   Synced: ${diagnostic.data.preferences.synced ? '✅' : '❌'}`);
  
  if (diagnostic.issues.length > 0) {
    console.log('\n⚠️ Issues Found:');
    diagnostic.issues.forEach(issue => console.log(`   - ${issue}`));
  }
  
  if (diagnostic.recommendations.length > 0) {
    console.log('\n💡 Recommendations:');
    diagnostic.recommendations.forEach(rec => console.log(`   - ${rec}`));
  }
  
  console.log('\n=====================================\n');
}
