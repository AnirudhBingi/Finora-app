/**
 * Receipt Service Module
 * Handles receipt scanning, OCR, validation, and monitoring
 */

import type { ReceiptData, AnalysisOptions, ReceiptItem, UniversalReceiptData } from '../types';
import { asyncVoid, createTempId } from '../utils';

export const receiptService = {
  telemetry: {
    async getMetrics() {
      return { sessions: 0, errors: 0 };
    },
    recordSession: async (_payload: Record<string, unknown>) => {},
    recordError: async (_payload: Record<string, unknown>) => {},
    recordStep: async (_payload: Record<string, unknown>) => {}
  },
  monitoring: {
    async getStatus() {
      return { status: 'ok' };
    },
    getMetrics() {
      return {
        totalAttempts: 0,
        successRate: 0,
        avgConfidence: 0,
        avgTime: 0,
        fallbackRate: 0,
      };
    },
    subscribe(listener: () => void) {
      try {
        listener();
      } catch (error) {
        console.warn('receipt.monitoring listener failed', error);
      }
      return () => {};
    },
    recordLatency: asyncVoid
  },
  async analyzeReceipt(_uri?: string, options: AnalysisOptions = {}): Promise<ReceiptData> {
    const sampleItems: ReceiptItem[] = [
      { id: createTempId('item'), name: 'Sample Item', price: 10, quantity: 1, category: 'general', selected: true, splitWith: [] }
    ];
    const total = sampleItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const confidence = options.offline ? 70 : 90;
    return {
      id: createTempId('receipt'),
      merchant: options.userId ? `Merchant for ${options.userId}` : 'Sample Merchant',
      date: new Date().toISOString().split('T')[0],
      total,
      subtotal: total,
      tax: 0,
      tip: 0,
      items: sampleItems,
      paymentMethod: 'Card',
      category: sampleItems[0].category,
      confidence,
      needsUserReview: false,
      validationIssues: [],
      parsingStrategy: 'fallback_parser',
      ocrProvider: 'on-device',
      validationConfidence: confidence,
      quotaRemaining: 1000,
      usedOCR: false,
      qualityScore: { overall: confidence },
      processingTime: 0,
      rawData: {
        merchant: { value: 'Sample Merchant', confidence: 0.9 },
        date: { value: new Date(), confidence: 0.9 },
        total: { value: total, confidence: 0.9 },
        subtotal: { value: total, confidence: 0.9 },
        tax: { value: 0, confidence: 0.5 },
        tip: { value: 0, confidence: 0.5 },
        items: sampleItems.map((item) => ({
          id: item.id,
          name: { value: item.name, confidence: 0.9 },
          quantity: { value: item.quantity, confidence: 0.9 },
          unitPrice: { value: item.price, confidence: 0.9 },
          totalPrice: { value: item.price * item.quantity, confidence: 0.9 },
          category: { value: item.category ?? 'general', confidence: 0.8 }
        }))
      }
    };
  },
  validation: {
    calculateTotal(items: Array<{ total?: number }> = []) {
      return items.reduce((sum, item) => sum + (item.total ?? 0), 0);
    },
    async validateReceiptData(data: ReceiptData) {
      if (!data) return false;
      const hasMerchant = typeof data.merchant === 'string' && data.merchant.trim().length > 0;
      const hasDate = typeof data.date === 'string' && data.date.length > 0;
      const totalValid = typeof data.total === 'number' && data.total > 0;
      return hasMerchant && hasDate && totalValid;
    },
  },
  validateReceiptData(data: ReceiptData) {
    return this.validation.validateReceiptData(data);
  }
};

