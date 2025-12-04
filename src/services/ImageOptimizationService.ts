import { Image, Dimensions } from 'react-native';
import { getDownloadURL, ref, uploadBytes, getMetadata } from 'firebase/storage';
import { storage } from './firebase';

export interface ImageOptimizationOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0.1 to 1.0
  format?: 'jpeg' | 'png' | 'webp';
  generateThumbnail?: boolean;
  thumbnailSize?: number;
}

export interface OptimizedImage {
  originalUrl: string;
  optimizedUrl: string;
  thumbnailUrl?: string;
  width: number;
  height: number;
  size: number; // in bytes
  format: string;
}

export interface ImageCache {
  [key: string]: OptimizedImage;
}

class ImageOptimizationService {
  private static instance: ImageOptimizationService;
  private cache: ImageCache = {};
  private loadingPromises: { [key: string]: Promise<OptimizedImage> } = {};

  public static getInstance(): ImageOptimizationService {
    if (!ImageOptimizationService.instance) {
      ImageOptimizationService.instance = new ImageOptimizationService();
    }
    return ImageOptimizationService.instance;
  }

  /**
   * Optimize image with given options
   */
  async optimizeImage(
    imageUrl: string,
    options: ImageOptimizationOptions = {}
  ): Promise<OptimizedImage> {
    try {
      // Check cache first
      const cacheKey = this.generateCacheKey(imageUrl, options);
      if (this.cache[cacheKey]) {
        return this.cache[cacheKey];
      }

      // Check if already loading
      if (this.loadingPromises[cacheKey]) {
        return this.loadingPromises[cacheKey];
      }

      // Start optimization
      const promise = this.performOptimization(imageUrl, options);
      this.loadingPromises[cacheKey] = promise;

      const result = await promise;
      this.cache[cacheKey] = result;
      delete this.loadingPromises[cacheKey];

      return result;
    } catch (error) {
      console.error('Error optimizing image:', error);
      throw error;
    }
  }

  /**
   * Get optimized image for display
   */
  async getOptimizedImage(
    imageUrl: string,
    targetWidth?: number,
    targetHeight?: number
  ): Promise<OptimizedImage> {
    const screenWidth = Dimensions.get('window').width;
    const maxWidth = targetWidth || screenWidth;
    const maxHeight = targetHeight || screenWidth * 0.75; // 4:3 aspect ratio

    return this.optimizeImage(imageUrl, {
      maxWidth,
      maxHeight,
      quality: 0.8,
      format: 'jpeg',
      generateThumbnail: true,
      thumbnailSize: 150
    });
  }

  /**
   * Get thumbnail for image
   */
  async getThumbnail(imageUrl: string, size: number = 150): Promise<OptimizedImage> {
    return this.optimizeImage(imageUrl, {
      maxWidth: size,
      maxHeight: size,
      quality: 0.6,
      format: 'jpeg',
      generateThumbnail: false
    });
  }

  /**
   * Preload images for better performance
   */
  async preloadImages(imageUrls: string[]): Promise<OptimizedImage[]> {
    const promises = imageUrls.map(url => this.getOptimizedImage(url));
    return Promise.all(promises);
  }

  /**
   * Clear image cache
   */
  clearCache(): void {
    this.cache = {};
    this.loadingPromises = {};
  }

  /**
   * Get cache size in MB
   */
  getCacheSize(): number {
    let totalSize = 0;
    Object.values(this.cache).forEach(image => {
      totalSize += image.size;
    });
    return totalSize / (1024 * 1024); // Convert to MB
  }

  /**
   * Perform actual image optimization
   */
  private async performOptimization(
    imageUrl: string,
    options: ImageOptimizationOptions
  ): Promise<OptimizedImage> {
    try {
      // Get image dimensions
      const dimensions = await this.getImageDimensions(imageUrl);
      
      // Calculate optimized dimensions
      const optimizedDimensions = this.calculateOptimizedDimensions(
        dimensions.width,
        dimensions.height,
        options.maxWidth,
        options.maxHeight
      );

      // For now, return the original image with calculated dimensions
      // In a real implementation, you would use a library like react-native-image-resizer
      // or implement server-side image processing
      const optimizedImage: OptimizedImage = {
        originalUrl: imageUrl,
        optimizedUrl: imageUrl, // TODO: Implement actual optimization
        width: optimizedDimensions.width,
        height: optimizedDimensions.height,
        size: 0, // TODO: Calculate actual size
        format: options.format || 'jpeg'
      };

      // Generate thumbnail if requested
      if (options.generateThumbnail) {
        const thumbnailSize = options.thumbnailSize || 150;
        const thumbnailDimensions = this.calculateOptimizedDimensions(
          dimensions.width,
          dimensions.height,
          thumbnailSize,
          thumbnailSize
        );
        
        optimizedImage.thumbnailUrl = imageUrl; // TODO: Generate actual thumbnail
      }

      return optimizedImage;
    } catch (error) {
      console.error('Error in image optimization:', error);
      throw error;
    }
  }

