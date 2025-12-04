/**
 * Two-Factor Authentication Service
 * 
 * Provides comprehensive 2FA capabilities including SMS and Email verification
 * with full Firebase integration for secure authentication.
 */

import { doc, setDoc, getDoc, serverTimestamp, deleteDoc, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { firestore as db } from '../lib/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 2FA Types and Interfaces
export type TwoFactorMethod = 'sms' | 'email' | 'totp' | 'backup_codes';

export interface TwoFactorSettings {
  enabled: boolean;
  primaryMethod: TwoFactorMethod;
  backupMethods: TwoFactorMethod[];
  smsEnabled: boolean;
  emailEnabled: boolean;
  totpEnabled: boolean;
  backupCodesEnabled: boolean;
  recoveryEmail?: string;
  phoneNumber?: string;
  lastUsed?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface TwoFactorVerification {
  id: string;
  userId: string;
  method: TwoFactorMethod;
  code: string;
  expiresAt: Date;
  attempts: number;
  maxAttempts: number;
  verified: boolean;
  createdAt: Date;
  metadata?: {
    ipAddress?: string;
    userAgent?: string;
    location?: string;
  };
}

export interface TwoFactorResult {
  success: boolean;
  verified: boolean;
  error?: string;
  requiresBackup?: boolean;
  backupMethods?: TwoFactorMethod[];
  remainingAttempts?: number;
}

export interface BackupCode {
  id: string;
  code: string;
  used: boolean;
  usedAt?: Date;
  createdAt: Date;
}

// Storage keys for 2FA data
const TWO_FACTOR_STORAGE_KEYS = {
  SETTINGS: 'two_factor_settings',
  VERIFICATION: 'two_factor_verification',
  BACKUP_CODES: 'two_factor_backup_codes',
  SECURITY_LOG: 'two_factor_security_log',
  TEMP_SETTINGS: 'two_factor_temp_settings',
};

export class TwoFactorAuthService {
  private static instance: TwoFactorAuthService;
  private settings: TwoFactorSettings | null = null;
  private readonly CODE_LENGTH = 6;
  private readonly CODE_EXPIRY_MINUTES = 10;
  private readonly MAX_ATTEMPTS = 3;
  private readonly BACKUP_CODES_COUNT = 10;

  private constructor() {
    this.initializeService();
  }

  public static getInstance(): TwoFactorAuthService {
    if (!TwoFactorAuthService.instance) {
      TwoFactorAuthService.instance = new TwoFactorAuthService();
    }
    return TwoFactorAuthService.instance;
  }

  /**
   * Initialize the 2FA service
   */
  private async initializeService(): Promise<void> {
    try {
      await this.loadSettings();
    } catch (error) {
      console.error('❌ Failed to initialize 2FA service:', error);
    }
  }

  /**
   * Enable 2FA for user
   */
  public async enableTwoFactor(userId: string, method: TwoFactorMethod, contactInfo: string): Promise<TwoFactorResult> {
    try {
      if (!userId) {
        return { success: false, verified: false, error: 'User ID is required' };
      }

      if (!method || !contactInfo) {
        return { success: false, verified: false, error: 'Method and contact info are required' };
      }

      // Generate verification code
      const verification = await this.generateVerificationCode(userId, method, contactInfo);
      
      if (!verification) {
        return { success: false, verified: false, error: 'Failed to generate verification code' };
      }

      // Send verification code
      const sent = await this.sendVerificationCode(method, contactInfo, verification.code);
      
      if (!sent) {
        return { success: false, verified: false, error: 'Failed to send verification code' };
      }

      // Store temporary settings
      const tempSettings: Partial<TwoFactorSettings> = {
        enabled: true,
        primaryMethod: method,
        backupMethods: [],
        smsEnabled: method === 'sms',
        emailEnabled: method === 'email',
        totpEnabled: method === 'totp',
        backupCodesEnabled: false,
        recoveryEmail: method === 'email' ? contactInfo : undefined,
        phoneNumber: method === 'sms' ? contactInfo : undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await AsyncStorage.setItem(TWO_FACTOR_STORAGE_KEYS.TEMP_SETTINGS, JSON.stringify(tempSettings));

      return { success: true, verified: false };
    } catch (error: any) {
      console.error('❌ Failed to enable 2FA:', error);
      return { 
        success: false, 
        verified: false, 
        error: error.message || 'Failed to enable 2FA' 
      };
    }
  }

  /**
   * Verify 2FA code and complete setup
   */
  public async verifyAndCompleteSetup(userId: string, code: string): Promise<TwoFactorResult> {
    try {
      if (!userId || !code) {
        return { success: false, verified: false, error: 'User ID and code are required' };
      }

      // Get verification record
      const verification = await this.getVerificationRecord(userId);
      
      if (!verification) {
        return { success: false, verified: false, error: 'No verification found' };
      }

      // Check if code is expired
      if (verification.expiresAt < new Date()) {
        return { success: false, verified: false, error: 'Verification code has expired' };
      }

      // Check attempts
      if (verification.attempts >= verification.maxAttempts) {
        return { success: false, verified: false, error: 'Too many attempts' };
      }

      // Verify code
      if (verification.code !== code) {
        // Increment attempts
        await this.incrementVerificationAttempts(userId);
        return { 
          success: false, 
          verified: false, 
          error: 'Invalid verification code',
          remainingAttempts: verification.maxAttempts - verification.attempts - 1
        };
      }

      // Get temporary settings
      const tempSettingsJson = await AsyncStorage.getItem(TWO_FACTOR_STORAGE_KEYS.TEMP_SETTINGS);
      if (!tempSettingsJson) {
        return { success: false, verified: false, error: 'No temporary settings found' };
      }

      const tempSettings = JSON.parse(tempSettingsJson);
      
      // Generate backup codes
      const backupCodes = await this.generateBackupCodes(userId);
      
      // Create final settings
      const finalSettings: TwoFactorSettings = {
        ...tempSettings,
        backupCodesEnabled: true,
        updatedAt: new Date(),
      };

      // Save settings to Firebase
      const userRef = doc(db, 'users', userId);
      await setDoc(userRef, {
        twoFactorSettings: finalSettings,
        twoFactorEnabled: true,
        twoFactorEnabledAt: serverTimestamp(),
        backupCodes: backupCodes,
        updatedAt: serverTimestamp(),
      }, { merge: true });

      // Save to local storage
      await AsyncStorage.setItem(TWO_FACTOR_STORAGE_KEYS.SETTINGS, JSON.stringify(finalSettings));
      await AsyncStorage.setItem(TWO_FACTOR_STORAGE_KEYS.BACKUP_CODES, JSON.stringify(backupCodes));

      // Clean up temporary data
      await AsyncStorage.removeItem(TWO_FACTOR_STORAGE_KEYS.TEMP_SETTINGS);
      await this.deleteVerificationRecord(userId);

      this.settings = finalSettings;

      // Log security event
      await this.logSecurityEvent('two_factor_enabled', userId, { method: finalSettings.primaryMethod });

      return { success: true, verified: true };
    } catch (error: any) {
      console.error('❌ Failed to verify and complete 2FA setup:', error);
      return { 
        success: false, 
        verified: false, 
        error: error.message || 'Failed to complete 2FA setup' 
      };
    }
  }

  /**
   * Disable 2FA for user
   */
  public async disableTwoFactor(userId: string): Promise<TwoFactorResult> {
    try {
      if (!userId) {
        return { success: false, verified: false, error: 'User ID is required' };
      }

      // Remove from Firebase
      const userRef = doc(db, 'users', userId);
      await setDoc(userRef, {
        twoFactorSettings: null,
        twoFactorEnabled: false,
        twoFactorDisabledAt: serverTimestamp(),
        backupCodes: null,
        updatedAt: serverTimestamp(),
      }, { merge: true });

      // Remove from local storage
      await AsyncStorage.removeItem(TWO_FACTOR_STORAGE_KEYS.SETTINGS);
      await AsyncStorage.removeItem(TWO_FACTOR_STORAGE_KEYS.BACKUP_CODES);
      await AsyncStorage.removeItem(TWO_FACTOR_STORAGE_KEYS.VERIFICATION);

      this.settings = null;

      // Log security event
      await this.logSecurityEvent('two_factor_disabled', userId);

      return { success: true, verified: true };
    } catch (error: any) {
      console.error('❌ Failed to disable 2FA:', error);
      return { 
        success: false, 
        verified: false, 
        error: error.message || 'Failed to disable 2FA' 
      };
    }
  }

  /**
   * Verify 2FA code during login
   */
  public async verifyTwoFactor(userId: string, code: string): Promise<TwoFactorResult> {
    try {
      if (!userId || !code) {
        return { success: false, verified: false, error: 'User ID and code are required' };
      }

      // Check if 2FA is enabled
      if (!this.settings?.enabled) {
        await this.loadSettings();
        if (!this.settings?.enabled) {
          return { success: false, verified: false, error: '2FA is not enabled' };
        }
      }

      // Check if it's a backup code
      const backupCodes = await this.getBackupCodes();
      const backupCode = backupCodes?.find(bc => bc.code === code && !bc.used);
      
      if (backupCode) {
        // Mark backup code as used
        await this.markBackupCodeUsed(backupCode.id);
        
        // Log security event
        await this.logSecurityEvent('backup_code_used', userId, { codeId: backupCode.id });
        
        return { success: true, verified: true };
      }

      // Get verification record
      const verification = await this.getVerificationRecord(userId);
      
      if (!verification) {
        return { success: false, verified: false, error: 'No verification found' };
      }

      // Check if code is expired
      if (verification.expiresAt < new Date()) {
        return { success: false, verified: false, error: 'Verification code has expired' };
      }

      // Check attempts
      if (verification.attempts >= verification.maxAttempts) {
        return { success: false, verified: false, error: 'Too many attempts' };
      }

      // Verify code
      if (verification.code !== code) {
        // Increment attempts
        await this.incrementVerificationAttempts(userId);
        return { 
          success: false, 
          verified: false, 
          error: 'Invalid verification code',
          remainingAttempts: verification.maxAttempts - verification.attempts - 1
        };
      }

      // Mark as verified
      await this.markVerificationVerified(userId);

      // Log security event
      await this.logSecurityEvent('two_factor_verified', userId, { method: verification.method });

      return { success: true, verified: true };
    } catch (error: any) {
      console.error('❌ Failed to verify 2FA:', error);
      return { 
        success: false, 
        verified: false, 
        error: error.message || 'Failed to verify 2FA' 
      };
    }
  }

  /**
   * Generate verification code
   */
  private async generateVerificationCode(userId: string, method: TwoFactorMethod, contactInfo: string): Promise<TwoFactorVerification | null> {
    try {
      const code = this.generateRandomCode();
      const expiresAt = new Date(Date.now() + this.CODE_EXPIRY_MINUTES * 60 * 1000);
      
      const verification: TwoFactorVerification = {
        id: `${userId}_${Date.now()}`,
        userId,
        method,
        code,
        expiresAt,
        attempts: 0,
        maxAttempts: this.MAX_ATTEMPTS,
        verified: false,
        createdAt: new Date(),
        metadata: {
          ipAddress: 'unknown', // Would be populated in real implementation
          userAgent: 'mobile-app',
          location: 'unknown',
        },
      };

      // Save to Firebase
      const verificationRef = doc(db, 'twoFactorVerifications', verification.id);
      await setDoc(verificationRef, {
        ...verification,
        expiresAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      });

      // Save to local storage
      await AsyncStorage.setItem(TWO_FACTOR_STORAGE_KEYS.VERIFICATION, JSON.stringify(verification));

      return verification;
    } catch (error: any) {
      console.error('❌ Failed to generate verification code:', error);
      return null;
    }
  }

  /**
   * Send verification code
   */
  private async sendVerificationCode(method: TwoFactorMethod, contactInfo: string, code: string): Promise<boolean> {
    try {
      // Mock implementation - replace with actual SMS/Email service
      if (method === 'sms') {
        console.log(`📱 SMS sent to ${contactInfo}: Your verification code is ${code}`);
        return true;
      } else if (method === 'email') {
        console.log(`📧 Email sent to ${contactInfo}: Your verification code is ${code}`);
        return true;
      }
      
      return false;
    } catch (error: any) {
      console.error('❌ Failed to send verification code:', error);
      return false;
    }
  }

  /**
   * Generate backup codes
   */
  private async generateBackupCodes(userId: string): Promise<BackupCode[]> {
    try {
      const codes: BackupCode[] = [];
      
      for (let i = 0; i < this.BACKUP_CODES_COUNT; i++) {
        const code = this.generateBackupCode();
        codes.push({
          id: `${userId}_backup_${i}`,
          code,
          used: false,
          createdAt: new Date(),
        });
      }

      return codes;
    } catch (error: any) {
      console.error('❌ Failed to generate backup codes:', error);
      return [];
    }
  }

  /**
   * Generate random verification code
   */
  private generateRandomCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * Generate backup code
   */
  private generateBackupCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Get verification record
   */
  private async getVerificationRecord(userId: string): Promise<TwoFactorVerification | null> {
    try {
      const verificationJson = await AsyncStorage.getItem(TWO_FACTOR_STORAGE_KEYS.VERIFICATION);
      if (verificationJson) {
        return JSON.parse(verificationJson);
      }
      return null;
    } catch (error: any) {
      console.error('❌ Failed to get verification record:', error);
      return null;
    }
  }

  /**
   * Increment verification attempts
   */
  private async incrementVerificationAttempts(userId: string): Promise<void> {
    try {
      const verification = await this.getVerificationRecord(userId);
      if (verification) {
        verification.attempts += 1;
        await AsyncStorage.setItem(TWO_FACTOR_STORAGE_KEYS.VERIFICATION, JSON.stringify(verification));
      }
    } catch (error: any) {
      console.error('❌ Failed to increment verification attempts:', error);
    }
  }

  /**
   * Mark verification as verified
   */
  private async markVerificationVerified(userId: string): Promise<void> {
    try {
      const verification = await this.getVerificationRecord(userId);
      if (verification) {
        verification.verified = true;
        await AsyncStorage.setItem(TWO_FACTOR_STORAGE_KEYS.VERIFICATION, JSON.stringify(verification));
      }
    } catch (error: any) {
      console.error('❌ Failed to mark verification as verified:', error);
    }
  }

  /**
   * Delete verification record
   */
  private async deleteVerificationRecord(userId: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(TWO_FACTOR_STORAGE_KEYS.VERIFICATION);
    } catch (error: any) {
      console.error('❌ Failed to delete verification record:', error);
    }
  }

  /**
   * Get backup codes
   */
  private async getBackupCodes(): Promise<BackupCode[] | null> {
    try {
      const codesJson = await AsyncStorage.getItem(TWO_FACTOR_STORAGE_KEYS.BACKUP_CODES);
      if (codesJson) {
        return JSON.parse(codesJson);
      }
      return null;
    } catch (error: any) {
      console.error('❌ Failed to get backup codes:', error);
      return null;
    }
  }

  /**
   * Mark backup code as used
   */
  private async markBackupCodeUsed(codeId: string): Promise<void> {
    try {
      const codes = await this.getBackupCodes();
      if (codes) {
        const code = codes.find(c => c.id === codeId);
        if (code) {
          code.used = true;
          code.usedAt = new Date();
          await AsyncStorage.setItem(TWO_FACTOR_STORAGE_KEYS.BACKUP_CODES, JSON.stringify(codes));
        }
      }
    } catch (error: any) {
      console.error('❌ Failed to mark backup code as used:', error);
    }
  }

  /**
   * Load settings from storage
   */
  private async loadSettings(): Promise<void> {
    try {
      const settingsJson = await AsyncStorage.getItem(TWO_FACTOR_STORAGE_KEYS.SETTINGS);
      if (settingsJson) {
        this.settings = JSON.parse(settingsJson);
      }
    } catch (error: any) {
      console.error('❌ Failed to load 2FA settings:', error);
      this.settings = null;
    }
  }

  /**
   * Log security events
   */
  private async logSecurityEvent(eventType: string, userId: string, data?: any): Promise<void> {
    try {
      const securityLogRef = doc(db, 'securityLogs', `${userId}_2fa_${Date.now()}`);
      await setDoc(securityLogRef, {
        userId,
        eventType,
        timestamp: serverTimestamp(),
        data: data || {},
        source: 'two_factor_service',
      });
    } catch (error: any) {
      console.error('❌ Failed to log security event:', error);
    }
  }

  /**
   * Check if 2FA is enabled
   */
  public async isTwoFactorEnabled(): Promise<boolean> {
    try {
      if (!this.settings) {
        await this.loadSettings();
      }
      return this.settings?.enabled ?? false;
    } catch (error: any) {
      console.error('❌ Failed to check 2FA status:', error);
      return false;
    }
  }

  /**
   * Get 2FA settings
   */
  public async getSettings(): Promise<TwoFactorSettings | null> {
    try {
      if (!this.settings) {
        await this.loadSettings();
      }
      return this.settings;
    } catch (error: any) {
      console.error('❌ Failed to get 2FA settings:', error);
      return null;
    }
  }

  /**
   * Get backup codes
   */
  public async getBackupCodesForUser(): Promise<BackupCode[]> {
    try {
      const codes = await this.getBackupCodes();
      return codes || [];
    } catch (error: any) {
      console.error('❌ Failed to get backup codes for user:', error);
      return [];
    }
  }

  /**
   * Clear all 2FA data
   */
  public async clearTwoFactorData(): Promise<void> {
    try {
      await AsyncStorage.removeItem(TWO_FACTOR_STORAGE_KEYS.SETTINGS);
      await AsyncStorage.removeItem(TWO_FACTOR_STORAGE_KEYS.VERIFICATION);
      await AsyncStorage.removeItem(TWO_FACTOR_STORAGE_KEYS.BACKUP_CODES);
      await AsyncStorage.removeItem(TWO_FACTOR_STORAGE_KEYS.SECURITY_LOG);
      await AsyncStorage.removeItem(TWO_FACTOR_STORAGE_KEYS.TEMP_SETTINGS);
      
      this.settings = null;
    } catch (error: any) {
      console.error('❌ Failed to clear 2FA data:', error);
    }
  }
}

// Export singleton instance
export const twoFactorAuthService = TwoFactorAuthService.getInstance();
