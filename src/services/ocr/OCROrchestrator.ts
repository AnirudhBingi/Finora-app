/**
 * OCR Orchestrator
 * 
 * Manages OCR provider selection, fallback, and retry logic
 * - Tries on-device first (fast, private, free)
 * - Falls back to cloud if confidence < threshold or on-device fails
 * - Handles provider rotation and error recovery
 * - Emits telemetry for monitoring
 */

import { IOCRProvider, OCRResult, OCRProviderConfig } from './IOCRProvider';
import { GoogleVisionOCRProvider } from './GoogleVisionOCRProvider';
import { OnDeviceOCRProvider } from './OnDeviceOCRProvider';

export interface OCROrchestratorConfig {
  // Provider preference order
  preferredProviders: string[]; // e.g., ['on-device', 'google-vision']
  
  // Confidence thresholds
  onDeviceConfidenceThreshold: number; // 0-100, fallback to cloud if below
  minimumAcceptableConfidence: number; // 0-100, fail if no provider meets this
  
  // Retry settings
  maxRetries: number;
  retryDelayMs: number;
  
  // Timeouts
  onDeviceTimeoutMs: number;
  cloudTimeoutMs: number;
  
  // Feature flags
  enableOnDevice: boolean;
  enableCloudFallback: boolean;
}

export interface OCROrchestratorResult extends OCRResult {
  attemptedProviders: string[];
  fallbackReason?: string;
}

export interface OCRTelemetry {
  sessionId: string;
  imageUri: string;
  attemptedProviders: string[];
  successfulProvider?: string;
  totalTime: number;
  onDeviceTime?: number;
  cloudTime?: number;
  finalConfidence: number;
  fallbackTriggered: boolean;
  fallbackReason?: string;
  errors: Array<{ provider: string; error: string }>;
}

export class OCROrchestrator {
  private static instance: OCROrchestrator;
  
  private providers: Map<string, IOCRProvider> = new Map();
  private config: OCROrchestratorConfig;
  private telemetry: OCRTelemetry[] = [];

  private constructor() {
    // Default configuration
    this.config = {
      preferredProviders: ['on-device', 'google-vision'],
      onDeviceConfidenceThreshold: 75,
      minimumAcceptableConfidence: 50,
      maxRetries: 2,
      retryDelayMs: 1000,
      onDeviceTimeoutMs: 5000,
      cloudTimeoutMs: 30000,
      enableOnDevice: true,
      enableCloudFallback: true,
    };

    // Load config from environment
    this.loadConfig();

    // Initialize providers
    this.initializeProviders();
  }

  static getInstance(): OCROrchestrator {
    if (!OCROrchestrator.instance) {
      OCROrchestrator.instance = new OCROrchestrator();
    }
    return OCROrchestrator.instance;
  }

  private loadConfig(): void {
    // Load from environment variables
    const envConfig = {
      onDeviceThreshold: process.env.EXPO_PUBLIC_OCR_ONDEVICE_CONFIDENCE_THRESHOLD,
      minConfidence: process.env.EXPO_PUBLIC_OCR_MIN_CONFIDENCE,
      maxRetries: process.env.EXPO_PUBLIC_OCR_MAX_RETRIES,
      enableOnDevice: process.env.EXPO_PUBLIC_OCR_ENABLE_ONDEVICE,
      enableCloud: process.env.EXPO_PUBLIC_OCR_ENABLE_CLOUD_FALLBACK,
      providerOrder: process.env.EXPO_PUBLIC_OCR_PROVIDER_ORDER,
    };

    if (envConfig.onDeviceThreshold) {
      this.config.onDeviceConfidenceThreshold = parseInt(envConfig.onDeviceThreshold, 10);
    }
    if (envConfig.minConfidence) {
      this.config.minimumAcceptableConfidence = parseInt(envConfig.minConfidence, 10);
    }
    if (envConfig.maxRetries) {
      this.config.maxRetries = parseInt(envConfig.maxRetries, 10);
    }
    if (envConfig.enableOnDevice !== undefined) {
      this.config.enableOnDevice = envConfig.enableOnDevice === 'true';
    }
    if (envConfig.enableCloud !== undefined) {
      this.config.enableCloudFallback = envConfig.enableCloud === 'true';
    }
    if (envConfig.providerOrder) {
      this.config.preferredProviders = envConfig.providerOrder.split(',');
    }

    console.log('⚙️ [OCROrchestrator] Configuration loaded:', {
      onDeviceThreshold: this.config.onDeviceConfidenceThreshold,
      minConfidence: this.config.minimumAcceptableConfidence,
      providers: this.config.preferredProviders,
      enableOnDevice: this.config.enableOnDevice,
      enableCloud: this.config.enableCloudFallback,
    });
  }

