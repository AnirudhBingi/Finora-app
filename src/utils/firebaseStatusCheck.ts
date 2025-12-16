import { getAuth, getFirestore } from '../lib/firebase';
import { getCurrentUserId } from './authUtils';
import { collection, addDoc, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, deleteUser } from 'firebase/auth';

export interface FirebaseStatus {
  auth: {
    initialized: boolean;
    currentUser: string | null;
    canCreateUser: boolean;
    canSignIn: boolean;
    error?: string;
  };
  firestore: {
    initialized: boolean;
    canRead: boolean;
    canWrite: boolean;
    error?: string;
  };
  overall: {
    status: 'healthy' | 'partial' | 'failed';
    message: string;
  };
}

export async function checkFirebaseStatus(): Promise<FirebaseStatus> {
  console.log('🔍 Running comprehensive Firebase status check...');
  
  const auth = getAuth();
  const db = getFirestore();
  const status: FirebaseStatus = {
    auth: {
      initialized: false,
      currentUser: null,
      canCreateUser: false,
      canSignIn: false
    },
    firestore: {
      initialized: false,
      canRead: false,
      canWrite: false
    },
    overall: {
      status: 'failed',
      message: 'Checking...'
    }
  };

  // Test Firebase Auth
  try {
    // auth is already imported from ../lib/firebase
    status.auth.initialized = !!auth;
    status.auth.currentUser = getCurrentUserId();
    
    console.log('🔐 Testing Firebase Auth...');
    
    // Test user creation (with cleanup)
    const testEmail = `test-${Date.now()}@billchop.com`;
    const testPassword = 'test123456';
    
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, testEmail, testPassword);
      status.auth.canCreateUser = true;
      console.log('✅ Auth: User creation works');
      
      // Test sign in
      await signOut(auth);
      await signInWithEmailAndPassword(auth, testEmail, testPassword);
      status.auth.canSignIn = true;
      console.log('✅ Auth: Sign in works');
      
      // Cleanup test user
      if (getCurrentUserId()) {
        if (auth.currentUser) await deleteUser(auth.currentUser);
        console.log('🧹 Auth: Test user cleaned up');
      }
    } catch (authError: any) {
      status.auth.error = authError.message;
      console.log('❌ Auth error:', authError.message);
    }
  } catch (error: any) {
    status.auth.error = error.message;
    console.log('❌ Auth initialization failed:', error.message);
  }

  // Test Firestore
  try {
    status.firestore.initialized = !!db;
    console.log('📄 Testing Firestore...');
    
    // Test read
    try {
      const testCollection = collection(db, 'test');
      await getDocs(testCollection);
      status.firestore.canRead = true;
      console.log('✅ Firestore: Read works');
    } catch (readError: any) {
      console.log('❌ Firestore read error:', readError.message);
    }
    
    // Test write (requires auth)
    // auth is already imported from ../lib/firebase
    if (getCurrentUserId()) {
      try {
        const testDoc = await addDoc(collection(db, 'test'), {
          message: 'Firebase test',
          timestamp: new Date(),
          userId: getCurrentUserId()
        });
        status.firestore.canWrite = true;
        console.log('✅ Firestore: Write works');
        
        // Cleanup test document
        await deleteDoc(testDoc);
        console.log('🧹 Firestore: Test document cleaned up');
      } catch (writeError: any) {
        status.firestore.error = writeError.message;
        console.log('❌ Firestore write error:', writeError.message);
      }
    } else {
      status.firestore.error = 'No authenticated user for write test';
      console.log('⚠️ Firestore: Skipping write test (no authenticated user)');
    }
  } catch (error: any) {
    status.firestore.error = error.message;
    console.log('❌ Firestore initialization failed:', error.message);
  }

  // Determine overall status
  if (status.auth.initialized && status.auth.canCreateUser && status.firestore.initialized) {
    if (status.firestore.canWrite) {
      status.overall.status = 'healthy';
      status.overall.message = '🟢 Firebase is fully operational';
    } else {
      status.overall.status = 'partial';
      status.overall.message = '🟡 Firebase Auth works, Firestore may have permission issues';
    }
  } else if (status.auth.initialized || status.firestore.initialized) {
    status.overall.status = 'partial';
    status.overall.message = '🟡 Firebase is partially working';
  } else {
    status.overall.status = 'failed';
    status.overall.message = '🔴 Firebase is not working';
  }

  console.log('📊 Firebase Status Check Complete:', status.overall.message);
  return status;
}

export function logFirebaseStatus(status: FirebaseStatus) {
  console.log('\n📋 === FIREBASE STATUS REPORT ===');
  console.log(`Overall: ${status.overall.message}`);
  console.log('\n🔐 AUTH STATUS:');
  console.log(`  Initialized: ${status.auth.initialized ? '✅' : '❌'}`);
  console.log(`  Current User: ${status.auth.currentUser || 'None'}`);
  console.log(`  Can Create User: ${status.auth.canCreateUser ? '✅' : '❌'}`);
  console.log(`  Can Sign In: ${status.auth.canSignIn ? '✅' : '❌'}`);
  if (status.auth.error) console.log(`  Error: ${status.auth.error}`);
  
  console.log('\n📄 FIRESTORE STATUS:');
  console.log(`  Initialized: ${status.firestore.initialized ? '✅' : '❌'}`);
  console.log(`  Can Read: ${status.firestore.canRead ? '✅' : '❌'}`);
  console.log(`  Can Write: ${status.firestore.canWrite ? '✅' : '❌'}`);
  if (status.firestore.error) console.log(`  Error: ${status.firestore.error}`);
  
  console.log('\n🔧 RECOMMENDATIONS:');
  if (status.overall.status === 'failed') {
    console.log('  - Check Firebase configuration in firebase.ts');
    console.log('  - Verify Firebase project settings');
    console.log('  - Check network connectivity');
  } else if (status.overall.status === 'partial') {
    console.log('  - Check Firestore security rules');
    console.log('  - Verify user authentication before Firestore operations');
  } else {
    console.log('  - Firebase is working correctly! 🎉');
  }
  console.log('================================\n');
}