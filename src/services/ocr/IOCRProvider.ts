/**
 * OCR Provider Interface
 * 
 * Defines the contract for pluggable OCR providers (on-device, cloud, etc.)
 * Enables easy switching between providers and fallback strategies
 */

export interface OCRBlock {
  text: string;
  confidence: number; // 0-100
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  type: 'word' | 'line' | 'paragraph' | 'block';
}

export interface OCRTable {
  rows: Array<{
    cells: Array<{
      text: string;
      confidence: number;
      columnIndex: number;
      rowIndex: number;
    }>;
  }>;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface OCRResult {
  success: boolean;
  text: string;
  confidence: number; // Overall 0-100
  blocks: OCRBlock[];
  tables?: OCRTable[];
  processingTime: number;
  provider: string;
  error?: string;
  usedQuota?: boolean;
  metadata?: {
    language?: string;
    orientation?: number;
    skewAngle?: number;
  };
}

export interface OCRProviderConfig {
  timeout?: number; // ms
  maxRetries?: number;
  confidenceThreshold?: number; // 0-100
  enableStructuredOutput?: boolean; // blocks, tables, etc.
}

export interface OCRProviderAvailability {
  available: boolean;
  reason?: string;
  quotaRemaining?: number;
  estimatedCost?: number;
}

/**
 * Base interface for all OCR providers
 */
export interface IOCRProvider {
  /**
   * Unique identifier for this provider
   */
  readonly name: string;

  /**
   * Provider type: on-device (fast, private) or cloud (accurate, requires network)
   */
  readonly type: 'on-device' | 'cloud';

  /**
   * Initialize the provider (if needed)
   */
  initialize(): Promise<void>;

  /**
   * Check if provider is available for use
   */
  isAvailable(): Promise<OCRProviderAvailability>;

  /**
   * Extract text from image
   * @param imageUri - Local file URI or base64 data URI
   * @param config - Optional configuration overrides
   */
  extractText(imageUri: string, config?: OCRProviderConfig): Promise<OCRResult>;

  /**
   * Clean up resources
   */
  dispose(): Promise<void>;
}

/**
 * OCR Provider Factory
 * Creates and manages OCR provider instances
 */
export interface IOCRProviderFactory {
  /**
   * Create a provider by name
   */
  createProvider(name: string): IOCRProvider;

  /**
   * Get list of available provider names
   */
  getAvailableProviders(): string[];

  /**
   * Get recommended provider based on context
   */
  getRecommendedProvider(offline: boolean, requiresHighAccuracy: boolean): string;
}

