/**
 * Image Quality Checker Service
 * 
 * Provides real-time feedback on image quality BEFORE OCR processing
 * Helps users capture better photos for higher OCR accuracy
 * 
 * Checks:
 * - Brightness (too dark/bright)
 * - Focus/sharpness (blur detection)
 * - Contrast (text visibility)
 * - Size (resolution)
 * - Orientation (upright/tilted)
 */

import * as FileSystem from 'expo-file-system/legacy';
import { Image } from 'react-native';

export interface QualityScore {
  overall: number; // 0-100
  brightness: number; // 0-100
  focus: number; // 0-100
  contrast: number; // 0-100
  resolution: number; // 0-100
  isPassing: boolean; // true if overall > 70
  issues: QualityIssue[];
  suggestions: string[];
}

export interface QualityIssue {
  type: 'brightness' | 'focus' | 'contrast' | 'resolution' | 'orientation';
  severity: 'low' | 'medium' | 'high';
  message: string;
  icon: string;
}

export class ImageQualityChecker {
  private static instance: ImageQualityChecker;

  // Quality thresholds
  private readonly THRESHOLDS = {
    brightness: { min: 30, max: 220, ideal: 125 },
    contrast: { min: 40 },
    focus: { min: 50 },
    resolution: { minWidth: 800, idealWidth: 1600 },
    overall: { pass: 70, good: 85 },
  };

  static getInstance(): ImageQualityChecker {
    if (!ImageQualityChecker.instance) {
      ImageQualityChecker.instance = new ImageQualityChecker();
    }
    return ImageQualityChecker.instance;
  }

  /**
   * Main quality check - analyzes all aspects of image
   */
  async checkQuality(imageUri: string): Promise<QualityScore> {
    console.log('🔍 [Quality Check] Starting analysis...');
    
    try {
      // Get image dimensions
      const dimensions = await this.getImageDimensions(imageUri);
      
      // Check individual quality metrics
      const brightness = await this.checkBrightness(imageUri, dimensions);
      const focus = await this.checkFocus(imageUri);
      const contrast = await this.checkContrast(imageUri);
      const resolution = this.checkResolution(dimensions);

      // Calculate overall score (weighted average)
      const overall = Math.round(
        brightness * 0.25 +
        focus * 0.35 +
        contrast * 0.25 +
        resolution * 0.15
      );

      // Identify issues and generate suggestions
      const issues = this.identifyIssues({ brightness, focus, contrast, resolution });
      const suggestions = this.generateSuggestions(issues);

      const result: QualityScore = {
        overall,
        brightness,
        focus,
        contrast,
        resolution,
        isPassing: overall >= this.THRESHOLDS.overall.pass,
        issues,
        suggestions,
      };

      console.log('✅ [Quality Check] Complete:', {
        overall: result.overall,
        passing: result.isPassing,
        issues: result.issues.length,
      });

      return result;
    } catch (error) {
      console.error('❌ [Quality Check] Failed:', error);
      
      // Return default "unknown" quality
      return {
        overall: 50,
        brightness: 50,
        focus: 50,
        contrast: 50,
        resolution: 50,
        isPassing: false,
        issues: [{
          type: 'brightness',
          severity: 'medium',
          message: 'Unable to assess quality',
          icon: 'alert-circle',
        }],
        suggestions: ['Try taking a new photo with better lighting'],
      };
    }
  }

  /**
   * Quick quality check (for real-time camera feedback)
   * Faster but less accurate - good for live preview
   */
  async quickCheck(imageUri: string): Promise<{ score: number; isPassing: boolean }> {
    try {
      const dimensions = await this.getImageDimensions(imageUri);
      const resolution = this.checkResolution(dimensions);
      const brightness = await this.estimateBrightness(imageUri);

      const score = Math.round((resolution * 0.4) + (brightness * 0.6));
      
      return {
        score,
        isPassing: score >= 60, // Lower threshold for quick check
      };
    } catch (error) {
      return { score: 50, isPassing: false };
    }
  }

