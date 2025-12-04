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
import { RoomListing } from '../types';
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

interface CreateRoomFormProps {
  onClose: () => void;
  onSuccess: (roomId: string) => void;
}

export default function CreateRoomForm({ onClose, onSuccess }: CreateRoomFormProps) {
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
    rent: '',
    deposit: '',
    utilities: '',
    location: '',
    roomType: 'private' as 'private' | 'shared',
    images: [] as string[],
  };

  const {
    data,
    hasUnsavedChanges,
    showDraftSaved,
    clearDraft,
    updateData,
    showDraftSavedMessage,
  } = useDraftManager('room_listing_draft', initialData, [
    initialData.title,
    initialData.description,
    initialData.rent,
    initialData.deposit,
    initialData.utilities,
    initialData.location,
    initialData.roomType,
    initialData.images,
  ]);

  // Image management
  const { images, pickImages, removeImage } = useImageManager(10);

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

  const roomTypes = [
    { id: 'private', label: 'Private Room', icon: 'person', color: '#10B981' },
    { id: 'shared', label: 'Shared Room', icon: 'people', color: '#3B82F6' },
  ];

  const validateForm = (): boolean => {
    if (!validateRequired(data.title, 'a title for your room')) return false;
    if (!validateLength(data.title, 'Title', 10, 100)) return false;
    if (!validateRequired(data.description, 'a description for your room')) return false;
    if (!validateLength(data.description, 'Description', 50, 500)) return false;
    if (!validateRequired(data.rent, 'a rent amount')) return false;
    if (!validateNumber(data.rent, 'Rent')) return false;
    if (Number(data.rent) <= 0) {
      Alert.alert('Invalid Rent', 'Rent must be greater than 0');
      return false;
    }
    if (data.images.length > 10) {
      Alert.alert('Too Many Images', 'You can upload up to 10 images');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    if (!currentUser) {
      Alert.alert('Error', 'You must be logged in to create a room listing.');
      return;
    }

    setLoading(true);
    try {
      const roomData: Omit<RoomListing, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: currentUser.id,
        userName: currentUser.name || 'Anonymous',
        userReliabilityScore: 0, // Default value
        title: data.title.trim(),
        description: data.description.trim(),
        rent: Number(data.rent),
        currency: 'USD', // Default currency
        deposit: data.deposit ? Number(data.deposit) : 0,
        utilities: data.utilities ? Number(data.utilities) : 0,
        address: data.location.trim(),
        city: data.location.trim().split(',')[0] || 'Unknown',
        state: data.location.trim().split(',')[1] || 'Unknown',
        zipCode: '00000', // Default zip code
        roomType: data.roomType,
        furnished: false, // Default to unfurnished
        availableFrom: new Date(),
        leaseTerm: 'monthly' as const,
        photos: data.images,
        lifestyleTags: [],
        petFriendly: false,
        smokingAllowed: false,
        availableForViewing: true,
        status: 'active' as const,
        escrowEnabled: false,
      };

      const roomId = await communityService.createRoomListing(roomData);
      
      // Clear draft on success
      await clearDraft();
      
      Alert.alert('Success!', 'Room listing created successfully.', [
        { text: 'OK', onPress: () => onSuccess(roomId) }
      ]);
    } catch (error) {
      console.error('Failed to create room listing:', error);
      Alert.alert('Error', 'Failed to create room listing. Please try again.');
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
            Create Room Listing
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Find roommates for your space
          </Text>
        </View>

        <DraftStatus
          hasUnsavedChanges={hasUnsavedChanges}
        />

        <FormSection title="Room Details" subtitle="Basic information about your room">
          <FormInput
            label="Title"
            value={data.title}
            onChangeText={(text) => updateData({ title: text })}
            placeholder="e.g., Cozy Private Room in Downtown"
            maxLength={100}
            characterCount={{ current: titleCount.count, max: titleCount.maxLength }}
          />

          <FormInput
            label="Description"
            value={data.description}
            onChangeText={(text) => updateData({ description: text })}
            placeholder="Describe your room, amenities, and what you're looking for..."
            multiline
            numberOfLines={4}
            maxLength={500}
            characterCount={{ current: descriptionCount.count, max: descriptionCount.maxLength }}
          />

          <FormInput
            label="Rent (Monthly)"
            value={data.rent}
            onChangeText={(text) => updateData({ rent: text })}
            placeholder="0.00"
            keyboardType="numeric"
          />

          <FormInput
            label="Deposit (Optional)"
            value={data.deposit}
            onChangeText={(text) => updateData({ deposit: text })}
            placeholder="0.00"
            keyboardType="numeric"
          />

          <FormInput
            label="Utilities (Monthly, Optional)"
            value={data.utilities}
            onChangeText={(text) => updateData({ utilities: text })}
            placeholder="0.00"
            keyboardType="numeric"
          />

          <FormInput
            label="Location"
            value={data.location}
            onChangeText={(text) => updateData({ location: text })}
            placeholder="City, State (e.g., San Francisco, CA)"
          />
        </FormSection>

        <FormSection title="Room Type" subtitle="What kind of room are you offering?">
          <SelectionGrid
            options={roomTypes}
            selectedValue={data.roomType}
            onSelect={(roomType) => updateData({ roomType: roomType as 'private' | 'shared' })}
            columns={2}
          />
        </FormSection>

        <FormSection title="Photos" subtitle="Add up to 10 photos of your room">
          <ImageGrid
            images={data.images}
            onAddImages={pickImages}
            onRemoveImage={removeImage}
            maxImages={10}
            addButtonText="Add Photos"
          />
        </FormSection>

        <FormActions
          onCancel={onClose}
          onSubmit={handleSubmit}
          loading={loading}
          submitText="Create Listing"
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
