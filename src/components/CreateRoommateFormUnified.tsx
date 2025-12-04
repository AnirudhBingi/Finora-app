import React from 'react';
import { Alert, View, Text, TouchableOpacity } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useProfileStore } from '../state/stores/useProfileStore';
import { communityService } from '../services/facade/communityService';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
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
import { devConsole } from '../utils/consoleCleanup';

interface CreateRoommateFormUnifiedProps {
  onClose: () => void;
  onSuccess: (searchId: string) => void;
}

const CreateRoommateFormUnified = React.memo(function CreateRoommateFormUnified({ onClose, onSuccess }: CreateRoommateFormUnifiedProps) {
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
    budgetMin: '',
    budgetMax: '',
    currency: 'USD',
    moveInDate: '',
    preferredCities: '',
    leaseTerm: 'monthly' as 'monthly' | '6_months' | '12_months' | 'flexible',
    roommateCount: '1',
    genderPreference: 'any' as 'male' | 'female' | 'any',
    petFriendly: false,
    smokingAllowed: false,
    lifestyleTags: [] as string[],
    ageMin: '',
    ageMax: '',
    maxDistance: '50',
    images: [] as string[],
  };

  const {
    data,
    hasUnsavedChanges,
    updateData,
    clearDraft,
  } = useDraftManager('roommate', initialData, []);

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

  // ✅ FIXED: Business logic extracted to service
  const validateForm = (): boolean => {
    const validationRules = {
      title: { required: true, minLength: 10, maxLength: 100 },
      description: { required: true, minLength: 50, maxLength: 500 },
      budgetMin: { required: true, min: 0 },
      budgetMax: { required: true, min: 0 },
      moveInDate: { required: true },
      roommateCount: { required: false, min: 1 },
      ageMin: { required: false, min: 0 },
      ageMax: { required: false, min: 0 },
    };

    const result = advancedFeaturesService.utilities.formValidation.validateFields(data, validationRules);
    
    if (!result.isValid && result.firstError) {
      Alert.alert('Validation Error', result.firstError);
      return false;
    }

    // Validate budget range
    const budgetRangeResult = advancedFeaturesService.utilities.formValidation.validateRange(
      { min: Number(data.budgetMin), max: Number(data.budgetMax) },
      'budget'
    );
    if (!budgetRangeResult.isValid && budgetRangeResult.error) {
      Alert.alert('Invalid Budget', budgetRangeResult.error);
      return false;
    }

    // Validate age range if provided
    if (data.ageMin && data.ageMax) {
      const ageRangeResult = advancedFeaturesService.utilities.formValidation.validateRange(
        { min: Number(data.ageMin), max: Number(data.ageMax) },
        'age'
      );
      if (!ageRangeResult.isValid && ageRangeResult.error) {
        Alert.alert('Invalid Age Range', ageRangeResult.error);
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm() || !currentUser) return;

    try {
      const reliabilityScore =
        currentUser?.communityStats?.reliabilityScore ??
        currentUser?.communityStats?.dependencyScore ??
        0;

      const searchData: Omit<RoommateSearch, 'id'> = {
        userId: currentUser.id,
        userName: currentUser.name,
        userReliabilityScore: reliabilityScore,
        title: data.title.trim(),
        description: data.description.trim(),
        budget: {
          min: Number(data.budgetMin),
          max: Number(data.budgetMax),
          currency: data.currency || 'USD',
        },
        moveInDate: data.moveInDate ? new Date(data.moveInDate) : new Date(),
        preferredCities: data.preferredCities.split(',').map(city => city.trim()).filter(Boolean),
        maxDistance: data.maxDistance ? Number(data.maxDistance) : 50,
        lifestyleTags: data.lifestyleTags || [],
        petFriendly: data.petFriendly,
        smokingAllowed: data.smokingAllowed,
        roommateCount: data.roommateCount ? Number(data.roommateCount) : 1,
        leaseTerm: data.leaseTerm,
        genderPreference: data.genderPreference,
        ageRange: (data.ageMin && data.ageMax) ? { min: Number(data.ageMin), max: Number(data.ageMax) } : undefined,
        status: 'active' as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const searchId = await roomsApi.createRoommateSearch(searchData);
      await clearDraft();
      onSuccess(searchId);
    } catch (error) {
      devConsole.error('Error creating roommate search:', error);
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
          required
          icon="calendar"
        />

        {/* Quick Picks */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <TouchableOpacity onPress={() => updateData({ moveInDate: new Date().toISOString().slice(0,10) })}>
            <Text style={{ color: colors.primary }}>Today</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => {
            const d = new Date();
            d.setDate(d.getDate() + 1);
            updateData({ moveInDate: d.toISOString().slice(0,10) });
          }}>
            <Text style={{ color: colors.primary }}>Tomorrow</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => {
            const d = new Date();
            d.setDate(d.getDate() + 7);
            updateData({ moveInDate: d.toISOString().slice(0,10) });
          }}>
            <Text style={{ color: colors.primary }}>+7 days</Text>
          </TouchableOpacity>
        </View>

        <UnifiedFormInput
          label="Currency"
          value={data.currency}
          onChangeText={(currency) => updateData({ currency })}
          placeholder="USD"
          icon="cash"
        />
      </UnifiedFormSection>

      {/* Lease Terms */}
      <UnifiedFormSection
        title="Lease Terms"
        subtitle="What lease term are you looking for?"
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
          label="Number of Roommates Needed"
          value={data.roommateCount}
          onChangeText={(roommateCount) => updateData({ roommateCount })}
          placeholder="1"
          keyboardType="numeric"
          icon="people"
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
          selectedValue={data.genderPreference}
          onSelect={(genderPreference) => updateData({ genderPreference: genderPreference as any })}
          columns={3}
        />

        <UnifiedToggle
          label="Pet Friendly"
          description="Open to roommates with pets"
          value={data.petFriendly}
          onToggle={(petFriendly) => updateData({ petFriendly })}
          icon="paw"
        />

        <UnifiedToggle
          label="Smoking Allowed"
          description="Open to roommates who smoke"
          value={data.smokingAllowed}
          onToggle={(smokingAllowed) => updateData({ smokingAllowed })}
          icon="flame"
        />

        <UnifiedFormInput
          label="Lifestyle Tags (comma-separated)"
          value={(data.lifestyleTags as string[]).join(', ')}
          onChangeText={(text) => updateData({ lifestyleTags: text.split(',').map(t => t.trim()).filter(Boolean) })}
          placeholder="e.g., tidy, quiet, early riser"
          icon="pricetag"
        />

        <UnifiedFormInput
          label="Max Distance (km)"
          value={data.maxDistance}
          onChangeText={(maxDistance) => updateData({ maxDistance })}
          placeholder="50"
          keyboardType="numeric"
          icon="navigate"
        />

        <UnifiedFormInput
          label="Minimum Age (Optional)"
          value={data.ageMin}
          onChangeText={(ageMin) => updateData({ ageMin })}
          placeholder="18"
          keyboardType="numeric"
          icon="male-female"
        />

        <UnifiedFormInput
          label="Maximum Age (Optional)"
          value={data.ageMax}
          onChangeText={(ageMax) => updateData({ ageMax })}
          placeholder="40"
          keyboardType="numeric"
          icon="male-female"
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
});

export default CreateRoommateFormUnified;
