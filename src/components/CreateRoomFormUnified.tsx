import React from 'react';
import { Alert } from 'react-native';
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
import UnifiedFormLayout from './forms/UnifiedFormLayout';
import UnifiedFormSection from './forms/UnifiedFormSection';
import UnifiedFormInput from './forms/UnifiedFormInput';
import UnifiedSelectionGrid from './forms/UnifiedSelectionGrid';
import UnifiedImageGrid from './forms/UnifiedImageGrid';
import UnifiedToggle from './forms/UnifiedToggle';

interface CreateRoomFormUnifiedProps {
  onClose: () => void;
  onSuccess: (roomId: string) => void;
}

export default function CreateRoomFormUnified({ onClose, onSuccess }: CreateRoomFormUnifiedProps) {
  const { colors } = useTheme();
  const { currentUser } = useUserStore();
  
  // Safety check for colors
  if (!colors) {
    return null;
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
    furnished: false,
    images: [] as string[],
  };

  const {
    data,
    hasUnsavedChanges,
    updateData,
    clearDraft,
  } = useDraftManager('room_listing_draft', initialData, []);

  // Image management
  const { images, pickImages, removeImage } = useImageManager(10);

  // Form validation
  const { validateRequired, validateLength, validateNumber } = useFormValidation();

  // Character counting
  const titleCount = useCharacterCount(data.title, 100);
  const descriptionCount = useCharacterCount(data.description, 500);

  // Update images in data when images change
  React.useEffect(() => {
    updateData({ images });
  }, [images]);

  // Character counts are handled automatically by useCharacterCount hook

  // Room type options
  const roomTypes = [
    { id: 'private', label: 'Private Room', icon: 'person', color: '#10B981', description: 'Your own room' },
    { id: 'shared', label: 'Shared Room', icon: 'people', color: '#3B82F6', description: 'Shared with others' },
  ];

  // Lease term options
  const leaseTerms = [
    { id: 'monthly', label: 'Monthly', icon: 'calendar', color: '#10B981', description: 'Month to month' },
    { id: '6_months', label: '6 Months', icon: 'time', color: '#3B82F6', description: '6 month lease' },
    { id: '12_months', label: '12 Months', icon: 'calendar-outline', color: '#8B5CF6', description: '1 year lease' },
    { id: 'flexible', label: 'Flexible', icon: 'swap-horizontal', color: '#F59E0B', description: 'Negotiable' },
  ];

  const validateForm = (): boolean => {
    if (!validateRequired(data.title, 'a title for your room')) return false;
    if (!validateLength(data.title, 'Title', 10, 100)) return false;
    if (!validateRequired(data.description, 'a description for your room')) return false;
    if (!validateLength(data.description, 'Description', 50, 500)) return false;
    if (!validateRequired(data.rent, 'a rent amount')) return false;
    if (!validateNumber(data.rent, 'Rent')) return false;
    if (!validateRequired(data.location, 'a location')) return false;
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm() || !currentUser) return;

    try {
      const roomData: Omit<RoomListing, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: currentUser.id,
        userName: currentUser.name,
        userReliabilityScore: currentUser.reliabilityScore || 0,
        title: data.title.trim(),
        description: data.description.trim(),
        rent: Number(data.rent),
        currency: 'USD',
        deposit: data.deposit ? Number(data.deposit) : 0,
        utilities: data.utilities ? Number(data.utilities) : 0,
        address: data.location.trim(),
        city: data.location.trim().split(',')[0] || 'Unknown',
        state: data.location.trim().split(',')[1] || 'Unknown',
        zipCode: '00000',
        roomType: data.roomType,
        furnished: data.furnished,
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
      await clearDraft();
      onSuccess(roomId);
    } catch (error) {
      console.error('Error creating room listing:', error);
      Alert.alert('Error', 'Failed to create room listing. Please try again.');
    }
  };

  return (
    <UnifiedFormLayout
      title="List Room"
      subtitle="Find roommates for your space"
      icon="home"
      hasUnsavedChanges={hasUnsavedChanges}
      onSave={handleSubmit}
      onCancel={onClose}
      saveButtonText="List Room"
      cancelButtonText="Cancel"
    >
      {/* Room Details */}
      <UnifiedFormSection
        title="Room Details"
        subtitle="Tell us about your room"
        icon="information-circle"
        isRequired
      >
        <UnifiedFormInput
          label="Title"
          value={data.title}
          onChangeText={(title) => updateData({ title })}
          placeholder="e.g., Cozy Private Room in Downtown"
          maxLength={100}
          characterCount={{ current: titleCount.count, max: titleCount.maxLength }}
          required
          icon="pencil"
        />

        <UnifiedFormInput
          label="Description"
          value={data.description}
          onChangeText={(description) => updateData({ description })}
          placeholder="Describe your room, amenities, and what you're looking for..."
          multiline
          numberOfLines={4}
          maxLength={500}
          characterCount={{ current: descriptionCount.count, max: descriptionCount.maxLength }}
          required
          icon="document-text"
        />

        <UnifiedFormInput
          label="Location"
          value={data.location}
          onChangeText={(location) => updateData({ location })}
          placeholder="e.g., 123 Main St, City, State"
          required
          icon="location"
        />
      </UnifiedFormSection>

      {/* Room Type */}
      <UnifiedFormSection
        title="Room Type"
        subtitle="What kind of room are you offering?"
        icon="bed"
        isRequired
      >
        <UnifiedSelectionGrid
          options={roomTypes}
          selectedValue={data.roomType}
          onSelect={(roomType) => updateData({ roomType: roomType as 'private' | 'shared' })}
          columns={2}
        />
      </UnifiedFormSection>

      {/* Pricing */}
      <UnifiedFormSection
        title="Pricing"
        subtitle="Set your rent and fees"
        icon="cash"
        isRequired
      >
        <UnifiedFormInput
          label="Monthly Rent"
          value={data.rent}
          onChangeText={(rent) => updateData({ rent })}
          placeholder="0.00"
          keyboardType="numeric"
          required
          icon="cash"
        />

        <UnifiedFormInput
          label="Deposit (Optional)"
          value={data.deposit}
          onChangeText={(deposit) => updateData({ deposit })}
          placeholder="0.00"
          keyboardType="numeric"
          icon="shield"
        />

        <UnifiedFormInput
          label="Utilities (Optional)"
          value={data.utilities}
          onChangeText={(utilities) => updateData({ utilities })}
          placeholder="0.00"
          keyboardType="numeric"
          icon="flash"
        />
      </UnifiedFormSection>

      {/* Room Features */}
      <UnifiedFormSection
        title="Room Features"
        subtitle="What's included with the room?"
        icon="checkmark-circle"
      >
        <UnifiedToggle
          label="Furnished"
          description="Room comes with furniture"
          value={data.furnished}
          onToggle={(furnished) => updateData({ furnished })}
          icon="bed"
        />
      </UnifiedFormSection>

      {/* Photos */}
      <UnifiedFormSection
        title="Photos"
        subtitle="Show off your space with photos"
        icon="camera"
        isLast
      >
        <UnifiedImageGrid
          images={data.images}
          onAddImages={pickImages}
          onRemoveImage={removeImage}
          maxImages={10}
        />
      </UnifiedFormSection>
    </UnifiedFormLayout>
  );
}
