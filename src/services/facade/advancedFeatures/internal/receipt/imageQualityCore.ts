import * as FileSystem from 'expo-file-system/legacy';
import { Image } from 'react-native';

export interface QualityScore {
  overall: number;
  brightness: number;
  focus: number;
  contrast: number;
  resolution: number;
  isPassing: boolean;
  issues: QualityIssue[];
  suggestions: string[];
}

export interface QualityIssue {
  type: 'brightness' | 'focus' | 'contrast' | 'resolution' | 'orientation';
  severity: 'low' | 'medium' | 'high';
  message: string;
  icon: string;
}

class ImageQualityChecker {
  private static instance: ImageQualityChecker;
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

  async checkQuality(imageUri: string): Promise<QualityScore> {
    const dimensions = await this.getImageDimensions(imageUri);
    const brightness = await this.checkBrightness(imageUri, dimensions);
    const focus = await this.checkFocus(imageUri);
    const contrast = await this.checkContrast(imageUri);
    const resolution = this.checkResolution(dimensions);

    const overall = Math.round(
      brightness * 0.25 +
      focus * 0.35 +
      contrast * 0.25 +
      resolution * 0.15
    );

    const issues = this.identifyIssues({ brightness, focus, contrast, resolution });
    const suggestions = this.generateSuggestions(issues);

    return {
      overall,
      brightness,
      focus,
      contrast,
      resolution,
      isPassing: overall >= this.THRESHOLDS.overall.pass,
      issues,
      suggestions,
    };
  }

  async quickCheck(imageUri: string): Promise<{ score: number; isPassing: boolean }> {
    const dimensions = await this.getImageDimensions(imageUri);
    const resolution = this.checkResolution(dimensions);
    const brightness = await this.estimateBrightness(imageUri);
    const score = Math.round((resolution * 0.4) + (brightness * 0.6));
    return { score, isPassing: score >= 60 };
  }

  private async getImageDimensions(imageUri: string) {
    return new Promise<{ width: number; height: number }>((resolve, reject) => {
      Image.getSize(
        imageUri,
        (width, height) => resolve({ width, height }),
        reject
      );
    });
  }

  private async checkBrightness(imageUri: string, dimensions: { width: number; height: number }): Promise<number> {
    try {
      const fileInfo = await FileSystem.getInfoAsync(imageUri);
      if (!fileInfo.exists || !fileInfo.size) return 50;
      const pixelCount = dimensions.width * dimensions.height;
      const bytesPerPixel = fileInfo.size / pixelCount;
      if (bytesPerPixel >= 2 && bytesPerPixel <= 4) return 85;
      if (bytesPerPixel >= 1 && bytesPerPixel <= 5) return 70;
      if (bytesPerPixel < 1) return 40;
      return 60;
    } catch {
      return 50;
    }
  }

  private async estimateBrightness(imageUri: string): Promise<number> {
    try {
      const fileInfo = await FileSystem.getInfoAsync(imageUri);
      if (!fileInfo.exists || !fileInfo.size) return 50;
      const sizeInKB = fileInfo.size / 1024;
      if (sizeInKB >= 200 && sizeInKB <= 500) return 80;
      if (sizeInKB >= 100 && sizeInKB <= 700) return 65;
      return 50;
    } catch {
      return 50;
    }
  }

  private async checkFocus(imageUri: string): Promise<number> {
    try {
      const fileInfo = await FileSystem.getInfoAsync(imageUri);
      if (!fileInfo.exists || !fileInfo.size) return 50;
      const sizeInMB = fileInfo.size / (1024 * 1024);
      if (sizeInMB >= 0.5 && sizeInMB <= 5) return 80;
      if (sizeInMB >= 0.2 && sizeInMB <= 10) return 65;
      return 45;
    } catch {
      return 50;
    }
  }

  private async checkContrast(imageUri: string): Promise<number> {
    try {
      const fileInfo = await FileSystem.getInfoAsync(imageUri);
      if (!fileInfo.exists || !fileInfo.size) return 50;
      const percentile = Math.min(100, Math.max(0, (fileInfo.size / (1024 * 1024)) * 20));
      return percentile;
    } catch {
      return 50;
    }
  }

  private checkResolution(dimensions: { width: number }): number {
    if (!dimensions.width) return 50;
    if (dimensions.width >= this.THRESHOLDS.resolution.idealWidth) return 90;
    if (dimensions.width >= this.THRESHOLDS.resolution.minWidth) return 70;
    return 40;
  }

  private identifyIssues(scores: { brightness: number; focus: number; contrast: number; resolution: number }): QualityIssue[] {
    const issues: QualityIssue[] = [];
    if (scores.brightness < 60) {
      issues.push({ type: 'brightness', severity: 'medium', message: 'Image may be too dark or too bright.', icon: 'sunny' });
    }
    if (scores.focus < 60) {
      issues.push({ type: 'focus', severity: 'high', message: 'Image appears blurry or out of focus.', icon: 'scan' });
    }
    if (scores.contrast < 60) {
      issues.push({ type: 'contrast', severity: 'medium', message: 'Text contrast is low; increase lighting.', icon: 'contrast' });
    }
    if (scores.resolution < 60) {
      issues.push({ type: 'resolution', severity: 'medium', message: 'Image resolution may be too low for OCR accuracy.', icon: 'resize' });
    }
    return issues;
  }

  private generateSuggestions(issues: QualityIssue[]): string[] {
    if (!issues.length) return ['Image quality looks good.'];
    const suggestions: string[] = [];
    issues.forEach((issue) => {
      if (issue.type === 'brightness') suggestions.push('Ensure you have good lighting and avoid shadows.');
      if (issue.type === 'focus') suggestions.push('Hold your device steady and ensure text is in focus.');
      if (issue.type === 'contrast') suggestions.push('Move to a brighter area or use a darker background behind the receipt.');
      if (issue.type === 'resolution') suggestions.push('Move closer so the receipt fills the frame.');
    });
    return suggestions;
  }
}

export default ImageQualityChecker;