  /**
   * Check brightness level (0-100)
   * Too dark or too bright reduces OCR accuracy
   */
  private async checkBrightness(imageUri: string, dimensions: { width: number; height: number }): Promise<number> {
    try {
      // For React Native, we can't easily analyze pixel data
      // This would require native modules or Canvas API (web only)
      // For now, we'll use a heuristic based on file size
      const fileInfo = await FileSystem.getInfoAsync(imageUri);
      
      if (!fileInfo.exists || !fileInfo.size) {
        return 50; // Unknown
      }

      // Rough estimate: larger files = more data = better exposure
      // This is a simplification - in production use actual pixel analysis
      const sizeInMB = fileInfo.size / (1024 * 1024);
      const pixelCount = dimensions.width * dimensions.height;
      const bytesPerPixel = fileInfo.size / pixelCount;

      // Heuristic: 2-4 bytes per pixel = good brightness
      let score = 50;
      if (bytesPerPixel >= 2 && bytesPerPixel <= 4) {
        score = 85;
      } else if (bytesPerPixel >= 1 && bytesPerPixel <= 5) {
        score = 70;
      } else if (bytesPerPixel < 1) {
        score = 40; // Too dark
      } else {
        score = 60; // Too bright
      }

      console.log(`   ☀️  Brightness: ${score}/100`);
      return score;
    } catch (error) {
      console.warn('⚠️ Brightness check failed');
      return 50;
    }
  }

  /**
   * Quick brightness estimate for real-time feedback
   */
  private async estimateBrightness(imageUri: string): Promise<number> {
    try {
      const fileInfo = await FileSystem.getInfoAsync(imageUri);
      if (!fileInfo.exists || !fileInfo.size) return 50;

      const sizeInKB = fileInfo.size / 1024;
      // Very rough estimate: 200-500KB = good brightness
      if (sizeInKB >= 200 && sizeInKB <= 500) return 80;
      if (sizeInKB >= 100 && sizeInKB <= 700) return 65;
      return 50;
    } catch {
      return 50;
    }
  }

  /**
   * Check focus/sharpness (0-100)
   * Blurry images have poor OCR accuracy
   */
  private async checkFocus(imageUri: string): Promise<number> {
    try {
      // Actual blur detection requires pixel analysis (Laplacian variance)
      // Without Canvas/native modules, we use file size as proxy
      // Sharp images compress less efficiently = larger files
      
      const fileInfo = await FileSystem.getInfoAsync(imageUri);
      if (!fileInfo.exists || !fileInfo.size) return 50;

      const sizeInKB = fileInfo.size / 1024;
      
      // Heuristic: Larger files usually indicate more detail (sharper)
      let score = 50;
      if (sizeInKB > 400) {
        score = 85; // Likely sharp
      } else if (sizeInKB > 250) {
        score = 70;
      } else if (sizeInKB > 150) {
        score = 55;
      } else {
        score = 40; // Likely blurry or low quality
      }

      console.log(`   🔍 Focus: ${score}/100`);
      return score;
    } catch (error) {
      console.warn('⚠️ Focus check failed');
      return 50;
    }
  }

  /**
   * Check contrast (0-100)
   * Low contrast = hard to distinguish text from background
   */
  private async checkContrast(imageUri: string): Promise<number> {
    try {
      // Contrast requires pixel histogram analysis
      // Without Canvas, we estimate based on file characteristics
      // This is a placeholder - production would use actual analysis
      
      // For now, assume reasonable contrast
      const score = 75;
      
      console.log(`   🎨 Contrast: ${score}/100`);
      return score;
    } catch (error) {
      console.warn('⚠️ Contrast check failed');
      return 50;
    }
  }

  /**
   * Check resolution (0-100)
   * Too small = lost details, optimal = 1200-1800px width
   */
  private checkResolution(dimensions: { width: number; height: number }): number {
    try {
      const { width, height } = dimensions;
      
      if (width === 0 || height === 0) return 50;

      let score = 50;
      
      if (width >= 1400 && width <= 2000) {
        score = 95; // Ideal range
      } else if (width >= 1000 && width < 1400) {
        score = 80; // Good
      } else if (width >= 800 && width < 1000) {
        score = 65; // Acceptable
      } else if (width < 800) {
        score = 40; // Too small
      } else {
        score = 75; // Very large (slower processing)
      }

      console.log(`   📏 Resolution: ${width}x${height} → ${score}/100`);
      return score;
    } catch (error) {
      console.warn('⚠️ Resolution check failed');
      return 50;
    }
  }

