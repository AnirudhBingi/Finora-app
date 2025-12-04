import type { QualityScore } from './imageQualityCore';

export interface ReceiptItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category: string;
  selected: boolean;
  splitWith: string[];
  confidence?: number;
  isUserEdited?: boolean;
}

export interface ReceiptData {
  merchant: string;
  date: string;
  total: number;
  subtotal: number;
  tax: number;
  tip: number;
  items: ReceiptItem[];
  taxDistribution?: 'proportional' | 'exclude' | 'equal';
  tipDistribution?: 'proportional' | 'exclude' | 'equal';
  confidence?: number;
  qualityScore?: QualityScore;
  processingTime?: number;
  ocrProvider?: string;
  usedOCR?: boolean;
  quotaRemaining?: number;
  needsUserReview?: boolean;
  parsingStrategy?: string;
  validationConfidence?: number;
  validationIssues?: Array<{
    type: string;
    field: string;
    message: string;
  }>;
  rawText?: string;
  category?: string;
  paymentMethod?: string;
  rawData?: any;
}

export interface AnalysisOptions {
  offline?: boolean;
  skipLLM?: boolean;
  skipValidation?: boolean;
  userId?: string;
}

