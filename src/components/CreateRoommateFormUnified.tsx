import React from 'react';
import { Alert } from 'react-native';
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
import UnifiedFormLayout from './forms/UnifiedFormLayout';
import UnifiedFormSection from './forms/UnifiedFormSection';
import UnifiedFormInput from './forms/UnifiedFormInput';
import UnifiedSelectionGrid from './forms/UnifiedSelectionGrid';
import UnifiedImageGrid from './forms/UnifiedImageGrid';
import UnifiedToggle from './forms/UnifiedToggle';

interface CreateRoommateFormUnifiedProps {
  onClose: () => void;
  onSuccess: (searchId: string) => void;
}

export default function CreateRoommateFormUnified({ onClose, onSuccess }: CreateRoommateFormUnifiedProps) {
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
    budgetMin: '',
    budgetMax: '',
    moveInDate: '',
    preferredCities: '',
    images: [] as string[],
  };

  const {
    data,
    hasUnsavedChanges,
    updateData,
    clearDraft,
  } = useDraftManager('roommate_search_draft', initialData, []);

  // Image management
  const { images, pickImages, removeImage } = useImageManager(5);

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

  // Gender preference options
  const genderOptions = [
    { id: 'any', label: 'Any Gender', icon: 'people', color: '#10B981', description: 'No preference' },
    { id: 'male', label: 'Male', icon: 'man', color: '#3B82F6', description: 'Male roommates' },
    { id: 'female', label: 'Female', icon: 'woman', color: '#EC4899', description: 'Female roommates' },
  ];

  // Lease term options
  const leaseTerms = [
    { id: 'monthly', label: 'Monthly', icon: 'calendar', color: '#10B981', description: 'Month to month' },
    { id: '6_months', label: '6 Months', icon: 'time', color: '#3B82F6', description: '6 month lease' },
    { id: '12_months', label: '12 Months', icon: 'calendar-outline', color: '#8B5CF6', description: '1 year lease' },
    { id: 'flexible', label: 'Flexible', icon: 'swap-horizontal', color: '#F59E0B', description: 'Negotiable' },
  ];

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
      Alert.alert('Invalid Budget', 'Maximum budget must be greater than minimum budget.');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm() || !currentUser) return;

    try {
      const searchData: Omit<RoommateSearch, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: currentUser.id,
        userName: currentUser.name,
        userReliabilityScore: currentUser.reliabilityScore || 0,
        title: data.title.trim(),
        description: data.description.trim(),
        budget: {
          min: Number(data.budgetMin),
          max: Number(data.budgetMax),
          currency: 'USD',
        },
        moveInDate: data.moveInDate ? new Date(data.moveInDate) : new Date(),
        preferredCities: data.preferredCities.split(',').map(city => city.trim()).filter(Boolean),
        maxDistance: 50,
        lifestyleTags: [],
        petFriendly: false,
        smokingAllowed: false,
        roommateCount: 1,
        leaseTerm: 'monthly' as const,
        status: 'active' as const,
      };

      const searchId = await communityService.createRoommateSearch(searchData);
      await clearDraft();
      onSuccess(searchId);
    } catch (error) {
      console.error('Error creating roommate search:', error);
      Alert.alert('Error', 'Failed to create roommate search. Please try again.');
    }
  };

  return (
    <UnifiedFormLayout
      title="Find Roommate"
      subtitle="Connect with potential roommates"
      icon="people"
      hasUnsavedChanges={hasUnsavedChanges}
      onSave={handleSubmit}
      onCancel={onClose}
      saveButtonText="Start Search"
      cancelButtonText="Cancel"
    >
      {/* Search Details */}
      <UnifiedFormSection
        title="Search Details"
        subtitle="Tell others what you're looking for"
        icon="search"
        isRequired
      >
        <UnifiedFormInput
          label="Title"
          value={data.title}
          onChangeText={(title) => updateData({ title })}
          placeholder="e.g., Looking for Clean Roommate in Downtown"
          maxLength={100}
          characterCount={{ current: titleCount.count, max: titleCount.maxLength }}
          required
          icon="pencil"
        />

        <UnifiedFormInput
          label="Description"
          value={data.description}
          onChangeText={(description) => updateData({ description })}
          placeholder="Describe your ideal roommate, lifestyle, and what you're looking for..."
          multiline
          numberOfLines={4}
          maxLength={500}
          characterCount={{ current: descriptionCount.count, max: descriptionCount.maxLength }}
          required
          icon="document-text"
        />
      </UnifiedFormSection>

      {/* Budget & Location */}
      <UnifiedFormSection
        title="Budget & Location"
        subtitle="Set your budget range and preferred cities"
        icon="cash"
        isRequired
      >
        <UnifiedFormInput
          label="Minimum Budget"
          value={data.budgetMin}
          onChangeText={(budgetMin) => updateData({ budgetMin })}
          placeholder="0.00"
          keyboardType="numeric"
          required
          icon="cash"
        />

        <UnifiedFormInput
          label="Maximum Budget"
          value={data.budgetMax}
          onChangeText={(budgetMax) => updateData({ budgetMax })}
          placeholder="0.00"
          keyboardType="numeric"
          required
          icon="cash"
        />

        <UnifiedFormInput
          label="Preferred Cities"
          value={data.preferredCities}
          onChangeText={(preferredCities) => updateData({ preferredCities })}
          placeholder="Enter cities separated by commas..."
          icon="location"
        />

        <UnifiedFormInput
          label="Move-in Date"
          value={data.moveInDate}
          onChangeText={(moveInDate) => updateData({ moveInDate })}
          placeholder="e.g., September 1st, 2024"
          icon="calendar"
        />
      </UnifiedFormSection>

      {/* Preferences */}
      <UnifiedFormSection
        title="Preferences"
        subtitle="What kind of roommate are you looking for?"
        icon="heart"
      >
        <UnifiedSelectionGrid
          title="Gender Preference"
          options={genderOptions}
          selectedValue="any"
          onSelect={() => {}}
          columns={3}
        />
      </UnifiedFormSection>

      {/* Photos */}
      <UnifiedFormSection
        title="Photos"
        subtitle="Add photos of yourself or your current space"
        icon="camera"
        isLast
      >
        <UnifiedImageGrid
          images={data.images}
          onAddImages={pickImages}
          onRemoveImage={removeImage}
          maxImages={5}
        />
      </UnifiedFormSection>
    </UnifiedFormLayout>
  );
}
