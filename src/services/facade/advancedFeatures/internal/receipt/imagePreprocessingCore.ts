import { ImageManipulator } from 'expo-image-manipulator';

interface PreprocessOptions {
  enhanceContrast?: boolean;
  adjustBrightness?: boolean;
  sharpen?: boolean;
  resize?: boolean;
  targetWidth?: number;
}

interface PreprocessResult {
  uri: string;
  processingTime: number;
}

class ImagePreprocessingService {
  private static instance: ImagePreprocessingService;

  static getInstance(): ImagePreprocessingService {
    if (!ImagePreprocessingService.instance) {
      ImagePreprocessingService.instance = new ImagePreprocessingService();
    }
    return ImagePreprocessingService.instance;
  }

  async preprocessImage(uri: string, options: PreprocessOptions): Promise<PreprocessResult> {
    const start = Date.now();
    let currentUri = uri;
    const manipulations: any[] = [];

    if (options.adjustBrightness) {
      manipulations.push({ brightness: 0.05 });
    }

    if (options.enhanceContrast) {
      manipulations.push({ contrast: 1.15 });
    }

    if (options.sharpen) {
      manipulations.push({ sharpen: 0.05 });
    }

    if (options.resize && options.targetWidth) {
      manipulations.push({
        resize: {
          width: options.targetWidth,
        },
      });
    }

    if (manipulations.length > 0) {
      const result = await ImageManipulator.manipulateAsync(uri, manipulations, {
        compress: 0.95,
        format: ImageManipulator.SaveFormat.JPEG,
      });
      currentUri = result.uri;
    }

    return {
      uri: currentUri,
      processingTime: Date.now() - start,
    };
  }
}

export default ImagePreprocessingService;

