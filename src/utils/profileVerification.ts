/**
 * Profile Verification Service
 * Handles email and phone verification for user profiles
 * Simple verification to build trust - used in UserAccountScreen
 */

import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  query, 
  where, 
  getDocs,
  serverTimestamp 
} from 'firebase/firestore';
import { getFirestore, getAuth } from '../lib/firebase';
import { getCurrentUserId } from '../utils/authUtils';
import { sendEmailVerification, reload } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type VerificationType = 'email' | 'phone' | 'id' | 'social';
export type VerificationLevel = 'basic' | 'verified' | 'premium';

export interface VerificationRecord {
  id: string;
  userId: string;
  type: VerificationType;
  status: 'pending' | 'verified' | 'rejected' | 'expired';
  
  // Verification details
  email?: string;
  phone?: string;
  idDocumentUrl?: string;
  idType?: 'passport' | 'drivers_license' | 'national_id' | 'student_id';
  
  // Timestamps
  requestedAt: Date;
  verifiedAt?: Date;
  expiresAt?: Date;
  
  // Admin review
  reviewedBy?: string;
  reviewNotes?: string;
  
  // Metadata
  ipAddress?: string;
  deviceInfo?: string;
}

export interface VerificationStatus {
  userId: string;
  verificationLevel: VerificationLevel;
  verifications: {
    email: boolean;
    phone: boolean;
    id: boolean;
    social: boolean;
  };
  badges: string[];
  lastUpdated: Date;
}

export class ProfileVerificationService {
  private static instance: ProfileVerificationService;
  
  private constructor() {}
  
  static getInstance(): ProfileVerificationService {
    if (!ProfileVerificationService.instance) {
      ProfileVerificationService.instance = new ProfileVerificationService();
    }
    return ProfileVerificationService.instance;
  }

  /**
   * Send email verification link
   */
  async sendEmailVerification(): Promise<{ success: boolean; error?: string }> {
    try {
      const user = getAuth().currentUser;
      
      if (!user) {
        return { success: false, error: 'No user logged in' };
      }

      if (user.emailVerified) {
        return { success: false, error: 'Email already verified' };
      }

      await sendEmailVerification(user);
      
      console.log('✅ Verification email sent to:', user.email);
      return { success: true };
    } catch (error: any) {
      console.error('❌ Failed to send verification email:', error);
      return { 
        success: false, 
        error: error.message || 'Failed to send verification email' 
      };
    }
  }

  /**
   * Check if email is verified
   */
  async checkEmailVerification(): Promise<boolean> {
    try {
      const user = getAuth().currentUser;
      if (!user || !getCurrentUserId()) return false;

      // Reload user to get latest verification status
      await reload(user);
      
      if (user.emailVerified) {
        // Update Firestore user record
        await this.updateUserVerificationStatus(getCurrentUserId()!, 'email', true);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('❌ Failed to check email verification:', error);
      return false;
    }
  }

  /**
   * Request phone verification
   */
  async requestPhoneVerification(phoneNumber: string): Promise<{ 
    success: boolean; 
    verificationId?: string;
    error?: string;
  }> {
    try {
      const { getAuth } = await import('../lib/firebase');
      const auth = getAuth();
      const user = auth.currentUser;
      if (!user || !getCurrentUserId()) {
        return { success: false, error: 'No user logged in' };
      }

      // Create verification record
      const verificationRecord: Partial<VerificationRecord> = {
        userId: getCurrentUserId()!,
        type: 'phone',
        status: 'pending',
        phone: phoneNumber,
        requestedAt: new Date(),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
      };

      const verificationRef = doc(collection(getFirestore(), 'verificationRequests'));
      await setDoc(verificationRef, {
        ...verificationRecord,
        requestedAt: serverTimestamp(),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000)
      });

      console.log('✅ Phone verification requested');
      return { success: true, verificationId: verificationRef.id };
    } catch (error: any) {
      console.error('❌ Failed to request phone verification:', error);
      return { 
        success: false, 
        error: error.message || 'Failed to request phone verification' 
      };
    }
  }

  // Note: ID verification removed - keep it simple with just email and phone

