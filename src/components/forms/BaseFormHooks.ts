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
import { devConsole } from '../../utils/consoleCleanup';
import { draftsService, type DraftType } from '../../services/draftsService';

// Generic draft management hook with Instagram-style multiple drafts support
export const useDraftManager = <T extends Record<string, any>>(
  draftType: DraftType,
  initialData: T,
  dependencies: any[],
  existingDraftId?: string // If provided, loads/updates this specific draft
) => {
  const [data, setData] = useState<T>(initialData);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showDraftSaved, setShowDraftSaved] = useState(false);
  const [currentDraftId, setCurrentDraftId] = useState<string | undefined>(existingDraftId);
  const [draftCount, setDraftCount] = useState(0);

  // Load draft count
  useEffect(() => {
    draftsService.getDraftCount(draftType).then(setDraftCount);
  }, [draftType]);

  const saveDraft = useCallback(async () => {
    try {
      const savedId = await draftsService.saveDraft(draftType, data, currentDraftId);
      setCurrentDraftId(savedId);
      setHasUnsavedChanges(false);
      setShowDraftSaved(true);
      setTimeout(() => setShowDraftSaved(false), 2000);
      
      // Update draft count
      const count = await draftsService.getDraftCount(draftType);
      setDraftCount(count);
    } catch (error) {
      devConsole.error('Failed to save draft:', error);
    }
  }, [data, draftType, currentDraftId]);

  const loadDraft = useCallback(async (draftId: string) => {
    try {
      const draft = await draftsService.getDraft<T>(draftId);
      if (draft) {
        setData(draft.data);
        setCurrentDraftId(draft.id);
        setHasUnsavedChanges(true);
      }
    } catch (error) {
      devConsole.error('Failed to load draft:', error);
    }
  }, []);

  const loadLatestDraft = useCallback(async () => {
    try {
      const drafts = await draftsService.getAllDrafts(draftType);
      if (drafts.length > 0) {
        const latest = drafts[0];
        setData(latest.data as T);
        setCurrentDraftId(latest.id);
        setHasUnsavedChanges(true);
      }
    } catch (error) {
      devConsole.error('Failed to load latest draft:', error);
    }
  }, [draftType]);

  // Auto-save draft every 5 seconds when data changes
  useEffect(() => {
    if (hasUnsavedChanges) {
      const timer = setTimeout(() => {
        saveDraft();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [hasUnsavedChanges, saveDraft]);

  // Load draft on mount (if draftId provided or auto-load latest)
  useEffect(() => {
    if (existingDraftId) {
      loadDraft(existingDraftId);
    } else {
      // Auto-load most recent draft of this type
      loadLatestDraft();
    }
  }, [existingDraftId, loadDraft, loadLatestDraft]);

  const clearDraft = useCallback(async () => {
    try {
      if (currentDraftId) {
        await draftsService.deleteDraft(currentDraftId);
      }
      setData(initialData);
      setHasUnsavedChanges(false);
      setCurrentDraftId(undefined);
      
      // Update draft count
      const count = await draftsService.getDraftCount(draftType);
      setDraftCount(count);
    } catch (error) {
      devConsole.error('Failed to clear draft:', error);
    }
  }, [currentDraftId, initialData, draftType]);

  const updateData = useCallback((updates: Partial<T>) => {
    setData(prev => ({ ...prev, ...updates }));
    setHasUnsavedChanges(true);
  }, []);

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
    currentDraftId,
    draftCount,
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
        mediaTypes: ['images'],
        // No forced editing or aspect ratio - use original photos like social media apps
      });

      if (newImages.length > 0) {
        if (images.length + newImages.length > maxImages) {
          Alert.alert('Too Many Images', `You can only upload up to ${maxImages} images.`);
          return;
        }
        setImages([...images, ...newImages]);
      }
    } catch (error) {
      devConsole.error('Error picking images:', error);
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

