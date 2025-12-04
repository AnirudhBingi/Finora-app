/**
 * Google Vision OCR Provider
 * 
 * Cloud-based OCR using Google Cloud Vision API
 * - High accuracy (90-95%)
 * - FREE tier: 1,000 requests/month
 * - Requires network connection
 * - Returns structured blocks and tables
 */

import * as FileSystem from 'expo-file-system/legacy';
import { IOCRProvider, OCRResult, OCRBlock, OCRProviderConfig, OCRProviderAvailability } from './IOCRProvider';
import OCRUsageTracker from '../OCRUsageTracker';

const GOOGLE_VISION_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_VISION_API_KEY || '';
const GOOGLE_VISION_API_URL = 'https://vision.googleapis.com/v1/images:annotate';

export class GoogleVisionOCRProvider implements IOCRProvider {
  readonly name = 'google-vision';
  readonly type = 'cloud' as const;
  
  private usageTracker: OCRUsageTracker;
  private initialized = false;

  constructor() {
    this.usageTracker = OCRUsageTracker.getInstance();
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    console.log('🔧 [GoogleVision] Initializing provider...');
    
    // Verify API key
    if (!GOOGLE_VISION_API_KEY || GOOGLE_VISION_API_KEY === '') {
      console.warn('⚠️ [GoogleVision] API key not configured');
    }
    
    this.initialized = true;
  }

  async isAvailable(): Promise<OCRProviderAvailability> {
    // Check API key
    if (!GOOGLE_VISION_API_KEY || GOOGLE_VISION_API_KEY === '' || GOOGLE_VISION_API_KEY === 'your_google_vision_api_key_here') {
      return {
        available: false,
        reason: 'API key not configured',
      };
    }

    // Check quota
    const canUse = await this.usageTracker.canUseOCR();
    
    if (!canUse.allowed) {
      return {
        available: false,
        reason: canUse.reason,
        quotaRemaining: canUse.stats.remaining,
      };
    }

    return {
      available: true,
      quotaRemaining: canUse.stats.remaining,
      estimatedCost: canUse.stats.remaining > 0 ? 0 : 0.0015, // $1.50 per 1,000 after free tier
    };
  }

