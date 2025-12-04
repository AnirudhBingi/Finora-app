/**
 * Advanced Fraud Detection Service
 * 
 * Provides AI-powered fraud detection capabilities using Firebase ML
 * and advanced pattern analysis for financial transactions and user behavior.
 */

import { doc, setDoc, getDoc, serverTimestamp, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from './firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Fraud Detection Types and Interfaces
export type FraudRiskLevel = 'low' | 'medium' | 'high' | 'critical';

export type FraudType = 
  | 'unusual_spending' 
  | 'location_anomaly' 
  | 'device_mismatch' 
  | 'time_anomaly' 
  | 'velocity_check' 
  | 'pattern_deviation'
  | 'account_takeover'
  | 'synthetic_identity'
  | 'money_laundering'
  | 'chargeback_fraud';

export interface FraudDetectionResult {
  isFraudulent: boolean;
  riskLevel: FraudRiskLevel;
  riskScore: number; // 0-100
  fraudTypes: FraudType[];
  confidence: number; // 0-1
  reasons: string[];
  recommendations: string[];
  requiresManualReview: boolean;
  autoBlock: boolean;
  metadata: {
    detectionTime: Date;
    userId: string;
    transactionId?: string;
    sessionId?: string;
    deviceInfo?: any;
    locationInfo?: any;
  };
}

export interface FraudPattern {
  id: string;
  userId: string;
  patternType: FraudType;
  patternData: any;
  frequency: number;
  lastSeen: Date;
  createdAt: Date;
  severity: FraudRiskLevel;
}

export interface UserBehaviorProfile {
  userId: string;
  spendingPatterns: {
    averageAmount: number;
    typicalCategories: string[];
    usualTimes: string[];
    commonLocations: string[];
    frequency: number;
  };
  devicePatterns: {
    commonDevices: string[];
    usualLocations: string[];
    typicalSessions: any[];
  };
  riskFactors: {
    highRiskTransactions: number;
    unusualPatterns: number;
    failedAttempts: number;
    accountAge: number;
  };
  lastUpdated: Date;
}

export interface FraudAlert {
  id: string;
  userId: string;
  alertType: FraudType;
  severity: FraudRiskLevel;
  message: string;
  timestamp: Date;
  resolved: boolean;
  resolvedAt?: Date;
  resolvedBy?: string;
  metadata: any;
}

// Storage keys for fraud detection data
const FRAUD_STORAGE_KEYS = {
  USER_PROFILE: 'fraud_user_profile',
  PATTERNS: 'fraud_patterns',
  ALERTS: 'fraud_alerts',
  RISK_SCORE: 'fraud_risk_score',
  DETECTION_HISTORY: 'fraud_detection_history',
};

export class FraudDetectionService {
  private static instance: FraudDetectionService;
  private userProfiles: Map<string, UserBehaviorProfile> = new Map();
  private fraudPatterns: Map<string, FraudPattern[]> = new Map();
  private riskThresholds = {
    low: 30,
    medium: 60,
    high: 80,
    critical: 90,
  };

  private constructor() {
    this.initializeService();
  }

  public static getInstance(): FraudDetectionService {
    if (!FraudDetectionService.instance) {
      FraudDetectionService.instance = new FraudDetectionService();
    }
    return FraudDetectionService.instance;
  }

  /**
   * Initialize the fraud detection service
   */
  private async initializeService(): Promise<void> {
    try {
      await this.loadUserProfiles();
      await this.loadFraudPatterns();
    } catch (error) {
      console.error('❌ Failed to initialize fraud detection service:', error);
    }
  }

  /**
   * Analyze transaction for fraud
   */
  public async analyzeTransaction(
    userId: string,
    transaction: {
      amount: number;
      category: string;
      merchant: string;
      location?: { lat: number; lng: number };
      timestamp: Date;
      paymentMethod: string;
      deviceInfo?: any;
    }
  ): Promise<FraudDetectionResult> {
    try {
      if (!userId || !transaction) {
        throw new Error('User ID and transaction data are required');
      }

      // Get user behavior profile
      const userProfile = await this.getUserBehaviorProfile(userId);
      
      // Perform multiple fraud checks
      const checks = await Promise.all([
        this.checkUnusualSpending(userId, transaction, userProfile),
        this.checkLocationAnomaly(userId, transaction, userProfile),
        this.checkTimeAnomaly(userId, transaction, userProfile),
        this.checkVelocityPattern(userId, transaction, userProfile),
        this.checkPatternDeviation(userId, transaction, userProfile),
        this.checkDeviceMismatch(userId, transaction, userProfile),
      ]);

      // Calculate overall risk score
      const riskScore = this.calculateRiskScore(checks);
      const riskLevel = this.determineRiskLevel(riskScore);
      const fraudTypes = checks.filter(check => check.isFraudulent).map(check => check.fraudType);
      const confidence = this.calculateConfidence(checks);

      // Determine if manual review is required
      const requiresManualReview = riskLevel === 'high' || riskLevel === 'critical' || confidence < 0.7;
      const autoBlock = riskLevel === 'critical' && confidence > 0.8;

      const result: FraudDetectionResult = {
        isFraudulent: riskLevel === 'high' || riskLevel === 'critical',
        riskLevel,
        riskScore,
        fraudTypes,
        confidence,
        reasons: checks.filter(check => check.isFraudulent).map(check => check.reason),
        recommendations: this.generateRecommendations(riskLevel, fraudTypes),
        requiresManualReview,
        autoBlock,
        metadata: {
          detectionTime: new Date(),
          userId,
          transactionId: `txn_${Date.now()}`,
          deviceInfo: transaction.deviceInfo,
          locationInfo: transaction.location,
        },
      };

      // Log fraud detection result
      await this.logFraudDetection(userId, result);

      // Update user behavior profile
      await this.updateUserBehaviorProfile(userId, transaction);

      // Create alert if necessary
      if (result.isFraudulent || result.requiresManualReview) {
        await this.createFraudAlert(userId, result);
      }

      return result;
    } catch (error: any) {
      console.error('❌ Failed to analyze transaction for fraud:', error);
      
      // Return safe default result
      return {
        isFraudulent: false,
        riskLevel: 'low',
        riskScore: 0,
        fraudTypes: [],
        confidence: 0,
        reasons: ['Analysis failed'],
        recommendations: ['Manual review recommended'],
        requiresManualReview: true,
        autoBlock: false,
        metadata: {
          detectionTime: new Date(),
          userId,
        },
      };
    }
  }

  /**
   * Check for unusual spending patterns
   */
  private async checkUnusualSpending(
    userId: string,
    transaction: any,
    userProfile: UserBehaviorProfile | null
  ): Promise<{ isFraudulent: boolean; fraudType: FraudType; reason: string; score: number }> {
    try {
      if (!userProfile) {
        return {
          isFraudulent: false,
          fraudType: 'unusual_spending',
          reason: 'No user profile available',
          score: 0,
        };
      }

      const { averageAmount } = userProfile.spendingPatterns;
      const amountDeviation = Math.abs(transaction.amount - averageAmount) / averageAmount;

      if (amountDeviation > 3) { // 300% deviation
        return {
          isFraudulent: true,
          fraudType: 'unusual_spending',
          reason: `Transaction amount ($${transaction.amount}) is significantly higher than usual ($${averageAmount})`,
          score: Math.min(amountDeviation * 20, 100),
        };
      }

      return {
        isFraudulent: false,
        fraudType: 'unusual_spending',
        reason: 'Spending pattern is normal',
        score: 0,
      };
    } catch (error: any) {
      console.error('❌ Failed to check unusual spending:', error);
      return {
        isFraudulent: false,
        fraudType: 'unusual_spending',
        reason: 'Check failed',
        score: 0,
      };
    }
  }

  /**
   * Check for location anomalies
   */
  private async checkLocationAnomaly(
    userId: string,
    transaction: any,
    userProfile: UserBehaviorProfile | null
  ): Promise<{ isFraudulent: boolean; fraudType: FraudType; reason: string; score: number }> {
    try {
      if (!transaction.location || !userProfile) {
        return {
          isFraudulent: false,
          fraudType: 'location_anomaly',
          reason: 'No location data available',
          score: 0,
        };
      }

      const { commonLocations } = userProfile.devicePatterns;
      const isUnusualLocation = !commonLocations.some(loc => 
        this.calculateDistance(transaction.location, loc) < 50 // 50km radius
      );

      if (isUnusualLocation) {
        return {
          isFraudulent: true,
          fraudType: 'location_anomaly',
          reason: 'Transaction from unusual location',
          score: 70,
        };
      }

      return {
        isFraudulent: false,
        fraudType: 'location_anomaly',
        reason: 'Location is within normal range',
        score: 0,
      };
    } catch (error: any) {
      console.error('❌ Failed to check location anomaly:', error);
      return {
        isFraudulent: false,
        fraudType: 'location_anomaly',
        reason: 'Check failed',
        score: 0,
      };
    }
  }

  /**
   * Check for time anomalies
   */
  private async checkTimeAnomaly(
    userId: string,
    transaction: any,
    userProfile: UserBehaviorProfile | null
  ): Promise<{ isFraudulent: boolean; fraudType: FraudType; reason: string; score: number }> {
    try {
      if (!userProfile) {
        return {
          isFraudulent: false,
          fraudType: 'time_anomaly',
          reason: 'No user profile available',
          score: 0,
        };
      }

      const transactionHour = transaction.timestamp.getHours();
      const { usualTimes } = userProfile.spendingPatterns;
      
      // Check if transaction is at unusual time (outside 6 AM - 10 PM)
      if (transactionHour < 6 || transactionHour > 22) {
        return {
          isFraudulent: true,
          fraudType: 'time_anomaly',
          reason: `Transaction at unusual time (${transactionHour}:00)`,
          score: 40,
        };
      }

      return {
        isFraudulent: false,
        fraudType: 'time_anomaly',
        reason: 'Transaction time is normal',
        score: 0,
      };
    } catch (error: any) {
      console.error('❌ Failed to check time anomaly:', error);
      return {
        isFraudulent: false,
        fraudType: 'time_anomaly',
        reason: 'Check failed',
        score: 0,
      };
    }
  }

  /**
   * Check velocity patterns (rapid transactions)
   */
  private async checkVelocityPattern(
    userId: string,
    transaction: any,
    userProfile: UserBehaviorProfile | null
  ): Promise<{ isFraudulent: boolean; fraudType: FraudType; reason: string; score: number }> {
    try {
      // Get recent transactions for this user
      const recentTransactions = await this.getRecentTransactions(userId, 24); // Last 24 hours
      
      if (recentTransactions.length > 10) { // More than 10 transactions in 24 hours
        return {
          isFraudulent: true,
          fraudType: 'velocity_check',
          reason: `High transaction velocity: ${recentTransactions.length} transactions in 24 hours`,
          score: Math.min(recentTransactions.length * 5, 100),
        };
      }

      return {
        isFraudulent: false,
        fraudType: 'velocity_check',
        reason: 'Transaction velocity is normal',
        score: 0,
      };
    } catch (error: any) {
      console.error('❌ Failed to check velocity pattern:', error);
      return {
        isFraudulent: false,
        fraudType: 'velocity_check',
        reason: 'Check failed',
        score: 0,
      };
    }
  }

  /**
   * Check pattern deviation
   */
  private async checkPatternDeviation(
    userId: string,
    transaction: any,
    userProfile: UserBehaviorProfile | null
  ): Promise<{ isFraudulent: boolean; fraudType: FraudType; reason: string; score: number }> {
    try {
      if (!userProfile) {
        return {
          isFraudulent: false,
          fraudType: 'pattern_deviation',
          reason: 'No user profile available',
          score: 0,
        };
      }

      const { typicalCategories } = userProfile.spendingPatterns;
      const isUnusualCategory = !typicalCategories.includes(transaction.category);

      if (isUnusualCategory) {
        return {
          isFraudulent: true,
          fraudType: 'pattern_deviation',
          reason: `Unusual category: ${transaction.category}`,
          score: 30,
        };
      }

      return {
        isFraudulent: false,
        fraudType: 'pattern_deviation',
        reason: 'Category is within normal pattern',
        score: 0,
      };
    } catch (error: any) {
      console.error('❌ Failed to check pattern deviation:', error);
      return {
        isFraudulent: false,
        fraudType: 'pattern_deviation',
        reason: 'Check failed',
        score: 0,
      };
    }
  }

  /**
   * Check device mismatch
   */
  private async checkDeviceMismatch(
    userId: string,
    transaction: any,
    userProfile: UserBehaviorProfile | null
  ): Promise<{ isFraudulent: boolean; fraudType: FraudType; reason: string; score: number }> {
    try {
      if (!transaction.deviceInfo || !userProfile) {
        return {
          isFraudulent: false,
          fraudType: 'device_mismatch',
          reason: 'No device data available',
          score: 0,
        };
      }

      const { commonDevices } = userProfile.devicePatterns;
      const deviceId = transaction.deviceInfo.deviceId || 'unknown';
      
      if (!commonDevices.includes(deviceId)) {
        return {
          isFraudulent: true,
          fraudType: 'device_mismatch',
          reason: 'Transaction from unknown device',
          score: 60,
        };
      }

      return {
        isFraudulent: false,
        fraudType: 'device_mismatch',
        reason: 'Device is recognized',
        score: 0,
      };
    } catch (error: any) {
      console.error('❌ Failed to check device mismatch:', error);
      return {
        isFraudulent: false,
        fraudType: 'device_mismatch',
        reason: 'Check failed',
        score: 0,
      };
    }
  }

  /**
   * Calculate overall risk score
   */
  private calculateRiskScore(checks: any[]): number {
    const totalScore = checks.reduce((sum, check) => sum + check.score, 0);
    return Math.min(totalScore, 100);
  }

  /**
   * Determine risk level
   */
  private determineRiskLevel(riskScore: number): FraudRiskLevel {
    if (riskScore >= this.riskThresholds.critical) return 'critical';
    if (riskScore >= this.riskThresholds.high) return 'high';
    if (riskScore >= this.riskThresholds.medium) return 'medium';
    return 'low';
  }

  /**
   * Calculate confidence score
   */
  private calculateConfidence(checks: any[]): number {
    const fraudChecks = checks.filter(check => check.isFraudulent);
    if (fraudChecks.length === 0) return 1.0;
    
    const avgScore = fraudChecks.reduce((sum, check) => sum + check.score, 0) / fraudChecks.length;
    return Math.min(avgScore / 100, 1.0);
  }

  /**
   * Generate recommendations
   */
  private generateRecommendations(riskLevel: FraudRiskLevel, fraudTypes: FraudType[]): string[] {
    const recommendations: string[] = [];

    if (riskLevel === 'critical') {
      recommendations.push('Block transaction immediately');
      recommendations.push('Contact user for verification');
      recommendations.push('Review account for compromise');
    } else if (riskLevel === 'high') {
      recommendations.push('Require additional verification');
      recommendations.push('Monitor account closely');
    } else if (riskLevel === 'medium') {
      recommendations.push('Flag for manual review');
      recommendations.push('Send notification to user');
    }

    if (fraudTypes.includes('location_anomaly')) {
      recommendations.push('Verify user location');
    }
    if (fraudTypes.includes('device_mismatch')) {
      recommendations.push('Verify device ownership');
    }
    if (fraudTypes.includes('velocity_check')) {
      recommendations.push('Check for account takeover');
    }

    return recommendations;
  }

  /**
   * Get user behavior profile
   */
  private async getUserBehaviorProfile(userId: string): Promise<UserBehaviorProfile | null> {
    try {
      // Check cache first
      if (this.userProfiles.has(userId)) {
        return this.userProfiles.get(userId)!;
      }

      // Load from storage
      const profileJson = await AsyncStorage.getItem(`${FRAUD_STORAGE_KEYS.USER_PROFILE}_${userId}`);
      if (profileJson) {
        const profile = JSON.parse(profileJson);
        this.userProfiles.set(userId, profile);
        return profile;
      }

      // Create default profile for new user
      const defaultProfile: UserBehaviorProfile = {
        userId,
        spendingPatterns: {
          averageAmount: 0,
          typicalCategories: [],
          usualTimes: [],
          commonLocations: [],
          frequency: 0,
        },
        devicePatterns: {
          commonDevices: [],
          usualLocations: [],
          typicalSessions: [],
        },
        riskFactors: {
          highRiskTransactions: 0,
          unusualPatterns: 0,
          failedAttempts: 0,
          accountAge: 0,
        },
        lastUpdated: new Date(),
      };

      this.userProfiles.set(userId, defaultProfile);
      return defaultProfile;
    } catch (error: any) {
      console.error('❌ Failed to get user behavior profile:', error);
      return null;
    }
  }

  /**
   * Update user behavior profile
   */
  private async updateUserBehaviorProfile(userId: string, transaction: any): Promise<void> {
    try {
      const profile = await this.getUserBehaviorProfile(userId);
      if (!profile) return;

      // Update spending patterns
      const { spendingPatterns } = profile;
      spendingPatterns.averageAmount = (spendingPatterns.averageAmount + transaction.amount) / 2;
      
      if (!spendingPatterns.typicalCategories.includes(transaction.category)) {
        spendingPatterns.typicalCategories.push(transaction.category);
      }

      const hour = transaction.timestamp.getHours().toString();
      if (!spendingPatterns.usualTimes.includes(hour)) {
        spendingPatterns.usualTimes.push(hour);
      }

      if (transaction.location) {
        const locationKey = `${transaction.location.lat},${transaction.location.lng}`;
        if (!spendingPatterns.commonLocations.includes(locationKey)) {
          spendingPatterns.commonLocations.push(locationKey);
        }
      }

      spendingPatterns.frequency += 1;

      // Update device patterns
      if (transaction.deviceInfo) {
        const deviceId = transaction.deviceInfo.deviceId || 'unknown';
        if (!profile.devicePatterns.commonDevices.includes(deviceId)) {
          profile.devicePatterns.commonDevices.push(deviceId);
        }
      }

      profile.lastUpdated = new Date();

      // Save updated profile
      this.userProfiles.set(userId, profile);
      await AsyncStorage.setItem(`${FRAUD_STORAGE_KEYS.USER_PROFILE}_${userId}`, JSON.stringify(profile));
    } catch (error: any) {
      console.error('❌ Failed to update user behavior profile:', error);
    }
  }

  /**
   * Get recent transactions
   */
  private async getRecentTransactions(userId: string, hours: number): Promise<any[]> {
    try {
      // Mock implementation - would query Firebase in real implementation
      return [];
    } catch (error: any) {
      console.error('❌ Failed to get recent transactions:', error);
      return [];
    }
  }

  /**
   * Calculate distance between two coordinates
   */
  private calculateDistance(loc1: { lat: number; lng: number }, loc2: { lat: number; lng: number }): number {
    const R = 6371; // Earth's radius in km
    const dLat = (loc2.lat - loc1.lat) * Math.PI / 180;
    const dLng = (loc2.lng - loc1.lng) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(loc1.lat * Math.PI / 180) * Math.cos(loc2.lat * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  /**
   * Log fraud detection result
   */
  private async logFraudDetection(userId: string, result: FraudDetectionResult): Promise<void> {
    try {
      const logRef = doc(db, 'fraudDetectionLogs', `${userId}_${Date.now()}`);
      await setDoc(logRef, {
        userId,
        result,
        timestamp: serverTimestamp(),
      });
    } catch (error: any) {
      console.error('❌ Failed to log fraud detection:', error);
    }
  }

  /**
   * Create fraud alert
   */
  private async createFraudAlert(userId: string, result: FraudDetectionResult): Promise<void> {
    try {
      const alert: FraudAlert = {
        id: `alert_${userId}_${Date.now()}`,
        userId,
        alertType: result.fraudTypes[0] || 'pattern_deviation',
        severity: result.riskLevel,
        message: result.reasons.join('; '),
        timestamp: new Date(),
        resolved: false,
        metadata: result.metadata,
      };

      const alertRef = doc(db, 'fraudAlerts', alert.id);
      await setDoc(alertRef, {
        ...alert,
        timestamp: serverTimestamp(),
      });
    } catch (error: any) {
      console.error('❌ Failed to create fraud alert:', error);
    }
  }

  /**
   * Load user profiles from storage
   */
  private async loadUserProfiles(): Promise<void> {
    try {
      // Implementation would load from AsyncStorage
    } catch (error: any) {
      console.error('❌ Failed to load user profiles:', error);
    }
  }

  /**
   * Load fraud patterns from storage
   */
  private async loadFraudPatterns(): Promise<void> {
    try {
      // Implementation would load from AsyncStorage
    } catch (error: any) {
      console.error('❌ Failed to load fraud patterns:', error);
    }
  }

  /**
   * Get fraud risk score for user
   */
  public async getUserRiskScore(userId: string): Promise<number> {
    try {
      const profile = await this.getUserBehaviorProfile(userId);
      if (!profile) return 0;

      const { riskFactors } = profile;
      let riskScore = 0;

      // Calculate risk based on various factors
      riskScore += riskFactors.highRiskTransactions * 10;
      riskScore += riskFactors.unusualPatterns * 5;
      riskScore += riskFactors.failedAttempts * 15;
      riskScore -= riskFactors.accountAge * 0.1; // Older accounts are less risky

      return Math.max(0, Math.min(100, riskScore));
    } catch (error: any) {
      console.error('❌ Failed to get user risk score:', error);
      return 0;
    }
  }

  /**
   * Clear fraud detection data
   */
  public async clearFraudData(): Promise<void> {
    try {
      this.userProfiles.clear();
      this.fraudPatterns.clear();
      
      // Clear from AsyncStorage
      const keys = await AsyncStorage.getAllKeys();
      const fraudKeys = keys.filter(key => key.startsWith('fraud_'));
      await AsyncStorage.multiRemove(fraudKeys);
    } catch (error: any) {
      console.error('❌ Failed to clear fraud data:', error);
    }
  }
}

// Export singleton instance
export const fraudDetectionService = FraudDetectionService.getInstance();
