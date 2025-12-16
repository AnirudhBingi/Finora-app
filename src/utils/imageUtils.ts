import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

/**
 * Utility functions for handling image operations safely
 */

export interface ImagePickerResult {
  uri: string;
  width: number;
  height: number;
  type?: string;
}

/**
 * Safely extract image URI from ImagePicker result
 */
export const extractImageUri = (result: ImagePicker.ImagePickerResult): string | null => {
  try {
    if (
      result.canceled ||
      !result.assets ||
      result.assets.length === 0 ||
      !result.assets[0] ||
      !result.assets[0].uri
    ) {
      return null;
    }
    
    return result.assets[0].uri;
  } catch (error) {
    console.error('Error extracting image URI:', error);
    return null;
  }
};

/**
 * Safely extract image data from ImagePicker result
 */
export const extractImageData = (result: ImagePicker.ImagePickerResult): ImagePickerResult | null => {
  try {
    if (
      result.canceled ||
      !result.assets ||
      result.assets.length === 0 ||
      !result.assets[0] ||
      !result.assets[0].uri
    ) {
      return null;
    }
    
    const asset = result.assets[0];
    return {
      uri: asset.uri,
      width: asset.width || 0,
      height: asset.height || 0,
      type: asset.type || 'image'
    };
  } catch (error) {
    console.error('Error extracting image data:', error);
    return null;
  }
};

/**
 * Validate image URI before processing
 */
export const validateImageUri = (uri: string | null): boolean => {
  if (!uri || typeof uri !== 'string') {
    return false;
  }
  
  // Check if URI is not empty and has valid format
  if (uri.trim().length === 0) {
    return false;
  }
  
  // Basic URI format validation
  const validUriPattern = /^(file:\/\/|content:\/\/|https?:\/\/|data:)/;
  return validUriPattern.test(uri);
};

/**
 * Safe image picker from library
 * Uses native camera/gallery - no forced cropping or aspect ratios
 * Like social media apps, users can use photos in their original aspect ratio
 * Automatically converts HEIC images to JPEG for compatibility
 */
export const safePickImageFromLibrary = async (
  options: ImagePicker.ImagePickerOptions = {}
): Promise<string | null> => {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false, // No forced cropping - use original photo
      quality: 0.9, // High quality but not max to save storage
      ...options
    });
    
    const uri = extractImageUri(result);
    if (!uri) {
      return null;
    }
    
    // Convert HEIC to JPEG if needed
    return await convertHeicToJpeg(uri);
  } catch (error) {
    console.error('Error picking image from library:', error);
    return null;
  }
};

/**
 * Convert HEIC/HEIF images to JPEG format
 * React Native Image component doesn't support HEIC format
 */
const convertHeicToJpeg = async (uri: string): Promise<string> => {
  try {
    const extension = getFileExtension(uri).toLowerCase();
    if (extension !== 'heic' && extension !== 'heif') {
      return uri; // Not a HEIC file, return as-is
    }

    // Convert HEIC to JPEG using ImageManipulator
    const manipulated = await ImageManipulator.manipulateAsync(
      uri,
      [], // No transformations, just convert format
      {
        compress: 0.9,
        format: ImageManipulator.SaveFormat.JPEG,
      }
    );

    return manipulated.uri;
  } catch (error) {
    console.error('Error converting HEIC to JPEG:', error);
    // Return original URI if conversion fails
    return uri;
  }
};

/**
 * Safe multiple image picker from library
 * Uses native gallery - no forced cropping or aspect ratios
 * Automatically converts HEIC images to JPEG for compatibility
 */
export const safePickMultipleImagesFromLibrary = async (
  options: ImagePicker.ImagePickerOptions = {}
): Promise<string[]> => {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      allowsEditing: false, // No forced cropping - use original photos
      quality: 0.9, // High quality but not max to save storage
      ...options
    });
    
    if (result.canceled || !result.assets || result.assets.length === 0) {
      return [];
    }
    
    // Filter valid URIs and convert HEIC images to JPEG
    const validAssets = result.assets.filter(asset => asset.uri && validateImageUri(asset.uri));
    
    // Convert HEIC images to JPEG
    const convertedUris = await Promise.all(
      validAssets.map(asset => convertHeicToJpeg(asset.uri))
    );
    
    return convertedUris;
  } catch (error) {
    console.error('Error picking multiple images from library:', error);
    return [];
  }
};

/**
 * Safe image picker from camera
 * Uses native phone camera directly - no custom camera UI or forced cropping
 * Like social media apps, users can take photos in their natural aspect ratio
 */
export const safePickImageFromCamera = async (
  options: ImagePicker.ImagePickerOptions = {}
): Promise<string | null> => {
  try {
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: false, // No forced cropping - use native camera directly
      quality: 0.9, // High quality but not max to save storage
      ...options
    });
    
    return extractImageUri(result);
  } catch (error) {
    console.error('Error picking image from camera:', error);
    return null;
  }
};

/**
 * Request media library permissions safely
 */
export const requestMediaLibraryPermissions = async (): Promise<boolean> => {
  try {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Error requesting media library permissions:', error);
    return false;
  }
};

/**
 * Request camera permissions safely
 */
export const requestCameraPermissions = async (): Promise<boolean> => {
  try {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Error requesting camera permissions:', error);
    return false;
  }
};

/**
 * Get image dimensions safely
 */
export const getImageDimensions = (uri: string): Promise<{ width: number; height: number } | null> => {
  return new Promise((resolve) => {
    try {
      if (!validateImageUri(uri)) {
        resolve(null);
        return;
      }
      
      // Use Image.getSize for React Native
      const { Image } = require('react-native');
      Image.getSize(
        uri,
        (width: number, height: number) => {
          resolve({ width, height });
        },
        (error: any) => {
          console.error('Error getting image dimensions:', error);
          resolve(null);
        }
      );
    } catch (error) {
      console.error('Error in getImageDimensions:', error);
      resolve(null);
    }
  });
};

/**
 * Check if image file exists and is accessible
 */
export const checkImageAccessibility = async (uri: string): Promise<boolean> => {
  try {
    if (!validateImageUri(uri)) {
      return false;
    }
    
    const dimensions = await getImageDimensions(uri);
    return dimensions !== null;
  } catch (error) {
    console.error('Error checking image accessibility:', error);
    return false;
  }
};

/**
 * Format file size in human readable format
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Get file extension from URI
 */
export const getFileExtension = (uri: string): string => {
  try {
    const parts = uri.split('.');
    return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
  } catch (error) {
    console.error('Error getting file extension:', error);
    return '';
  }
};

/**
 * Check if file extension is a valid image format
 */
export const isValidImageFormat = (uri: string): boolean => {
  const validFormats = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'];
  const extension = getFileExtension(uri);
  return validFormats.includes(extension);
};

/**
 * Check if image is HEIC/HEIF format
 */
export const isHeicFormat = (uri: string): boolean => {
  const extension = getFileExtension(uri).toLowerCase();
  return extension === 'heic' || extension === 'heif';
};

/**
 * Convert HEIC image to JPEG if needed (for display)
 * Use this as a fallback when images fail to load
 */
export const convertHeicForDisplay = async (uri: string): Promise<string | null> => {
  try {
    if (!isHeicFormat(uri)) {
      return uri; // Not HEIC, return as-is
    }

    // Convert HEIC to JPEG
    const converted = await convertHeicToJpeg(uri);
    return converted;
  } catch (error) {
    console.error('Error converting HEIC for display:', error);
    return null;
  }
};