  async extractText(imageUri: string, config?: OCRProviderConfig): Promise<OCRResult> {
    const startTime = Date.now();
    console.log('📖 [GoogleVision] Starting OCR extraction...');

    try {
      // Check availability first
      const availability = await this.isAvailable();
      if (!availability.available) {
        return {
          success: false,
          text: '',
          confidence: 0,
          blocks: [],
          processingTime: Date.now() - startTime,
          provider: this.name,
          error: availability.reason,
          usedQuota: false,
        };
      }

      // Validate image format
      const imageExtension = imageUri.toLowerCase().split('.').pop();
      const supportedFormats = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'heic', 'heif'];
      
      if (!supportedFormats.includes(imageExtension || '')) {
        return {
          success: false,
          text: '',
          confidence: 0,
          blocks: [],
          processingTime: Date.now() - startTime,
          provider: this.name,
          error: `Unsupported image format: ${imageExtension}`,
          usedQuota: false,
        };
      }

      // Convert to base64
      console.log('📸 [GoogleVision] Converting image to base64...');
      const base64Image = await FileSystem.readAsStringAsync(imageUri, {
        encoding: 'base64',
      });

      if (!base64Image || base64Image.length === 0) {
        return {
          success: false,
          text: '',
          confidence: 0,
          blocks: [],
          processingTime: Date.now() - startTime,
          provider: this.name,
          error: 'Failed to read image data',
          usedQuota: false,
        };
      }

      // Check size limit (20MB for Google Vision)
      const imageSizeKB = Math.round(base64Image.length / 1024);
      if (imageSizeKB > 20000) {
        return {
          success: false,
          text: '',
          confidence: 0,
          blocks: [],
          processingTime: Date.now() - startTime,
          provider: this.name,
          error: `Image too large: ${imageSizeKB}KB (max 20MB)`,
          usedQuota: false,
        };
      }

      console.log(`📸 [GoogleVision] Image ready (${imageSizeKB}KB)`);
      console.log('🌐 [GoogleVision] Calling API...');

      // Prepare request
      const requestBody = {
        requests: [
          {
            image: {
              content: base64Image,
            },
            features: [
              {
                type: 'DOCUMENT_TEXT_DETECTION', // Best for receipts
                maxResults: 1,
              },
            ],
            imageContext: {
              languageHints: ['en'],
            },
          },
        ],
      };

      // Call API with timeout
      const timeoutMs = config?.timeout || 30000;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(`${GOOGLE_VISION_API_URL}?key=${GOOGLE_VISION_API_KEY}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        // Track usage
        await this.usageTracker.recordOCRUsage();

        if (!response.ok) {
          const errorText = await response.text();
          console.error('❌ [GoogleVision] API error:', response.status, errorText);
          
          return {
            success: false,
            text: '',
            confidence: 0,
            blocks: [],
            processingTime: Date.now() - startTime,
            provider: this.name,
            error: `API error: ${response.status}`,
            usedQuota: true,
          };
        }

        const data = await response.json();

        // Extract structured data
        if (data.responses?.[0]?.fullTextAnnotation) {
          const fullText = data.responses[0].fullTextAnnotation.text;
          const textAnnotations = data.responses[0].textAnnotations || [];
          
          // Convert to structured blocks
          const blocks: OCRBlock[] = this.parseTextAnnotations(textAnnotations);
          
          // Calculate average confidence
          const avgConfidence = blocks.length > 0
            ? Math.round(blocks.reduce((sum, b) => sum + b.confidence, 0) / blocks.length)
            : 85;

          const processingTime = Date.now() - startTime;

          console.log('✅ [GoogleVision] OCR complete:');
          console.log(`   Time: ${processingTime}ms`);
          console.log(`   Confidence: ${avgConfidence}%`);
          console.log(`   Text length: ${fullText.length} chars`);
          console.log(`   Blocks: ${blocks.length}`);

          return {
            success: true,
            text: fullText,
            confidence: avgConfidence,
            blocks,
            processingTime,
            provider: this.name,
            usedQuota: true,
          };
        } else if (data.responses?.[0]?.error) {
          console.error('❌ [GoogleVision] API error:', data.responses[0].error);
          
          return {
            success: false,
            text: '',
            confidence: 0,
            blocks: [],
            processingTime: Date.now() - startTime,
            provider: this.name,
            error: data.responses[0].error.message,
            usedQuota: true,
          };
        } else {
          return {
            success: false,
            text: '',
            confidence: 0,
            blocks: [],
            processingTime: Date.now() - startTime,
            provider: this.name,
            error: 'No text detected in image',
            usedQuota: true,
          };
        }
      } catch (error) {
        clearTimeout(timeoutId);
        
        if (error instanceof Error && error.name === 'AbortError') {
          return {
            success: false,
            text: '',
            confidence: 0,
            blocks: [],
            processingTime: Date.now() - startTime,
            provider: this.name,
            error: `Request timeout after ${timeoutMs}ms`,
            usedQuota: false,
          };
        }
        
        throw error;
      }
      
    } catch (error) {
      console.error('❌ [GoogleVision] OCR failed:', error);
      
      return {
        success: false,
        text: '',
        confidence: 0,
        blocks: [],
        processingTime: Date.now() - startTime,
        provider: this.name,
        error: error instanceof Error ? error.message : 'OCR failed',
        usedQuota: false,
      };
    }
  }

  /**
   * Parse Google Vision text annotations into structured blocks
   */
  private parseTextAnnotations(annotations: any[]): OCRBlock[] {
    const blocks: OCRBlock[] = [];
    
    // Skip first annotation (full text)
    for (let i = 1; i < annotations.length; i++) {
      const annotation = annotations[i];
      
      if (!annotation.description || !annotation.boundingPoly) {
        continue;
      }

      const vertices = annotation.boundingPoly.vertices || [];
      if (vertices.length < 4) {
        continue;
      }

      // Calculate bounding box
      const xs = vertices.map((v: any) => v.x || 0);
      const ys = vertices.map((v: any) => v.y || 0);
      const x = Math.min(...xs);
      const y = Math.min(...ys);
      const width = Math.max(...xs) - x;
      const height = Math.max(...ys) - y;

      blocks.push({
        text: annotation.description,
        confidence: Math.round((annotation.confidence || 0.85) * 100),
        boundingBox: { x, y, width, height },
        type: 'word',
      });
    }

    return blocks;
  }

  async dispose(): Promise<void> {
    console.log('🔧 [GoogleVision] Disposing provider...');
    this.initialized = false;
  }
}