  /**
   * Get user's verification status
   */
  async getUserVerificationStatus(userId: string): Promise<VerificationStatus | null> {
    try {
      const userRef = doc(getFirestore(), 'users', userId);
      const userSnap = await getDoc(userRef);
      
      if (!userSnap.exists()) {
        return null;
      }

      const userData = userSnap.data();
      const user = getAuth().currentUser;
      
      // Get all verification records
      const verificationsRef = collection(getFirestore(), 'verificationRequests');
      const q = query(verificationsRef, where('userId', '==', userId));
      const verificationSnap = await getDocs(q);
      
      const verifications = {
        email: user?.emailVerified || false,
        phone: verificationSnap.docs.some(
          doc => doc.data().type === 'phone' && doc.data().status === 'verified'
        ),
        id: verificationSnap.docs.some(
          doc => doc.data().type === 'id' && doc.data().status === 'verified'
        ),
        social: verificationSnap.docs.some(
          doc => doc.data().type === 'social' && doc.data().status === 'verified'
        )
      };

      // Calculate verification level
      const verificationCount = Object.values(verifications).filter(Boolean).length;
      let verificationLevel: VerificationLevel = 'basic';
      
      if (verificationCount >= 3 || verifications.id) {
        verificationLevel = 'premium';
      } else if (verificationCount >= 1) {
        verificationLevel = 'verified';
      }

      // Generate badges
      const badges: string[] = [];
      if (verifications.email) badges.push('email_verified');
      if (verifications.phone) badges.push('phone_verified');
      if (verifications.id) badges.push('id_verified');
      if (verificationLevel === 'premium') badges.push('premium_member');

      return {
        userId,
        verificationLevel,
        verifications,
        badges,
        lastUpdated: new Date()
      };
    } catch (error) {
      console.error('❌ Failed to get verification status:', error);
      return null;
    }
  }

  /**
   * Update user verification status in Firestore
   */
  private async updateUserVerificationStatus(
    userId: string,
    verificationType: VerificationType,
    verified: boolean
  ): Promise<void> {
    try {
      const { getFirestore } = await import('../lib/firebase');
      const firestore = getFirestore();
      const userRef = doc(firestore, 'users', userId);
      
      await updateDoc(userRef, {
        [`verifications.${verificationType}`]: verified,
        verificationStatus: verified ? 'verified' : 'unverified',
        updatedAt: serverTimestamp()
      });

      console.log(`✅ User verification status updated: ${verificationType} = ${verified}`);
    } catch (error) {
      console.error('❌ Failed to update verification status:', error);
    }
  }

  /**
   * Check if user has specific verification
   */
  async hasVerification(userId: string, type: VerificationType): Promise<boolean> {
    try {
      const status = await this.getUserVerificationStatus(userId);
      if (!status) return false;
      
      return status.verifications[type] || false;
    } catch (error) {
      console.error('❌ Failed to check verification:', error);
      return false;
    }
  }

  /**
   * Get verification badge for display
   */
  getVerificationBadge(verificationLevel: VerificationLevel): {
    icon: string;
    color: string;
    label: string;
  } {
    switch (verificationLevel) {
      case 'premium':
        return {
          icon: 'shield-checkmark',
          color: '#8B5CF6',
          label: 'Premium Verified'
        };
      case 'verified':
        return {
          icon: 'checkmark-circle',
          color: '#10B981',
          label: 'Verified'
        };
      case 'basic':
      default:
        return {
          icon: 'shield-outline',
          color: '#6B7280',
          label: 'Basic'
        };
    }
  }

  /**
   * Calculate verification progress (0-100%)
   */
  getVerificationProgress(verifications: VerificationStatus['verifications']): number {
    const total = 4; // email, phone, id, social
    const completed = Object.values(verifications).filter(Boolean).length;
    return Math.round((completed / total) * 100);
  }

  /**
   * Get next verification step
   */
  getNextVerificationStep(verifications: VerificationStatus['verifications']): {
    type: VerificationType;
    label: string;
    description: string;
  } | null {
    if (!verifications.email) {
      return {
        type: 'email',
        label: 'Verify Email',
        description: 'Verify your email address to unlock basic features'
      };
    }
    
    if (!verifications.phone) {
      return {
        type: 'phone',
        label: 'Verify Phone',
        description: 'Add phone verification for enhanced security'
      };
    }
    
    if (!verifications.id) {
      return {
        type: 'id',
        label: 'Verify ID',
        description: 'Submit ID verification for premium features'
      };
    }
    
    if (!verifications.social) {
      return {
        type: 'social',
        label: 'Connect Social',
        description: 'Link social accounts for additional verification'
      };
    }
    
    return null; // All verifications complete
  }
}

export const profileVerificationService = ProfileVerificationService.getInstance();
export default profileVerificationService;

