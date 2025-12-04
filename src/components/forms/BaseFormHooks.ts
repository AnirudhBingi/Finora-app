import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { 
  safePickImageFromLibrary, 
  safePickMultipleImagesFromLibrary,
  requestMediaLibraryPermissions,
  validateImageUri 
} from "../../utils/imageUtils";
import { Alert } from 'react-native';

// Generic draft management hook
export const useDraftManager = <T extends Record<string, any>>(
  storageKey: string,
  initialData: T,
  dependencies: any[]
) => {
  const [data, setData] = useState<T>(initialData);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showDraftSaved, setShowDraftSaved] = useState(false);

  // Auto-save draft every 5 seconds when data changes
  useEffect(() => {
    if (hasUnsavedChanges) {
      const timer = setTimeout(() => {
        saveDraft();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [hasUnsavedChanges, saveDraft]);

  // Load draft on mount
  useEffect(() => {
    loadDraft();
  }, []);

  const saveDraft = useCallback(async () => {
    try {
      const draft = { ...data, timestamp: Date.now() };
      await AsyncStorage.setItem(storageKey, JSON.stringify(draft));
      setHasUnsavedChanges(false);
    } catch (error) {
      console.error('Failed to save draft:', error);
    }
  }, [data, storageKey]);

  const loadDraft = useCallback(async () => {
    try {
      const draft = await AsyncStorage.getItem(storageKey);
      if (draft) {
        const parsedDraft = JSON.parse(draft);
        // Only load draft if it's less than 24 hours old
        if (Date.now() - parsedDraft.timestamp < 24 * 60 * 60 * 1000) {
          setData(parsedDraft);
          setHasUnsavedChanges(true);
        }
      }
    } catch (error) {
      console.error('Failed to load draft:', error);
    }
  }, [storageKey]);

  const clearDraft = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(storageKey);
      setData(initialData);
      setHasUnsavedChanges(false);
    } catch (error) {
      console.error('Failed to clear draft:', error);
    }
  }, [storageKey, initialData]);

  const updateData = useCallback((updates: Partial<T>) => {
    setData(prev => ({ ...prev, ...updates }));
    setHasUnsavedChanges(true);
  });

  const showDraftSavedMessage = useCallback(() => {
    setShowDraftSaved(true);
    setTimeout(() => setShowDraftSaved(false), 2000);
  }, []);

  return {
    data,
    setData,
    hasUnsavedChanges,
    showDraftSaved,
    saveDraft,
    loadDraft,
    clearDraft,
    updateData,
    showDraftSavedMessage,
  };
};

// Image management hook
export const useImageManager = (maxImages: number = 5) => {
  const [images, setImages] = useState<string[]>([]);

  const pickImages = useCallback(async () => {
    try {
      const hasPermission = await requestMediaLibraryPermissions();
      
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Please allow access to your photo library.');
        return;
      }

      const newImages = await safePickMultipleImagesFromLibrary({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        aspect: [4, 3],
      });

      if (newImages.length > 0) {
        if (images.length + newImages.length > maxImages) {
          Alert.alert('Too Many Images', `You can only upload up to ${maxImages} images.`);
          return;
        }
        setImages([...images, ...newImages]);
      }
    } catch (error) {
      console.error('Error picking images:', error);
      Alert.alert('Error', 'Failed to pick images. Please try again.');
    }
  }, [images, maxImages]);

  const removeImage = useCallback((index: number) => {
    setImages(images.filter((_, i) => i !== index));
  }, [images]);

  const clearImages = useCallback(() => {
    setImages([]);
  }, []);

  return {
    images,
    setImages,
    pickImages,
    removeImage,
    clearImages,
  };
};

// Form validation hook
export const useFormValidation = () => {
  const validateRequired = useCallback((value: string, fieldName: string): boolean => {
    if (!value.trim()) {
      Alert.alert('Error', `Please enter ${fieldName}.`);
      return false;
    }
    return true;
  }, []);

  const validateLength = useCallback((value: string, fieldName: string, min: number, max: number): boolean => {
    if (value.length < min) {
      Alert.alert('Error', `${fieldName} must be at least ${min} characters long.`);
      return false;
    }
    if (value.length > max) {
      Alert.alert('Error', `${fieldName} must be no more than ${max} characters long.`);
      return false;
    }
    return true;
  }, []);

  const validateNumber = useCallback((value: string, fieldName: string, min: number = 0): boolean => {
    const num = Number(value);
    if (isNaN(num) || num < min) {
      Alert.alert('Error', `Please enter a valid ${fieldName}.`);
      return false;
    }
    return true;
  }, []);

  const validateRange = useCallback((min: number, max: number, fieldName: string): boolean => {
    if (min >= max) {
      Alert.alert('Error', `Maximum ${fieldName} must be greater than minimum ${fieldName}.`);
      return false;
    }
    return true;
  }, []);

  return {
    validateRequired,
    validateLength,
    validateNumber,
    validateRange,
  };
};

// Character count hook
export const useCharacterCount = (text: string, maxLength: number) => {
  const count = text.length;
  const isOverLimit = count > maxLength;
  const isNearLimit = count > maxLength * 0.8;

  return {
    count,
    isOverLimit,
    isNearLimit,
    maxLength,
  };
};
