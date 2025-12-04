/**
 * Active Learning Service
 * 
 * Captures user corrections and feedback for continuous improvement
 * - Stores anonymized receipt corrections
 * - Tracks confidence calibration
 * - Exports training data for model improvements
 * - Privacy-conscious (redacts sensitive info)
 * 
 * PRIVACY GUARANTEE:
 * - All data anonymized before storage
 * - PII redacted (card numbers, phone numbers, addresses)
 * - User opt-in required via consent flow
 * - Can export/delete user's contribution at any time
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ReceiptData } from './UnifiedReceiptAnalysisService';

export interface UserCorrection {
  id: string;
  timestamp: Date;
  sessionId: string;
  
  // Original (AI-extracted)
  originalData: {
    merchant: string;
    total: number;
    itemCount: number;
    confidence: number;
    parsingStrategy: string;
  };
  
  // Corrected (by user)
  correctedData: {
    merchant: string;
    total: number;
    itemCount: number;
    fieldsEdited: string[]; // Which fields were changed
  };
  
  // Metadata
  imageQuality: number;
  ocrProvider: string;
  processingTime: number;
  
  // Anonymized text samples
  textSpans?: Array<{
    field: string;
    originalText: string; // Redacted
    correctedText: string; // Redacted
    boundingBox?: { x: number; y: number; width: number; height: number };
  }>;
  
  // User opted in
  userConsent: boolean;
}

export interface CorrectionMetrics {
  totalCorrections: number;
  avgFieldsEditedPerReceipt: number;
  mostEditedFields: Array<{ field: string; count: number }>;
  avgConfidenceWhenEdited: number;
  improvementOpportunities: string[];
}

const STORAGE_KEY = '@active_learning_corrections';
const CONSENT_KEY = '@active_learning_consent';

export class ActiveLearningService {
  private static instance: ActiveLearningService;
  private corrections: UserCorrection[] = [];
  private consent: boolean | null = null;

  static getInstance(): ActiveLearningService {
    if (!ActiveLearningService.instance) {
      ActiveLearningService.instance = new ActiveLearningService();
    }
    return ActiveLearningService.instance;
  }

  /**
   * Check if user has consented to contributing data
   */
  async hasConsent(): Promise<boolean> {
    if (this.consent !== null) return this.consent;
    
    try {
      const stored = await AsyncStorage.getItem(CONSENT_KEY);
      this.consent = stored === 'true';
      return this.consent;
    } catch {
      return false;
    }
  }

  /**
   * Set user consent
   */
  async setConsent(consent: boolean): Promise<void> {
    this.consent = consent;
    await AsyncStorage.setItem(CONSENT_KEY, consent.toString());
    console.log(`✅ [ActiveLearning] User consent: ${consent}`);
  }

  /**
   * Record a user correction
   */
  async recordCorrection(
    sessionId: string,
    originalReceipt: ReceiptData,
    correctedReceipt: ReceiptData
  ): Promise<void> {
    // Check consent
    const hasConsent = await this.hasConsent();
    if (!hasConsent) {
      console.log('ℹ️ [ActiveLearning] Skipping - user has not consented');
      return;
    }

    console.log('📝 [ActiveLearning] Recording user correction...');

    // Identify which fields were edited
    const fieldsEdited: string[] = [];
    if (originalReceipt.merchant !== correctedReceipt.merchant) fieldsEdited.push('merchant');
    if (originalReceipt.total !== correctedReceipt.total) fieldsEdited.push('total');
    if (originalReceipt.subtotal !== correctedReceipt.subtotal) fieldsEdited.push('subtotal');
    if (originalReceipt.tax !== correctedReceipt.tax) fieldsEdited.push('tax');
    if (originalReceipt.tip !== correctedReceipt.tip) fieldsEdited.push('tip');
    
    // Check items
    if (originalReceipt.items.length !== correctedReceipt.items.length) {
      fieldsEdited.push('items');
    } else {
      const itemsChanged = originalReceipt.items.some((item, idx) => {
        const corrected = correctedReceipt.items[idx];
        return item.name !== corrected.name || 
               item.price !== corrected.price || 
               item.quantity !== corrected.quantity;
      });
      if (itemsChanged) fieldsEdited.push('items');
    }

    if (fieldsEdited.length === 0) {
      console.log('ℹ️ [ActiveLearning] No changes detected, skipping');
      return;
    }

    const correction: UserCorrection = {
      id: `correction_${Date.now()}`,
      timestamp: new Date(),
      sessionId,
      originalData: {
        merchant: this.redactPII(originalReceipt.merchant),
        total: originalReceipt.total,
        itemCount: originalReceipt.items.length,
        confidence: originalReceipt.confidence || 0,
        parsingStrategy: originalReceipt.parsingStrategy || 'unknown',
      },
      correctedData: {
        merchant: this.redactPII(correctedReceipt.merchant),
        total: correctedReceipt.total,
        itemCount: correctedReceipt.items.length,
        fieldsEdited,
      },
      imageQuality: originalReceipt.qualityScore?.overall || 0,
      ocrProvider: originalReceipt.ocrProvider || 'unknown',
      processingTime: originalReceipt.processingTime || 0,
      userConsent: true,
    };

    // Store correction
    this.corrections.push(correction);
    await this.saveCorrections();

    console.log('✅ [ActiveLearning] Correction recorded:');
    console.log(`   Fields edited: ${fieldsEdited.join(', ')}`);
    console.log(`   Original confidence: ${correction.originalData.confidence}%`);
  }

  /**
   * Get correction metrics
   */
  async getMetrics(): Promise<CorrectionMetrics> {
    await this.loadCorrections();

    if (this.corrections.length === 0) {
      return {
        totalCorrections: 0,
        avgFieldsEditedPerReceipt: 0,
        mostEditedFields: [],
        avgConfidenceWhenEdited: 0,
        improvementOpportunities: [],
      };
    }

    // Calculate metrics
    const totalFieldEdits = this.corrections.reduce((sum, c) => sum + c.correctedData.fieldsEdited.length, 0);
    const avgFieldsEdited = totalFieldEdits / this.corrections.length;

    const fieldCounts: Record<string, number> = {};
    this.corrections.forEach(c => {
      c.correctedData.fieldsEdited.forEach(field => {
        fieldCounts[field] = (fieldCounts[field] || 0) + 1;
      });
    });

    const mostEditedFields = Object.entries(fieldCounts)
      .sort(([, a], [, b]) => b - a)
      .map(([field, count]) => ({ field, count }));

    const avgConfidence = this.corrections.reduce((sum, c) => sum + c.originalData.confidence, 0) / this.corrections.length;

    const improvementOpportunities = this.generateImprovementOpportunities(mostEditedFields, avgConfidence);

    return {
      totalCorrections: this.corrections.length,
      avgFieldsEditedPerReceipt: avgFieldsEdited,
      mostEditedFields,
      avgConfidenceWhenEdited: avgConfidence,
      improvementOpportunities,
    };
  }

  /**
   * Export corrections for training
   */
  async exportForTraining(): Promise<string> {
    await this.loadCorrections();

    const exportData = {
      exportDate: new Date().toISOString(),
      totalCorrections: this.corrections.length,
      corrections: this.corrections.map(c => ({
        ...c,
        timestamp: c.timestamp.toISOString(),
      })),
      metadata: await this.getMetrics(),
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Clear all corrections (user data deletion)
   */
  async clearCorrections(): Promise<void> {
    this.corrections = [];
    await AsyncStorage.removeItem(STORAGE_KEY);
    console.log('✅ [ActiveLearning] All corrections cleared');
  }

  /**
   * Redact PII from text
   */
  private redactPII(text: string): string {
    return text
      // Redact phone numbers
      .replace(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g, '[PHONE]')
      // Redact card numbers
      .replace(/\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, '[CARD]')
      // Redact email
      .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[EMAIL]')
      // Redact specific addresses
      .replace(/\b\d+\s+[A-Za-z\s]+\s+(Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln)\b/gi, '[ADDRESS]');
  }

  private async loadCorrections(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.corrections = parsed.map((c: any) => ({
          ...c,
          timestamp: new Date(c.timestamp),
        }));
      }
    } catch (error) {
      console.error('❌ [ActiveLearning] Failed to load corrections:', error);
      this.corrections = [];
    }
  }

  private async saveCorrections(): Promise<void> {
    try {
      const data = this.corrections.map(c => ({
        ...c,
        timestamp: c.timestamp.toISOString(),
      }));
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('❌ [ActiveLearning] Failed to save corrections:', error);
    }
  }

  private generateImprovementOpportunities(mostEdited: Array<{ field: string; count: number }>, avgConfidence: number): string[] {
    const opportunities: string[] = [];

    // Field-specific opportunities
    if (mostEdited[0]?.count > this.corrections.length * 0.3) {
      opportunities.push(`Improve ${mostEdited[0].field} extraction (edited in ${Math.round(mostEdited[0].count / this.corrections.length * 100)}% of receipts)`);
    }

    // Confidence calibration
    if (avgConfidence > 80 && mostEdited.length > 0) {
      opportunities.push(`Confidence scores may be overestimated (avg ${Math.round(avgConfidence)}% but corrections needed)`);
    }

    // General suggestions
    if (this.corrections.length > 10) {
      opportunities.push('Sufficient data for model fine-tuning');
    }

    return opportunities;
  }
}