  /**
   * Get image dimensions
   */
  private getImageDimensions(imageUrl: string): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      Image.getSize(
        imageUrl,
        (width, height) => resolve({ width, height }),
        (error) => reject(error)
      );
    });
  }

  /**
   * Calculate optimized dimensions maintaining aspect ratio
   */
  private calculateOptimizedDimensions(
    originalWidth: number,
    originalHeight: number,
    maxWidth?: number,
    maxHeight?: number
  ): { width: number; height: number } {
    if (!maxWidth && !maxHeight) {
      return { width: originalWidth, height: originalHeight };
    }

    const aspectRatio = originalWidth / originalHeight;
    let newWidth = originalWidth;
    let newHeight = originalHeight;

    if (maxWidth && maxHeight) {
      // Scale to fit within both constraints
      const widthRatio = maxWidth / originalWidth;
      const heightRatio = maxHeight / originalHeight;
      const scale = Math.min(widthRatio, heightRatio);
      
      newWidth = originalWidth * scale;
      newHeight = originalHeight * scale;
    } else if (maxWidth) {
      // Scale by width
      newWidth = Math.min(originalWidth, maxWidth);
      newHeight = newWidth / aspectRatio;
    } else if (maxHeight) {
      // Scale by height
      newHeight = Math.min(originalHeight, maxHeight);
      newWidth = newHeight * aspectRatio;
    }

    return {
      width: Math.round(newWidth),
      height: Math.round(newHeight)
    };
  }

  /**
   * Generate cache key for image and options
   */
  private generateCacheKey(imageUrl: string, options: ImageOptimizationOptions): string {
    const optionsString = JSON.stringify(options);
    return `${imageUrl}_${optionsString}`;
  }

  /**
   * Upload and optimize image to Firebase Storage
   */
  async uploadAndOptimizeImage(
    imageUri: string,
    path: string,
    options: ImageOptimizationOptions = {}
  ): Promise<OptimizedImage> {
    try {
      // TODO: Implement actual image upload and optimization
      // This would involve:
      // 1. Resize/compress the image
      // 2. Upload to Firebase Storage
      // 3. Get download URL
      // 4. Return optimized image data
      
      const storageRef = ref(storage, path);
      // const uploadResult = await uploadBytes(storageRef, imageBlob);
      // const downloadUrl = await getDownloadURL(uploadResult.ref);
      
      // For now, return mock data
      return {
        originalUrl: imageUri,
        optimizedUrl: imageUri,
        width: 800,
        height: 600,
        size: 1024000, // 1MB
        format: 'jpeg'
      };
    } catch (error) {
      console.error('Error uploading and optimizing image:', error);
      throw error;
    }
  }

  /**
   * Get image metadata
   */
  async getImageMetadata(imageUrl: string): Promise<{
    width: number;
    height: number;
    size: number;
    format: string;
  }> {
    try {
      const dimensions = await this.getImageDimensions(imageUrl);
      
      // TODO: Get actual file size and format
      return {
        width: dimensions.width,
        height: dimensions.height,
        size: 0, // TODO: Implement actual size calculation
        format: 'jpeg' // TODO: Implement actual format detection
      };
    } catch (error) {
      console.error('Error getting image metadata:', error);
      throw error;
    }
  }

  /**
   * Batch optimize multiple images
   */
  async batchOptimizeImages(
    imageUrls: string[],
    options: ImageOptimizationOptions = {}
  ): Promise<OptimizedImage[]> {
    const promises = imageUrls.map(url => this.optimizeImage(url, options));
    return Promise.all(promises);
  }
}

export default ImageOptimizationService;
