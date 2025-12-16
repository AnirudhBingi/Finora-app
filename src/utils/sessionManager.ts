/**
 * Session Manager
 * 
 * Handles session management for authenticated users:
 * - Token refresh monitoring
 * - Auto-logout on token expiry
 * - Session timeout handling
 * - Network failure recovery
 * 
 * @module utils/sessionManager
 */

import { getAuth } from '../lib/firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { devConsole } from './consoleCleanup';

export interface SessionConfig {
  /** Session timeout in milliseconds (default: 7 days) */
  sessionTimeout?: number;
  /** Check interval in milliseconds (default: 5 minutes) */
  checkInterval?: number;
  /** Enable auto-logout on token expiry (default: true) */
  autoLogoutOnExpiry?: boolean;
}

const DEFAULT_CONFIG: Required<SessionConfig> = {
  sessionTimeout: 7 * 24 * 60 * 60 * 1000, // 7 days
  checkInterval: 5 * 60 * 1000, // 5 minutes
  autoLogoutOnExpiry: true,
};

class SessionManager {
  private config: Required<SessionConfig>;
  private checkIntervalId: NodeJS.Timeout | null = null;
  private authStateUnsubscribe: (() => void) | null = null;
  private currentUser: FirebaseUser | null = null;
  private sessionStartTime: number | null = null;
  private onSessionExpired: (() => void) | null = null;

  constructor(config: SessionConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.initialize();
  }

  /**
   * Initialize session manager
   */
  private initialize(): void {
    const auth = getAuth();
    
    // Listen to auth state changes
    this.authStateUnsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        if (user) {
          this.currentUser = user;
          this.sessionStartTime = Date.now();
          this.startSessionMonitoring();
          devConsole.log('✅ Session Manager: User authenticated, session monitoring started');
        } else {
          this.currentUser = null;
          this.sessionStartTime = null;
          this.stopSessionMonitoring();
          devConsole.log('✅ Session Manager: User signed out, session monitoring stopped');
        }
      },
      (error) => {
        devConsole.error('❌ Session Manager: Auth state change error:', error);
        // Handle auth errors (e.g., token expired, network error)
        this.handleAuthError(error);
      }
    );
  }

  /**
   * Start monitoring session
   */
  private startSessionMonitoring(): void {
    if (this.checkIntervalId) {
      this.stopSessionMonitoring();
    }

    this.checkIntervalId = setInterval(() => {
      this.checkSession();
    }, this.config.checkInterval);

    // Check immediately
    this.checkSession();
  }

  /**
   * Stop monitoring session
   */
  private stopSessionMonitoring(): void {
    if (this.checkIntervalId) {
      clearInterval(this.checkIntervalId);
      this.checkIntervalId = null;
    }
  }

  /**
   * Check session validity
   */
  private checkSession(): void {
    if (!this.currentUser || !this.sessionStartTime) {
      return;
    }

    const auth = getAuth();
    const currentTime = Date.now();
    const sessionAge = currentTime - this.sessionStartTime;

    // Check if session has expired
    if (sessionAge > this.config.sessionTimeout) {
      devConsole.warn('⚠️ Session Manager: Session timeout exceeded');
      if (this.config.autoLogoutOnExpiry) {
        this.handleSessionExpired();
      }
      return;
    }

    // Check if Firebase token is still valid
    this.currentUser.getIdTokenResult()
      .then((tokenResult) => {
        const expirationTime = tokenResult.expirationTime ? new Date(tokenResult.expirationTime).getTime() : null;
        
        if (expirationTime && expirationTime < currentTime) {
          devConsole.warn('⚠️ Session Manager: Firebase token expired');
          if (this.config.autoLogoutOnExpiry) {
            this.handleSessionExpired();
          }
        } else if (expirationTime) {
          const timeUntilExpiry = expirationTime - currentTime;
          // Warn if token expires in less than 1 hour
          if (timeUntilExpiry < 60 * 60 * 1000) {
            devConsole.log(`⚠️ Session Manager: Token expires in ${Math.round(timeUntilExpiry / 60000)} minutes`);
          }
        }
      })
      .catch((error) => {
        devConsole.error('❌ Session Manager: Failed to check token:', error);
        // If we can't get token, it might be expired or invalid
        if (this.config.autoLogoutOnExpiry) {
          this.handleAuthError(error);
        }
      });
  }

  /**
   * Handle auth errors
   */
  private handleAuthError(error: any): void {
    const errorCode = error?.code || error?.message || '';
    
    // Handle specific Firebase auth errors
    if (errorCode.includes('auth/user-token-expired') || 
        errorCode.includes('auth/invalid-user-token') ||
        errorCode.includes('auth/user-disabled')) {
      devConsole.warn('⚠️ Session Manager: Auth error detected, triggering session expired');
      if (this.config.autoLogoutOnExpiry) {
        this.handleSessionExpired();
      }
    } else if (errorCode.includes('auth/network-request-failed')) {
      devConsole.warn('⚠️ Session Manager: Network error, will retry on next check');
      // Don't logout on network errors, just log
    } else {
      devConsole.error('❌ Session Manager: Unknown auth error:', error);
    }
  }

  /**
   * Handle session expired
   */
  private handleSessionExpired(): void {
    devConsole.log('🔄 Session Manager: Session expired, triggering logout');
    
    if (this.onSessionExpired) {
      this.onSessionExpired();
    } else {
      // Default: sign out user
      this.signOut();
    }
  }

  /**
   * Sign out user
   */
  private async signOut(): Promise<void> {
    try {
      const auth = getAuth();
      const { signOut } = await import('firebase/auth');
      await signOut(auth);
      devConsole.log('✅ Session Manager: User signed out due to session expiry');
    } catch (error) {
      devConsole.error('❌ Session Manager: Failed to sign out:', error);
    }
  }

  /**
   * Set callback for session expired
   */
  setOnSessionExpired(callback: () => void): void {
    this.onSessionExpired = callback;
  }

  /**
   * Get current session info
   */
  getSessionInfo(): {
    isActive: boolean;
    sessionAge: number | null;
    userId: string | null;
  } {
    return {
      isActive: this.currentUser !== null,
      sessionAge: this.sessionStartTime ? Date.now() - this.sessionStartTime : null,
      userId: this.currentUser?.uid || null,
    };
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.stopSessionMonitoring();
    if (this.authStateUnsubscribe) {
      this.authStateUnsubscribe();
      this.authStateUnsubscribe = null;
    }
    this.currentUser = null;
    this.sessionStartTime = null;
    this.onSessionExpired = null;
  }
}

// Singleton instance
let sessionManagerInstance: SessionManager | null = null;

/**
 * Get session manager instance
 */
export function getSessionManager(config?: SessionConfig): SessionManager {
  if (!sessionManagerInstance) {
    sessionManagerInstance = new SessionManager(config);
  }
  return sessionManagerInstance;
}

/**
 * Initialize session manager (call this in App.tsx or root component)
 */
export function initializeSessionManager(config?: SessionConfig): SessionManager {
  const manager = getSessionManager(config);
  
  // Set up auto-logout callback
  manager.setOnSessionExpired(async () => {
    try {
      const { useAuthStore } = await import('../state/useAuthStore');
      await useAuthStore.getState().signOut();
    } catch (error) {
      devConsole.error('❌ Failed to sign out via auth store:', error);
    }
  });
  
  return manager;
}

export default getSessionManager;

