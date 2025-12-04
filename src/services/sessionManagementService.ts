/**
 * Session Management Service
 * 
 * Provides comprehensive session management with automatic timeouts,
 * device tracking, security monitoring, and Firebase integration.
 */

import { doc, setDoc, getDoc, serverTimestamp, collection, query, where, getDocs, orderBy, limit, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Session Management Types and Interfaces
export type SessionStatus = 'active' | 'expired' | 'terminated' | 'suspended';

export type SessionSecurityLevel = 'low' | 'medium' | 'high' | 'critical';

export interface SessionInfo {
  id: string;
  userId: string;
  deviceId: string;
  deviceInfo: {
    platform: string;
    version: string;
    model?: string;
    manufacturer?: string;
  };
  location?: {
    lat: number;
    lng: number;
    city?: string;
    country?: string;
  };
  ipAddress?: string;
  userAgent?: string;
  status: SessionStatus;
  securityLevel: SessionSecurityLevel;
  createdAt: Date;
  lastActivity: Date;
  expiresAt: Date;
  autoLogoutAt?: Date;
  metadata: {
    loginMethod: string;
    biometricUsed?: boolean;
    twoFactorUsed?: boolean;
    riskScore?: number;
    flags?: string[];
  };
}

export interface SessionActivity {
  id: string;
  sessionId: string;
  userId: string;
  activity: string;
  timestamp: Date;
  metadata?: any;
}

export interface SessionSecurityEvent {
  id: string;
  sessionId: string;
  userId: string;
  eventType: 'login' | 'logout' | 'timeout' | 'suspicious_activity' | 'device_change' | 'location_change' | 'security_violation';
  severity: SessionSecurityLevel;
  description: string;
  timestamp: Date;
  metadata?: any;
}

export interface SessionSettings {
  userId: string;
  sessionTimeout: number; // in minutes
  autoLogout: boolean;
  deviceTracking: boolean;
  locationTracking: boolean;
  securityMonitoring: boolean;
  maxConcurrentSessions: number;
  requireReauthForSensitiveActions: boolean;
  biometricTimeout: number; // in minutes
  twoFactorTimeout: number; // in minutes
  lastUpdated: Date;
}

// Storage keys for session data
const SESSION_STORAGE_KEYS = {
  CURRENT_SESSION: 'current_session',
  SESSION_SETTINGS: 'session_settings',
  SESSION_HISTORY: 'session_history',
  SECURITY_EVENTS: 'session_security_events',
  DEVICE_INFO: 'device_info',
};

export class SessionManagementService {
  private static instance: SessionManagementService;
  private currentSession: SessionInfo | null = null;
  private sessionTimeout: NodeJS.Timeout | null = null;
  private activityTimeout: NodeJS.Timeout | null = null;
  private settings: SessionSettings | null = null;
  
  // Default settings
  private readonly DEFAULT_SESSION_TIMEOUT = 30; // 30 minutes
  private readonly DEFAULT_BIOMETRIC_TIMEOUT = 5; // 5 minutes
  private readonly DEFAULT_TWO_FACTOR_TIMEOUT = 10; // 10 minutes
  private readonly ACTIVITY_CHECK_INTERVAL = 60000; // 1 minute

  private constructor() {
    this.initializeService();
  }

  public static getInstance(): SessionManagementService {
    if (!SessionManagementService.instance) {
      SessionManagementService.instance = new SessionManagementService();
    }
    return SessionManagementService.instance;
  }

  /**
   * Initialize the session management service
   */
  private async initializeService(): Promise<void> {
    try {
      await this.loadSettings();
      await this.loadCurrentSession();
      this.startActivityMonitoring();
    } catch (error) {
      console.error('❌ Failed to initialize session management service:', error);
    }
  }

  /**
   * Create new session
   */
  public async createSession(
    userId: string,
    deviceInfo: any,
    loginMethod: string = 'password',
    metadata: any = {}
  ): Promise<SessionInfo> {
    try {
      if (!userId) {
        throw new Error('User ID is required');
      }

      // Check for existing sessions
      await this.cleanupExpiredSessions(userId);
      
      // Check session limits
      const activeSessions = await this.getActiveSessions(userId);
      if (activeSessions.length >= (this.settings?.maxConcurrentSessions || 3)) {
        await this.terminateOldestSession(userId);
      }

      // Create new session
      const sessionId = `session_${userId}_${Date.now()}`;
      const now = new Date();
      const expiresAt = new Date(now.getTime() + (this.settings?.sessionTimeout || this.DEFAULT_SESSION_TIMEOUT) * 60 * 1000);

      const session: SessionInfo = {
        id: sessionId,
        userId,
        deviceId: deviceInfo.deviceId || 'unknown',
        deviceInfo: {
          platform: deviceInfo.platform || 'unknown',
          version: deviceInfo.version || 'unknown',
          model: deviceInfo.model,
          manufacturer: deviceInfo.manufacturer,
        },
        location: metadata.location,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
        status: 'active',
        securityLevel: this.calculateSecurityLevel(loginMethod, metadata),
        createdAt: now,
        lastActivity: now,
        expiresAt,
        metadata: {
          loginMethod,
          biometricUsed: metadata.biometricUsed || false,
          twoFactorUsed: metadata.twoFactorUsed || false,
          riskScore: metadata.riskScore || 0,
          flags: metadata.flags || [],
        },
      };

      // Save to Firebase
      const sessionRef = doc(db, 'userSessions', sessionId);
      await setDoc(sessionRef, {
        ...session,
        createdAt: serverTimestamp(),
        lastActivity: serverTimestamp(),
        expiresAt: serverTimestamp(),
      });

      // Save to local storage
      await AsyncStorage.setItem(SESSION_STORAGE_KEYS.CURRENT_SESSION, JSON.stringify(session));

      this.currentSession = session;

      // Set up session timeout
      this.setupSessionTimeout(session);

      // Log security event
      await this.logSecurityEvent(sessionId, userId, 'login', 'low', 'User logged in', {
        loginMethod,
        deviceInfo: session.deviceInfo,
      });

      return session;
    } catch (error: any) {
      console.error('❌ Failed to create session:', error);
      throw error;
    }
  }

  /**
   * Update session activity
   */
  public async updateSessionActivity(activity: string, metadata?: any): Promise<void> {
    try {
      if (!this.currentSession) {
        return;
      }

      const now = new Date();
      this.currentSession.lastActivity = now;

      // Update Firebase
      const sessionRef = doc(db, 'userSessions', this.currentSession.id);
      await setDoc(sessionRef, {
        lastActivity: serverTimestamp(),
      }, { merge: true });

      // Update local storage
      await AsyncStorage.setItem(SESSION_STORAGE_KEYS.CURRENT_SESSION, JSON.stringify(this.currentSession));

      // Log activity
      await this.logActivity(this.currentSession.id, this.currentSession.userId, activity, metadata);

      // Reset activity timeout
      this.resetActivityTimeout();
    } catch (error: any) {
      console.error('❌ Failed to update session activity:', error);
    }
  }

  /**
   * Extend session
   */
  public async extendSession(minutes?: number): Promise<boolean> {
    try {
      if (!this.currentSession) {
        return false;
      }

      const extensionMinutes = minutes || (this.settings?.sessionTimeout || this.DEFAULT_SESSION_TIMEOUT);
      const newExpiresAt = new Date(Date.now() + extensionMinutes * 60 * 1000);

      this.currentSession.expiresAt = newExpiresAt;

      // Update Firebase
      const sessionRef = doc(db, 'userSessions', this.currentSession.id);
      await setDoc(sessionRef, {
        expiresAt: serverTimestamp(),
      }, { merge: true });

      // Update local storage
      await AsyncStorage.setItem(SESSION_STORAGE_KEYS.CURRENT_SESSION, JSON.stringify(this.currentSession));

      // Reset session timeout
      this.setupSessionTimeout(this.currentSession);

      return true;
    } catch (error: any) {
      console.error('❌ Failed to extend session:', error);
      return false;
    }
  }

  /**
   * Terminate session
   */
  public async terminateSession(reason: string = 'user_logout'): Promise<void> {
    try {
      if (!this.currentSession) {
        return;
      }

      const sessionId = this.currentSession.id;
      const userId = this.currentSession.userId;

      // Update session status
      this.currentSession.status = 'terminated';

      // Update Firebase
      const sessionRef = doc(db, 'userSessions', sessionId);
      await setDoc(sessionRef, {
        status: 'terminated',
        terminatedAt: serverTimestamp(),
        terminationReason: reason,
      }, { merge: true });

      // Clear local session
      await AsyncStorage.removeItem(SESSION_STORAGE_KEYS.CURRENT_SESSION);
      this.currentSession = null;

      // Clear timeouts
      if (this.sessionTimeout) {
        clearTimeout(this.sessionTimeout);
        this.sessionTimeout = null;
      }

      if (this.activityTimeout) {
        clearTimeout(this.activityTimeout);
        this.activityTimeout = null;
      }

      // Log security event
      await this.logSecurityEvent(sessionId, userId, 'logout', 'low', `Session terminated: ${reason}`);
    } catch (error: any) {
      console.error('❌ Failed to terminate session:', error);
    }
  }

  /**
   * Suspend session
   */
  public async suspendSession(reason: string, severity: SessionSecurityLevel = 'medium'): Promise<void> {
    try {
      if (!this.currentSession) {
        return;
      }

      const sessionId = this.currentSession.id;
      const userId = this.currentSession.userId;

      // Update session status
      this.currentSession.status = 'suspended';

      // Update Firebase
      const sessionRef = doc(db, 'userSessions', sessionId);
      await setDoc(sessionRef, {
        status: 'suspended',
        suspendedAt: serverTimestamp(),
        suspensionReason: reason,
      }, { merge: true });

      // Update local storage
      await AsyncStorage.setItem(SESSION_STORAGE_KEYS.CURRENT_SESSION, JSON.stringify(this.currentSession));

      // Log security event
      await this.logSecurityEvent(sessionId, userId, 'security_violation', severity, `Session suspended: ${reason}`);
    } catch (error: any) {
      console.error('❌ Failed to suspend session:', error);
    }
  }

  /**
   * Check session validity
   */
  public async isSessionValid(): Promise<boolean> {
    try {
      if (!this.currentSession) {
        return false;
      }

      const now = new Date();
      
      // Check if session is expired
      if (now > this.currentSession.expiresAt) {
        await this.terminateSession('session_expired');
        return false;
      }

      // Check if session is terminated or suspended
      if (this.currentSession.status === 'terminated' || this.currentSession.status === 'suspended') {
        return false;
      }

      return true;
    } catch (error: any) {
      console.error('❌ Failed to check session validity:', error);
      return false;
    }
  }

  /**
   * Get current session
   */
  public getCurrentSession(): SessionInfo | null {
    return this.currentSession;
  }

  /**
   * Get active sessions for user
   */
  public async getActiveSessions(userId: string): Promise<SessionInfo[]> {
    try {
      const sessionsRef = collection(db, 'userSessions');
      const q = query(
        sessionsRef,
        where('userId', '==', userId),
        where('status', '==', 'active'),
        orderBy('lastActivity', 'desc')
      );

      const querySnapshot = await getDocs(q);
      const sessions: SessionInfo[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        sessions.push({
          id: doc.id,
          userId: data.userId,
          deviceId: data.deviceId,
          deviceInfo: data.deviceInfo,
          location: data.location,
          ipAddress: data.ipAddress,
          userAgent: data.userAgent,
          status: data.status,
          securityLevel: data.securityLevel,
          createdAt: data.createdAt?.toDate?.() || new Date(),
          lastActivity: data.lastActivity?.toDate?.() || new Date(),
          expiresAt: data.expiresAt?.toDate?.() || new Date(),
          metadata: data.metadata || {},
        });
      });

      return sessions;
    } catch (error: any) {
      console.error('❌ Failed to get active sessions:', error);
      return [];
    }
  }

  /**
   * Terminate all sessions for user
   */
  public async terminateAllSessions(userId: string, reason: string = 'security_logout'): Promise<void> {
    try {
      const activeSessions = await this.getActiveSessions(userId);
      
      for (const session of activeSessions) {
        const sessionRef = doc(db, 'userSessions', session.id);
        await setDoc(sessionRef, {
          status: 'terminated',
          terminatedAt: serverTimestamp(),
          terminationReason: reason,
        }, { merge: true });
      }

      // If current session belongs to this user, terminate it
      if (this.currentSession?.userId === userId) {
        await this.terminateSession(reason);
      }
    } catch (error: any) {
      console.error('❌ Failed to terminate all sessions:', error);
    }
  }

  /**
   * Update session settings
   */
  public async updateSessionSettings(userId: string, updates: Partial<SessionSettings>): Promise<boolean> {
    try {
      if (!this.settings) {
        await this.loadSettings();
      }

      const updatedSettings: SessionSettings = {
        ...this.settings!,
        ...updates,
        userId,
        lastUpdated: new Date(),
      };

      // Save to Firebase
      const settingsRef = doc(db, 'sessionSettings', userId);
      await setDoc(settingsRef, {
        ...updatedSettings,
        lastUpdated: serverTimestamp(),
      });

      // Save to local storage
      await AsyncStorage.setItem(SESSION_STORAGE_KEYS.SESSION_SETTINGS, JSON.stringify(updatedSettings));

      this.settings = updatedSettings;

      return true;
    } catch (error: any) {
      console.error('❌ Failed to update session settings:', error);
      return false;
    }
  }

  /**
   * Get session settings
   */
  public async getSessionSettings(): Promise<SessionSettings | null> {
    try {
      if (!this.settings) {
        await this.loadSettings();
      }
      return this.settings;
    } catch (error: any) {
      console.error('❌ Failed to get session settings:', error);
      return null;
    }
  }

  /**
   * Setup session timeout
   */
  private setupSessionTimeout(session: SessionInfo): void {
    if (this.sessionTimeout) {
      clearTimeout(this.sessionTimeout);
    }

    const timeoutMs = session.expiresAt.getTime() - Date.now();
    
    this.sessionTimeout = setTimeout(async () => {
      await this.terminateSession('session_timeout');
    }, timeoutMs);
  }

  /**
   * Reset activity timeout
   */
  private resetActivityTimeout(): void {
    if (this.activityTimeout) {
      clearTimeout(this.activityTimeout);
    }

    this.activityTimeout = setTimeout(async () => {
      await this.updateSessionActivity('idle_check');
    }, this.ACTIVITY_CHECK_INTERVAL);
  }

  /**
   * Start activity monitoring
   */
  private startActivityMonitoring(): void {
    this.resetActivityTimeout();
  }

  /**
   * Calculate security level
   */
  private calculateSecurityLevel(loginMethod: string, metadata: any): SessionSecurityLevel {
    let score = 0;

    if (loginMethod === 'biometric') score += 3;
    if (loginMethod === 'password') score += 1;
    if (metadata.twoFactorUsed) score += 2;
    if (metadata.biometricUsed) score += 1;
    if (metadata.riskScore && metadata.riskScore > 70) score -= 2;

    if (score >= 4) return 'high';
    if (score >= 2) return 'medium';
    return 'low';
  }

  /**
   * Cleanup expired sessions
   */
  private async cleanupExpiredSessions(userId: string): Promise<void> {
    try {
      const sessionsRef = collection(db, 'userSessions');
      const q = query(
        sessionsRef,
        where('userId', '==', userId),
        where('status', '==', 'active')
      );

      const querySnapshot = await getDocs(q);
      const now = new Date();

      for (const docSnapshot of querySnapshot.docs) {
        const data = docSnapshot.data();
        const expiresAt = data.expiresAt?.toDate?.();
        
        if (expiresAt && now > expiresAt) {
          await deleteDoc(docSnapshot.ref);
        }
      }
    } catch (error: any) {
      console.error('❌ Failed to cleanup expired sessions:', error);
    }
  }

  /**
   * Terminate oldest session
   */
  private async terminateOldestSession(userId: string): Promise<void> {
    try {
      const activeSessions = await this.getActiveSessions(userId);
      
      if (activeSessions.length > 0) {
        const oldestSession = activeSessions[activeSessions.length - 1];
        const sessionRef = doc(db, 'userSessions', oldestSession.id);
        await setDoc(sessionRef, {
          status: 'terminated',
          terminatedAt: serverTimestamp(),
          terminationReason: 'session_limit_exceeded',
        }, { merge: true });
      }
    } catch (error: any) {
      console.error('❌ Failed to terminate oldest session:', error);
    }
  }

  /**
   * Log session activity
   */
  private async logActivity(sessionId: string, userId: string, activity: string, metadata?: any): Promise<void> {
    try {
      const activityId = `activity_${sessionId}_${Date.now()}`;
      const activityRef = doc(db, 'sessionActivities', activityId);
      
      await setDoc(activityRef, {
        id: activityId,
        sessionId,
        userId,
        activity,
        timestamp: serverTimestamp(),
        metadata: metadata || {},
      });
    } catch (error: any) {
      console.error('❌ Failed to log session activity:', error);
    }
  }

  /**
   * Log security event
   */
  private async logSecurityEvent(
    sessionId: string,
    userId: string,
    eventType: string,
    severity: SessionSecurityLevel,
    description: string,
    metadata?: any
  ): Promise<void> {
    try {
      const eventId = `security_${sessionId}_${Date.now()}`;
      const eventRef = doc(db, 'sessionSecurityEvents', eventId);
      
      await setDoc(eventRef, {
        id: eventId,
        sessionId,
        userId,
        eventType,
        severity,
        description,
        timestamp: serverTimestamp(),
        metadata: metadata || {},
      });
    } catch (error: any) {
      console.error('❌ Failed to log security event:', error);
    }
  }

  /**
   * Load settings from storage
   */
  private async loadSettings(): Promise<void> {
    try {
      const settingsJson = await AsyncStorage.getItem(SESSION_STORAGE_KEYS.SESSION_SETTINGS);
      if (settingsJson) {
        this.settings = JSON.parse(settingsJson);
      } else {
        // Create default settings
        this.settings = {
          userId: '',
          sessionTimeout: this.DEFAULT_SESSION_TIMEOUT,
          autoLogout: true,
          deviceTracking: true,
          locationTracking: false,
          securityMonitoring: true,
          maxConcurrentSessions: 3,
          requireReauthForSensitiveActions: true,
          biometricTimeout: this.DEFAULT_BIOMETRIC_TIMEOUT,
          twoFactorTimeout: this.DEFAULT_TWO_FACTOR_TIMEOUT,
          lastUpdated: new Date(),
        };
      }
    } catch (error: any) {
      console.error('❌ Failed to load session settings:', error);
      this.settings = null;
    }
  }

  /**
   * Load current session from storage
   */
  private async loadCurrentSession(): Promise<void> {
    try {
      const sessionJson = await AsyncStorage.getItem(SESSION_STORAGE_KEYS.CURRENT_SESSION);
      if (sessionJson) {
        this.currentSession = JSON.parse(sessionJson);
        
        // Check if session is still valid
        if (!(await this.isSessionValid())) {
          this.currentSession = null;
        }
      }
    } catch (error: any) {
      console.error('❌ Failed to load current session:', error);
      this.currentSession = null;
    }
  }

  /**
   * Clear all session data
   */
  public async clearSessionData(): Promise<void> {
    try {
      await AsyncStorage.removeItem(SESSION_STORAGE_KEYS.CURRENT_SESSION);
      await AsyncStorage.removeItem(SESSION_STORAGE_KEYS.SESSION_SETTINGS);
      await AsyncStorage.removeItem(SESSION_STORAGE_KEYS.SESSION_HISTORY);
      await AsyncStorage.removeItem(SESSION_STORAGE_KEYS.SECURITY_EVENTS);
      
      this.currentSession = null;
      this.settings = null;

      if (this.sessionTimeout) {
        clearTimeout(this.sessionTimeout);
        this.sessionTimeout = null;
      }

      if (this.activityTimeout) {
        clearTimeout(this.activityTimeout);
        this.activityTimeout = null;
      }
    } catch (error: any) {
      console.error('❌ Failed to clear session data:', error);
    }
  }
}

// Export singleton instance
export const sessionManagementService = SessionManagementService.getInstance();
