import { getAuth } from '../lib/firebase';
import { useAuthStore } from '../state/useAuthStore';

export interface AuthDiagnosticResult {
  firebaseAuth: {
    initialized: boolean;
    currentUser: boolean;
    authDomain: string;
    projectId: string;
  };
  appState: {
    isAuthenticated: boolean;
    currentUser: boolean;
    isLoading: boolean;
  };
  issues: string[];
  recommendations: string[];
}

export async function runAuthDiagnostic(): Promise<AuthDiagnosticResult> {
  const issues: string[] = [];
  const recommendations: string[] = [];

  // Check Firebase Auth
  // Get Firebase config (will throw error if not configured properly)
  let firebaseConfig;
  try {
    const { getFirebaseConfig } = require('../config/env');
    firebaseConfig = getFirebaseConfig();
  } catch (error) {
    firebaseConfig = { projectId: 'NOT_CONFIGURED', authDomain: 'NOT_CONFIGURED' };
  }
  
  const firebaseAuth = {
    initialized: !!getAuth(),
    currentUser: !!getAuth()?.currentUser,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId,
  };

  // Check App State
  const authState = useAuthStore.getState();
  const appState = {
    isAuthenticated: authState.isAuthenticated,
    currentUser: !!authState.currentUser,
    isLoading: (authState as any).isLoading ?? false,
  };

  // Identify issues
  if (!firebaseAuth.initialized) {
    issues.push('Firebase Auth not initialized');
    recommendations.push('Check Firebase configuration and initialization');
  }

  if (firebaseAuth.currentUser && !appState.isAuthenticated) {
    issues.push('Firebase has user but app state shows not authenticated');
    recommendations.push('Check auth state synchronization');
  }

  if (!firebaseAuth.currentUser && appState.isAuthenticated) {
    issues.push('App state shows authenticated but Firebase has no user');
    recommendations.push('Check auth state management');
  }

  if (appState.isLoading) {
    issues.push('App is in loading state');
    recommendations.push('Wait for authentication process to complete');
  }

  return {
    firebaseAuth,
    appState,
    issues,
    recommendations,
  };
}

export function logAuthDiagnostic(result: AuthDiagnosticResult): void {
  console.log('🔍 Auth Diagnostic Results:');
  console.log('📊 Firebase Auth:', result.firebaseAuth);
  console.log('📊 App State:', result.appState);
  
  if (result.issues.length > 0) {
    console.log('❌ Issues found:');
    result.issues.forEach(issue => console.log(`  • ${issue}`));
  }
  
  if (result.recommendations.length > 0) {
    console.log('💡 Recommendations:');
    result.recommendations.forEach(rec => console.log(`  • ${rec}`));
  }
}
