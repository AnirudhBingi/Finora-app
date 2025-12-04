/**
 * Receipt Scanning Telemetry Service
 * 
 * Tracks metrics and performance data for receipt scanning
 * - Per-field confidence distribution
 * - % of receipts needing edits
 * - Average correction time
 * - Image quality histogram
 * - Provider usage mix
 * - Processing time percentiles
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ReceiptData } from './UnifiedReceiptAnalysisService';

export interface ScanSession {
  id: string;
  timestamp: Date;
  
  // Image quality
  imageQuality: number;
  imageSize: number; // KB
  
  // OCR metrics
  ocrProvider: string;
  ocrConfidence: number;
  ocrTime: number; // ms
  ocrFallbackTriggered: boolean;
  
  // Parsing metrics
  parsingStrategy: string;
  parsingConfidence: number;
  parsingTime: number; // ms
  
  // Validation metrics
  validationConfidence: number;
  validationIssues: number;
  
  // User interaction
  needsReview: boolean;
  userEdited: boolean;
  fieldsEditedCount?: number;
  timeToEdit?: number; // ms, if edited
  
  // Overall
  totalProcessingTime: number; // ms
  success: boolean;
}

export interface TelemetryMetrics {
  // Volume metrics
  totalScans: number;
  successfulScans: number;
  failedScans: number;
  successRate: number;
  
  // Confidence metrics
  avgConfidence: number;
  confidenceDistribution: {
    '0-50': number;
    '50-70': number;
    '70-85': number;
    '85-95': number;
    '95-100': number;
  };
  
  // Quality metrics
  avgImageQuality: number;
  qualityDistribution: {
    poor: number;   // 0-50
    fair: number;    // 50-70
    good: number;    // 70-85
    excellent: number; // 85-100
  };
  
  // Edit metrics
  percentNeedingEdits: number;
  avgFieldsEditedPerReceipt: number;
  avgTimeToEdit: number; // ms
  
  // Provider metrics
  providerUsage: Record<string, number>;
  fallbackRate: number;
  
  // Performance metrics
  avgProcessingTime: number;
  processingTimePercentiles: {
    p50: number;
    p90: number;
    p95: number;
    p99: number;
  };
}

const STORAGE_KEY = '@receipt_scanning_telemetry';
const MAX_SESSIONS = 500; // Keep last 500 sessions

export class ReceiptScanningTelemetry {
  private static instance: ReceiptScanningTelemetry;
  private sessions: ScanSession[] = [];

  static getInstance(): ReceiptScanningTelemetry {
    if (!ReceiptScanningTelemetry.instance) {
      ReceiptScanningTelemetry.instance = new ReceiptScanningTelemetry();
    }
    return ReceiptScanningTelemetry.instance;
  }

  /**
   * Record a scan session
   */
  async recordSession(session: ScanSession): Promise<void> {
    console.log('📊 [Telemetry] Recording scan session:', session.id);

    this.sessions.push(session);

    // Keep only last N sessions
    if (this.sessions.length > MAX_SESSIONS) {
      this.sessions = this.sessions.slice(-MAX_SESSIONS);
    }

    await this.saveSessions();
  }

  /**
   * Get aggregated metrics
   */
  async getMetrics(): Promise<TelemetryMetrics> {
    await this.loadSessions();

    if (this.sessions.length === 0) {
      return this.getEmptyMetrics();
    }

    const successful = this.sessions.filter(s => s.success);
    const failed = this.sessions.filter(s => !s.success);

    // Confidence distribution
    const confidenceDistribution = {
      '0-50': 0,
      '50-70': 0,
      '70-85': 0,
      '85-95': 0,
      '95-100': 0,
    };

    successful.forEach(s => {
      const conf = s.parsingConfidence;
      if (conf < 50) confidenceDistribution['0-50']++;
      else if (conf < 70) confidenceDistribution['50-70']++;
      else if (conf < 85) confidenceDistribution['70-85']++;
      else if (conf < 95) confidenceDistribution['85-95']++;
      else confidenceDistribution['95-100']++;
    });

    // Quality distribution
    const qualityDistribution = {
      poor: this.sessions.filter(s => s.imageQuality < 50).length,
      fair: this.sessions.filter(s => s.imageQuality >= 50 && s.imageQuality < 70).length,
      good: this.sessions.filter(s => s.imageQuality >= 70 && s.imageQuality < 85).length,
      excellent: this.sessions.filter(s => s.imageQuality >= 85).length,
    };

    // Provider usage
    const providerUsage: Record<string, number> = {};
    this.sessions.forEach(s => {
      providerUsage[s.ocrProvider] = (providerUsage[s.ocrProvider] || 0) + 1;
    });

    // Edit metrics
    const edited = this.sessions.filter(s => s.userEdited);
    const avgFieldsEdited = edited.length > 0
      ? edited.reduce((sum, s) => sum + (s.fieldsEditedCount || 0), 0) / edited.length
      : 0;
    const avgTimeToEdit = edited.length > 0
      ? edited.reduce((sum, s) => sum + (s.timeToEdit || 0), 0) / edited.length
      : 0;

    // Processing time percentiles
    const processingTimes = this.sessions.map(s => s.totalProcessingTime).sort((a, b) => a - b);
    const processingTimePercentiles = {
      p50: this.percentile(processingTimes, 50),
      p90: this.percentile(processingTimes, 90),
      p95: this.percentile(processingTimes, 95),
      p99: this.percentile(processingTimes, 99),
    };

    return {
      totalScans: this.sessions.length,
      successfulScans: successful.length,
      failedScans: failed.length,
      successRate: (successful.length / this.sessions.length) * 100,
      avgConfidence: successful.reduce((sum, s) => sum + s.parsingConfidence, 0) / successful.length,
      confidenceDistribution,
      avgImageQuality: this.sessions.reduce((sum, s) => sum + s.imageQuality, 0) / this.sessions.length,
      qualityDistribution,
      percentNeedingEdits: (this.sessions.filter(s => s.needsReview).length / this.sessions.length) * 100,
      avgFieldsEditedPerReceipt: avgFieldsEdited,
      avgTimeToEdit,
      providerUsage,
      fallbackRate: (this.sessions.filter(s => s.ocrFallbackTriggered).length / this.sessions.length) * 100,
      avgProcessingTime: this.sessions.reduce((sum, s) => sum + s.totalProcessingTime, 0) / this.sessions.length,
      processingTimePercentiles,
    };
  }

  /**
   * Calculate percentile
   */
  private percentile(sorted: number[], percentile: number): number {
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    return sorted[Math.max(0, index)] || 0;
  }

  private getEmptyMetrics(): TelemetryMetrics {
    return {
      totalScans: 0,
      successfulScans: 0,
      failedScans: 0,
      successRate: 0,
      avgConfidence: 0,
      confidenceDistribution: {
        '0-50': 0,
        '50-70': 0,
        '70-85': 0,
        '85-95': 0,
        '95-100': 0,
      },
      avgImageQuality: 0,
      qualityDistribution: {
        poor: 0,
        fair: 0,
        good: 0,
        excellent: 0,
      },
      percentNeedingEdits: 0,
      avgFieldsEditedPerReceipt: 0,
      avgTimeToEdit: 0,
      providerUsage: {},
      fallbackRate: 0,
      avgProcessingTime: 0,
      processingTimePercentiles: {
        p50: 0,
        p90: 0,
        p95: 0,
        p99: 0,
      },
    };
  }

  private async loadSessions(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.sessions = parsed.map((s: any) => ({
          ...s,
          timestamp: new Date(s.timestamp),
        }));
      }
    } catch (error) {
      console.error('❌ [Telemetry] Failed to load sessions:', error);
      this.sessions = [];
    }
  }

  private async saveSessions(): Promise<void> {
    try {
      const data = this.sessions.map(s => ({
        ...s,
        timestamp: s.timestamp.toISOString(),
      }));
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('❌ [Telemetry] Failed to save sessions:', error);
    }
  }

  /**
   * Clear all telemetry (testing/debugging)
   */
  async clearTelemetry(): Promise<void> {
    this.sessions = [];
    await AsyncStorage.removeItem(STORAGE_KEY);
    console.log('✅ [Telemetry] All sessions cleared');
  }
}

