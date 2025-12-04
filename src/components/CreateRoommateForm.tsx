import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';
import { UnifiedCommunityService } from '../services/UnifiedCommunityService';
import { RoommateSearch } from '../types';
import {
  useDraftManager,
  useImageManager,
  useFormValidation,
  useCharacterCount,
} from './forms/BaseFormHooks';
import {
  FormSection,
  FormInput,
  SelectionGrid,
  ImageGrid,
  FormActions,
  DraftStatus,
} from './forms/FormComponents';

interface CreateRoommateFormProps {
  onClose: () => void;
  onSuccess: (searchId: string) => void;
}

export default function CreateRoommateForm({ onClose, onSuccess }: CreateRoommateFormProps) {
  const { colors } = useTheme();
  const { currentUser } = useUserStore();
  
  // Safety check for colors
  if (!colors) {
    return (
      <View style={styles.container}>
        <Text>Loading theme...</Text>
      </View>
    );
  }
  const communityService = UnifiedCommunityService.getInstance();

  // Form data with draft management
  const initialData = {
    title: '',
    description: '',
    budgetMin: '',
    budgetMax: '',
    moveInDate: '',
    preferredCities: '',
    images: [] as string[],
  };

  const {
    data,
    hasUnsavedChanges,
    showDraftSaved,
    clearDraft,
    updateData,
    showDraftSavedMessage,
  } = useDraftManager('roommate_search_draft', initialData, [
    initialData.title,
    initialData.description,
    initialData.budgetMin,
    initialData.budgetMax,
    initialData.moveInDate,
    initialData.preferredCities,
    initialData.images,
  ]);

  // Image management
  const { images, pickImages, removeImage } = useImageManager(5);

  // Form validation
  const { validateRequired, validateLength, validateNumber } = useFormValidation();

  // Character counts
  const titleCount = useCharacterCount(100);
  const descriptionCount = useCharacterCount(500);

  // UI state
  const [loading, setLoading] = useState(false);

  // Update data when images change
  React.useEffect(() => {
    updateData({ images });
  }, [images]);

  // Update character counts
  React.useEffect(() => {
    titleCount.updateCount(data.title);
  }, [data.title]);

  React.useEffect(() => {
    descriptionCount.updateCount(data.description);
  }, [data.description]);


  const validateForm = (): boolean => {
    if (!validateRequired(data.title, 'a title for your search')) return false;
    if (!validateLength(data.title, 'Title', 10, 100)) return false;
    if (!validateRequired(data.description, 'a description for your search')) return false;
    if (!validateLength(data.description, 'Description', 50, 500)) return false;
    if (!validateRequired(data.budgetMin, 'a minimum budget')) return false;
    if (!validateNumber(data.budgetMin, 'Minimum Budget')) return false;
    if (!validateRequired(data.budgetMax, 'a maximum budget')) return false;
    if (!validateNumber(data.budgetMax, 'Maximum Budget')) return false;
    if (Number(data.budgetMin) >= Number(data.budgetMax)) {
      Alert.alert('Invalid Budget', 'Maximum budget must be greater than minimum budget');
      return false;
    }
    if (data.images.length > 5) {
      Alert.alert('Too Many Images', 'You can upload up to 5 images');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    if (!currentUser) {
      Alert.alert('Error', 'You must be logged in to create a roommate search.');
      return;
    }

    setLoading(true);
    try {
      const searchData: Omit<RoommateSearch, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: currentUser.id,
        userName: currentUser.name || 'Anonymous',
        userReliabilityScore: 0, // Default value
        title: data.title.trim(),
        description: data.description.trim(),
        budget: {
          min: Number(data.budgetMin),
          max: Number(data.budgetMax),
          currency: 'USD',
        },
        moveInDate: data.moveInDate ? new Date(data.moveInDate) : new Date(),
        preferredCities: data.preferredCities.split(',').map(city => city.trim()).filter(Boolean),
        maxDistance: 50, // Default 50km radius
        lifestyleTags: [],
        petFriendly: false,
        smokingAllowed: false,
        roommateCount: 1,
        leaseTerm: 'monthly' as const,
        status: 'active' as const,
      };

      const searchId = await communityService.createRoommateSearch(searchData);
      
      // Clear draft on success
      await clearDraft();
      
      Alert.alert('Success!', 'Roommate search created successfully.', [
        { text: 'OK', onPress: () => onSuccess(searchId) }
      ]);
    } catch (error) {
      console.error('Failed to create roommate search:', error);
      Alert.alert('Error', 'Failed to create roommate search. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClearDraft = async () => {
    Alert.alert(
      'Clear Draft',
      'Are you sure you want to clear your draft? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Clear', 
          style: 'destructive',
          onPress: async () => {
            await clearDraft();
            Alert.alert('Draft Cleared', 'Your draft has been cleared.');
          }
        }
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Create Roommate Search
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Find your perfect roommate
          </Text>
        </View>

        <DraftStatus
          hasUnsavedChanges={hasUnsavedChanges}
        />

        <FormSection title="Search Details" subtitle="Tell others what you're looking for">
          <FormInput
            label="Title"
            value={data.title}
            onChangeText={(text) => updateData({ title: text })}
            placeholder="e.g., Looking for Clean Roommate in Downtown"
            maxLength={100}
            characterCount={{ current: titleCount.count, max: titleCount.maxLength }}
          />

          <FormInput
            label="Description"
            value={data.description}
            onChangeText={(text) => updateData({ description: text })}
            placeholder="Describe your ideal roommate, lifestyle, and what you're looking for..."
            multiline
            numberOfLines={4}
            maxLength={500}
            characterCount={{ current: descriptionCount.count, max: descriptionCount.maxLength }}
          />
        </FormSection>

        <FormSection title="Budget & Location" subtitle="Set your budget range and preferred cities">
          <FormInput
            label="Minimum Budget (Monthly)"
            value={data.budgetMin}
            onChangeText={(text) => updateData({ budgetMin: text })}
            placeholder="0.00"
            keyboardType="numeric"
          />

          <FormInput
            label="Maximum Budget (Monthly)"
            value={data.budgetMax}
            onChangeText={(text) => updateData({ budgetMax: text })}
            placeholder="0.00"
            keyboardType="numeric"
          />

          <FormInput
            label="Preferred Cities"
            value={data.preferredCities}
            onChangeText={(text) => updateData({ preferredCities: text })}
            placeholder="San Francisco, Oakland, Berkeley"
          />

          <FormInput
            label="Move-in Date (Optional)"
            value={data.moveInDate}
            onChangeText={(text) => updateData({ moveInDate: text })}
            placeholder="e.g., September 1st, 2024"
          />
        </FormSection>


        <FormSection title="Photos" subtitle="Add photos of yourself or your current space">
          <ImageGrid
            images={data.images}
            onAddImages={pickImages}
            onRemoveImage={removeImage}
            maxImages={5}
            addButtonText="Add Photos"
          />
        </FormSection>

        <FormActions
          onCancel={onClose}
          onSubmit={handleSubmit}
          loading={loading}
          submitText="Create Search"
          cancelText="Cancel"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 16,
    marginTop: 4,
  },
});