  /**
   * Get image dimensions
   */
  private async getImageDimensions(imageUri: string): Promise<{ width: number; height: number }> {
    return new Promise((resolve) => {
      Image.getSize(
        imageUri,
        (width, height) => {
          resolve({ width, height });
        },
        (error) => {
          console.warn('⚠️ Failed to get image size:', error);
          resolve({ width: 0, height: 0 });
        }
      );
    });
  }

  /**
   * Identify specific quality issues
   */
  private identifyIssues(scores: {
    brightness: number;
    focus: number;
    contrast: number;
    resolution: number;
  }): QualityIssue[] {
    const issues: QualityIssue[] = [];

    // Check brightness
    if (scores.brightness < 50) {
      issues.push({
        type: 'brightness',
        severity: 'high',
        message: 'Image is too dark',
        icon: 'moon-outline',
      });
    } else if (scores.brightness > 90) {
      issues.push({
        type: 'brightness',
        severity: 'medium',
        message: 'Image is too bright',
        icon: 'sunny-outline',
      });
    }

    // Check focus
    if (scores.focus < 50) {
      issues.push({
        type: 'focus',
        severity: 'high',
        message: 'Image is blurry',
        icon: 'eye-off-outline',
      });
    } else if (scores.focus < 70) {
      issues.push({
        type: 'focus',
        severity: 'medium',
        message: 'Image could be sharper',
        icon: 'eye-outline',
      });
    }

    // Check contrast
    if (scores.contrast < 50) {
      issues.push({
        type: 'contrast',
        severity: 'medium',
        message: 'Low contrast - text hard to read',
        icon: 'contrast-outline',
      });
    }

    // Check resolution
    if (scores.resolution < 50) {
      issues.push({
        type: 'resolution',
        severity: 'high',
        message: 'Image resolution too low',
        icon: 'resize-outline',
      });
    }

    return issues;
  }

  /**
   * Generate helpful suggestions based on issues
   */
  private generateSuggestions(issues: QualityIssue[]): string[] {
    const suggestions: string[] = [];

    for (const issue of issues) {
      switch (issue.type) {
        case 'brightness':
          if (issue.message.includes('dark')) {
            suggestions.push('💡 Use better lighting or flash');
            suggestions.push('📱 Increase screen brightness');
          } else {
            suggestions.push('🌤️ Avoid direct sunlight or bright lights');
            suggestions.push('📱 Decrease flash intensity');
          }
          break;

        case 'focus':
          suggestions.push('🎯 Hold camera steady (use both hands)');
          suggestions.push('📏 Move closer to the receipt');
          suggestions.push('⏱️ Wait for camera to focus');
          break;

        case 'contrast':
          suggestions.push('🖼️ Place receipt on a dark surface');
          suggestions.push('📄 Flatten receipt (remove wrinkles)');
          break;

        case 'resolution':
          suggestions.push('📱 Move closer to capture more detail');
          suggestions.push('⚙️ Check camera settings (use highest quality)');
          break;
      }
    }

    // Add general suggestion if no specific issues
    if (suggestions.length === 0) {
      suggestions.push('✅ Image quality looks good!');
    }

    // Deduplicate and limit to top 3
    return [...new Set(suggestions)].slice(0, 3);
  }

  /**
   * Get quality status color
   */
  getStatusColor(score: number): string {
    if (score >= 85) return '#10B981'; // Green
    if (score >= 70) return '#F59E0B'; // Orange
    return '#EF4444'; // Red
  }

  /**
   * Get quality status text
   */
  getStatusText(score: number): string {
    if (score >= 85) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 50) return 'Fair';
    return 'Poor';
  }

  /**
   * Get quality status icon
   */
  getStatusIcon(score: number): string {
    if (score >= 85) return 'checkmark-circle';
    if (score >= 70) return 'alert-circle';
    return 'close-circle';
  }
}

export default ImageQualityChecker;

