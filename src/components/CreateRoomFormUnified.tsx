import React from 'react';
import { Alert, View, Text, TouchableOpacity } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useProfileStore } from '../state/stores/useProfileStore';
import { communityService } from '../services/facade/communityService';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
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
import { devConsole } from '../utils/consoleCleanup';

interface CreateRoomFormUnifiedProps {
  onClose: () => void;
  onSuccess: (roomId: string) => void;
}

const CreateRoomFormUnified = React.memo(function CreateRoomFormUnified({ onClose, onSuccess }: CreateRoomFormUnifiedProps) {
  const { colors } = useTheme();
  const { currentUser } = useProfileStore();
  
  // Safety check for colors
  if (!colors) {
    return null;
  }
  
  const roomsApi = communityService.rooms;

  // Form data with draft management
  const initialData = {
    title: '',
    description: '',
    rent: '',
    deposit: '',
    utilities: '',
    city: '',
    roomType: 'private' as 'private' | 'shared',
    furnished: false,
    leaseTerm: 'monthly' as 'monthly' | '6_months' | '12_months' | 'flexible',
    availableFrom: '',
    petFriendly: false,
    smokingAllowed: false,
    lifestyleTags: [] as string[],
    images: [] as string[],
    currency: 'USD',
  };

  const {
    data,
    hasUnsavedChanges,
    updateData,
    clearDraft,
  } = useDraftManager('room', initialData, []);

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

  // ✅ FIXED: Business logic extracted to service
  const validateForm = (): boolean => {
    const validationRules = {
      title: { required: true, minLength: 10, maxLength: 100 },
      description: { required: true, minLength: 50, maxLength: 500 },
      rent: { required: true, min: 0 },
      city: { required: true },
    };

    const result = advancedFeaturesService.utilities.formValidation.validateFields(data, validationRules);
    
    if (!result.isValid && result.firstError) {
      Alert.alert('Validation Error', result.firstError);
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm() || !currentUser) return;

    try {
      const preferredCurrency =
        data.currency ||
        currentUser?.preferences?.currency ||
        currentUser?.preferredCurrency ||
        'USD';

      const reliabilityScore =
        currentUser?.communityStats?.reliabilityScore ??
        currentUser?.communityStats?.dependencyScore ??
        0;

      const roomData: Omit<RoomListing, 'id'> = {
        userId: currentUser.id,
        userName: currentUser.name,
        userReliabilityScore: reliabilityScore,
        title: data.title.trim(),
        description: data.description.trim(),
        rent: Number(data.rent),
        currency: preferredCurrency,
        deposit: data.deposit ? Number(data.deposit) : 0,
        utilities: data.utilities ? Number(data.utilities) : 0,
        address: '',
        city: data.city.trim() || 'Unknown',
        state: 'Unknown',
        zipCode: '00000',
        roomType: data.roomType,
        furnished: data.furnished,
        availableFrom: data.availableFrom ? new Date(data.availableFrom) : new Date(),
        leaseTerm: data.leaseTerm,
        photos: data.images,
        lifestyleTags: data.lifestyleTags || [],
        petFriendly: data.petFriendly,
        smokingAllowed: data.smokingAllowed,
        availableForViewing: true,
        status: 'active' as const,
        escrowEnabled: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const roomId = await roomsApi.createRoomListing(roomData);
      await clearDraft();
      onSuccess(roomId);
    } catch (error) {
      devConsole.error('Error creating room listing:', error);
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
          label="City"
          value={data.city}
          onChangeText={(city) => updateData({ city })}
          placeholder="e.g., New York"
          required
          icon="business"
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

      {/* Lease Terms */}
      <UnifiedFormSection
        title="Lease Terms"
        subtitle="What lease term are you offering?"
        icon="calendar"
        isRequired
      >
        <UnifiedSelectionGrid
          options={leaseTerms}
          selectedValue={data.leaseTerm}
          onSelect={(leaseTerm) => updateData({ leaseTerm: leaseTerm as any })}
          columns={2}
        />

        <UnifiedFormInput
          label="Available From"
          value={data.availableFrom}
          onChangeText={(availableFrom) => updateData({ availableFrom })}
          placeholder="e.g., September 1st, 2024"
          icon="calendar-outline"
        />

        {/* Quick Picks */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <TouchableOpacity onPress={() => updateData({ availableFrom: new Date().toISOString().slice(0,10) })}>
            <Text style={{ color: colors.primary }}>Today</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => {
            const d = new Date();
            d.setDate(d.getDate() + 1);
            updateData({ availableFrom: d.toISOString().slice(0,10) });
          }}>
            <Text style={{ color: colors.primary }}>Tomorrow</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => {
            const d = new Date();
            d.setDate(d.getDate() + 7);
            updateData({ availableFrom: d.toISOString().slice(0,10) });
          }}>
            <Text style={{ color: colors.primary }}>+7 days</Text>
          </TouchableOpacity>
        </View>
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

        <UnifiedToggle
          label="Pet Friendly"
          description="Pets are allowed"
          value={data.petFriendly}
          onToggle={(petFriendly) => updateData({ petFriendly })}
          icon="paw"
        />

        <UnifiedToggle
          label="Smoking Allowed"
          description="Smoking is permitted"
          value={data.smokingAllowed}
          onToggle={(smokingAllowed) => updateData({ smokingAllowed })}
          icon="flame"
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
});

export default CreateRoomFormUnified;
