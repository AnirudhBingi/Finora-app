/**
 * On-Device OCR Provider
 * 
 * Fast, privacy-focused OCR that runs locally on the device
 * - No network required (offline capable)
 * - No API costs
 * - Lower accuracy than cloud (70-85%)
 * - Faster processing (< 1s)
 * 
 * IMPLEMENTATION NOTE:
 * This is a placeholder for native OCR implementation.
 * Production would use:
 * - iOS: Vision Framework (Apple's ML Kit)
 * - Android: ML Kit Text Recognition
 * - React Native bridge or Expo module
 * 
 * For now, this returns mock results to enable the architecture.
 */

import { IOCRProvider, OCRResult, OCRBlock, OCRProviderConfig, OCRProviderAvailability } from './IOCRProvider';

export class OnDeviceOCRProvider implements IOCRProvider {
  readonly name = 'on-device';
  readonly type = 'on-device' as const;
  
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    console.log('🔧 [OnDevice] Initializing on-device OCR...');
    
    // In production, this would initialize native OCR modules
    // For now, just mark as initialized
    
    this.initialized = true;
    console.log('✅ [OnDevice] On-device OCR ready');
  }

  async isAvailable(): Promise<OCRProviderAvailability> {
    // On-device OCR is always available (no quota, no network)
    // In production, would check if native modules are loaded
    
    return {
      available: true,
      quotaRemaining: -1, // Unlimited
      estimatedCost: 0, // Free
    };
  }

  async extractText(imageUri: string, config?: OCRProviderConfig): Promise<OCRResult> {
    const startTime = Date.now();
    console.log('📖 [OnDevice] Starting on-device OCR...');

    try {
      // PLACEHOLDER IMPLEMENTATION
      // Production would call native OCR modules here
      
      console.warn('⚠️ [OnDevice] Using placeholder implementation - actual OCR not available');
      console.warn('   To enable: Implement native OCR bridge for iOS/Android');
      
      // Simulate processing time (would be < 1s in production)
      await new Promise(resolve => setTimeout(resolve, 500));

      // DEMO MODE: Return mock data when no API keys configured
      const hasGoogleVisionKey = process.env.EXPO_PUBLIC_GOOGLE_VISION_API_KEY && 
        process.env.EXPO_PUBLIC_GOOGLE_VISION_API_KEY !== 'your_google_vision_api_key_here';
      
      if (!hasGoogleVisionKey) {
        console.log('🎭 [OnDevice] Demo mode: Returning mock OCR data');
        
        const mockText = `STARBUCKS COFFEE
123 Main Street
New York, NY 10001
Tel: (555) 123-4567

Receipt #12345
Date: 2024-01-15
Time: 14:30

Item                    Qty  Price
Grande Latte           1    $4.95
Blueberry Muffin       1    $2.95
Tax                    1    $0.65
Total                  1    $8.55

Payment: Credit Card
Thank you for your visit!`;

        return {
          success: true,
          text: mockText,
          confidence: 85,
          blocks: [
            {
              text: 'STARBUCKS COFFEE',
              confidence: 95,
              boundingBox: { x: 50, y: 20, width: 200, height: 30 },
              type: 'block',
            },
            {
              text: 'Grande Latte',
              confidence: 90,
              boundingBox: { x: 20, y: 120, width: 150, height: 20 },
              type: 'word',
            },
            {
              text: '$4.95',
              confidence: 95,
              boundingBox: { x: 200, y: 120, width: 50, height: 20 },
              type: 'word',
            },
          ],
          processingTime: Date.now() - startTime,
          provider: this.name,
          usedQuota: false,
        };
      }

      // Return failure to trigger cloud fallback when API key is configured
      return {
        success: false,
        text: '',
        confidence: 0,
        blocks: [],
        processingTime: Date.now() - startTime,
        provider: this.name,
        error: 'On-device OCR not implemented - falling back to cloud',
        usedQuota: false,
      };

      // PRODUCTION IMPLEMENTATION WOULD LOOK LIKE:
      /*
      import { NativeModules } from 'react-native';
      const { RNTextRecognition } = NativeModules;
      
      const result = await RNTextRecognition.recognize(imageUri, {
        language: 'en',
        recognitionLevel: 'accurate', // 'fast' or 'accurate'
      });
      
      return {
        success: true,
        text: result.text,
        confidence: result.confidence,
        blocks: result.blocks.map(block => ({
          text: block.text,
          confidence: block.confidence,
          boundingBox: block.frame,
          type: 'block',
        })),
        processingTime: Date.now() - startTime,
        provider: this.name,
        usedQuota: false,
      };
      */
      
    } catch (error) {
      console.error('❌ [OnDevice] OCR failed:', error);
      
      return {
        success: false,
        text: '',
        confidence: 0,
        blocks: [],
        processingTime: Date.now() - startTime,
        provider: this.name,
        error: error instanceof Error ? error.message : 'On-device OCR failed',
        usedQuota: false,
      };
    }
  }

  async dispose(): Promise<void> {
    console.log('🔧 [OnDevice] Disposing on-device OCR...');
    this.initialized = false;
  }
}

/**
 * HOW TO IMPLEMENT NATIVE ON-DEVICE OCR
 * 
 * 1. Create Expo Config Plugin or Native Module:
 *    - iOS: Wrap Vision Framework's VNRecognizeTextRequest
 *    - Android: Wrap ML Kit's TextRecognition
 * 
 * 2. Add to package.json:
 *    "react-native-mlkit-text-recognition": "^1.0.0"
 *    or create custom Expo module
 * 
 * 3. Update this class to call native bridge:
 *    const result = await NativeModules.MLKitTextRecognition.recognize(imageUri);
 * 
 * 4. Benefits:
 *    - Works offline
 *    - No API costs
 *    - Privacy (no data leaves device)
 *    - Fast (< 1s)
 * 
 * 5. Trade-offs:
 *    - Lower accuracy (70-85% vs 90-95% cloud)
 *    - Requires native code
 *    - Platform-specific implementation
 * 
 * RECOMMENDED LIBRARIES:
 * - react-native-mlkit-text-recognition
 * - react-native-vision-camera + vision-camera-text-recognition
 * - Expo custom native module
 */