  private async initializeProviders(): Promise<void> {
    console.log('🔧 [OCROrchestrator] Initializing OCR providers...');

    // Initialize on-device provider
    if (this.config.enableOnDevice) {
      const onDevice = new OnDeviceOCRProvider();
      await onDevice.initialize();
      this.providers.set('on-device', onDevice);
      console.log('✅ [OCROrchestrator] On-device provider registered');
    }

    // Initialize Google Vision provider
    if (this.config.enableCloudFallback) {
      const googleVision = new GoogleVisionOCRProvider();
      await googleVision.initialize();
      this.providers.set('google-vision', googleVision);
      console.log('✅ [OCROrchestrator] Google Vision provider registered');
    }

    console.log(`✅ [OCROrchestrator] ${this.providers.size} providers ready`);
  }

  /**
   * Main OCR extraction with intelligent provider selection and fallback
   */
  async extractText(imageUri: string, offline: boolean = false): Promise<OCROrchestratorResult> {
    const sessionId = `ocr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();
    
    console.log('🎯 [OCROrchestrator] Starting OCR session:', sessionId);
    console.log(`   Offline mode: ${offline}`);
    console.log(`   Preferred providers: ${this.config.preferredProviders.join(' → ')}`);

    const attemptedProviders: string[] = [];
    const errors: Array<{ provider: string; error: string }> = [];
    let onDeviceTime: number | undefined;
    let cloudTime: number | undefined;
    let fallbackTriggered = false;
    let fallbackReason: string | undefined;

    // Determine provider order based on offline mode
    let providerOrder = [...this.config.preferredProviders];
    if (offline) {
      // Only use on-device in offline mode
      providerOrder = providerOrder.filter(p => {
        const provider = this.providers.get(p);
        return provider?.type === 'on-device';
      });
    }

    // Try providers in order
    for (const providerName of providerOrder) {
      const provider = this.providers.get(providerName);
      if (!provider) {
        console.warn(`⚠️ [OCROrchestrator] Provider not found: ${providerName}`);
        continue;
      }

      attemptedProviders.push(providerName);
      console.log(`📖 [OCROrchestrator] Attempting provider: ${providerName}`);

      // Check availability
      const availability = await provider.isAvailable();
      if (!availability.available) {
        console.warn(`⚠️ [OCROrchestrator] Provider unavailable: ${availability.reason}`);
        errors.push({ provider: providerName, error: availability.reason || 'Unavailable' });
        continue;
      }

      // Configure timeout based on provider type
      const timeout = provider.type === 'on-device' 
        ? this.config.onDeviceTimeoutMs 
        : this.config.cloudTimeoutMs;

      // Attempt OCR
      const providerStart = Date.now();
      try {
        const result = await provider.extractText(imageUri, { timeout });
        const providerTime = Date.now() - providerStart;

        if (provider.type === 'on-device') {
          onDeviceTime = providerTime;
        } else {
          cloudTime = providerTime;
        }

        if (!result.success) {
          console.warn(`⚠️ [OCROrchestrator] Provider failed: ${result.error}`);
          errors.push({ provider: providerName, error: result.error || 'Unknown error' });
          
          // If on-device failed, trigger fallback
          if (provider.type === 'on-device') {
            fallbackTriggered = true;
            fallbackReason = result.error || 'On-device OCR failed';
          }
          continue;
        }

        // Check confidence threshold for on-device
        if (provider.type === 'on-device' && result.confidence < this.config.onDeviceConfidenceThreshold) {
          console.warn(`⚠️ [OCROrchestrator] On-device confidence too low: ${result.confidence}% < ${this.config.onDeviceConfidenceThreshold}%`);
          fallbackTriggered = true;
          fallbackReason = `Low confidence (${result.confidence}%)`;
          
          // Continue to cloud fallback
          continue;
        }

        // Success!
        console.log(`✅ [OCROrchestrator] OCR successful with ${providerName}`);
        console.log(`   Confidence: ${result.confidence}%`);
        console.log(`   Text length: ${result.text.length} chars`);
        console.log(`   Time: ${providerTime}ms`);

        // Record telemetry
        this.recordTelemetry({
          sessionId,
          imageUri,
          attemptedProviders,
          successfulProvider: providerName,
          totalTime: Date.now() - startTime,
          onDeviceTime,
          cloudTime,
          finalConfidence: result.confidence,
          fallbackTriggered,
          fallbackReason,
          errors,
        });

        return {
          ...result,
          attemptedProviders,
          fallbackReason,
        };

      } catch (error) {
        const providerTime = Date.now() - providerStart;
        if (provider.type === 'on-device') {
          onDeviceTime = providerTime;
        } else {
          cloudTime = providerTime;
        }

        console.error(`❌ [OCROrchestrator] Provider error: ${providerName}`, error);
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        errors.push({ provider: providerName, error: errorMsg });
        
        if (provider.type === 'on-device') {
          fallbackTriggered = true;
          fallbackReason = errorMsg;
        }
        continue;
      }
    }

    // All providers failed
    console.error('❌ [OCROrchestrator] All providers failed');
    
    // Record telemetry
    this.recordTelemetry({
      sessionId,
      imageUri,
      attemptedProviders,
      successfulProvider: undefined,
      totalTime: Date.now() - startTime,
      onDeviceTime,
      cloudTime,
      finalConfidence: 0,
      fallbackTriggered,
      fallbackReason,
      errors,
    });

    return {
      success: false,
      text: '',
      confidence: 0,
      blocks: [],
      processingTime: Date.now() - startTime,
      provider: 'none',
      error: 'All OCR providers failed',
      attemptedProviders,
      fallbackReason,
    };
  }

  /**
   * Get telemetry for monitoring and analytics
   */
  getTelemetry(): OCRTelemetry[] {
    return [...this.telemetry];
  }

  /**
   * Get aggregated telemetry metrics
   */
  getTelemetryMetrics() {
    if (this.telemetry.length === 0) {
      return null;
    }

    const successful = this.telemetry.filter(t => t.successfulProvider);
    const failed = this.telemetry.filter(t => !t.successfulProvider);
    const withFallback = this.telemetry.filter(t => t.fallbackTriggered);

    const avgConfidence = successful.length > 0
      ? successful.reduce((sum, t) => sum + t.finalConfidence, 0) / successful.length
      : 0;

    const avgTime = this.telemetry.length > 0
      ? this.telemetry.reduce((sum, t) => sum + t.totalTime, 0) / this.telemetry.length
      : 0;

    const providerUsage = this.telemetry.reduce((acc, t) => {
      if (t.successfulProvider) {
        acc[t.successfulProvider] = (acc[t.successfulProvider] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    return {
      totalAttempts: this.telemetry.length,
      successful: successful.length,
      failed: failed.length,
      successRate: (successful.length / this.telemetry.length) * 100,
      fallbackRate: (withFallback.length / this.telemetry.length) * 100,
      avgConfidence,
      avgTime,
      providerUsage,
    };
  }

  /**
   * Clear telemetry (for testing or privacy)
   */
  clearTelemetry(): void {
    this.telemetry = [];
  }

  private recordTelemetry(telemetry: OCRTelemetry): void {
    this.telemetry.push(telemetry);
    
    // Keep only last 100 entries
    if (this.telemetry.length > 100) {
      this.telemetry = this.telemetry.slice(-100);
    }
  }

  /**
   * Update configuration at runtime
   */
  updateConfig(updates: Partial<OCROrchestratorConfig>): void {
    this.config = { ...this.config, ...updates };
    console.log('⚙️ [OCROrchestrator] Configuration updated:', updates);
  }

  /**
   * Clean up resources
   */
  async dispose(): Promise<void> {
    console.log('🔧 [OCROrchestrator] Disposing all providers...');
    
    for (const [name, provider] of this.providers.entries()) {
      await provider.dispose();
      console.log(`   Disposed: ${name}`);
    }
    
    this.providers.clear();
    this.telemetry = [];
  }
}

