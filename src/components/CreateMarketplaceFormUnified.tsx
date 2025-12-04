import React from 'react';
import { Alert, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useProfileStore } from '../state/stores/useProfileStore';
import { communityService } from '../services/facade/communityService';
import { advancedFeaturesService } from '../services/facade/advancedFeaturesService';
import { MarketplaceItem } from '../types';
import { detectMarketplaceCategory } from '../utils/categoryDetection';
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
import { DraftIndicator } from './DraftIndicator';
import { devConsole } from '../utils/consoleCleanup';

interface CreateMarketplaceFormUnifiedProps {
  onClose: () => void;
  onSuccess: (itemId: string) => void;
}

const CreateMarketplaceFormUnified = React.memo(function CreateMarketplaceFormUnified({ onClose, onSuccess }: CreateMarketplaceFormUnifiedProps) {
  const { colors } = useTheme();
  const { currentUser } = useProfileStore();
  const route = useRoute();
  const draftId = (route.params as any)?.draftId as string | undefined;
  
  // Safety check for colors
  if (!colors) {
    return null;
  }
  
  const marketplaceApi = communityService.marketplace;

  // Form data with draft management
  const initialData = {
    title: '',
    description: '',
    price: '',
    category: 'furniture' as const,
    condition: 'good' as const,
    isNegotiable: false,
    pickupLocation: '',
    city: '',
    currency: 'USD',
    availableFrom: '',
    availableUntil: '',
    pickupScheduling: false,
    availablePickupTimes: '' as string,
    images: [] as string[],
  };

  const {
    data,
    hasUnsavedChanges,
    updateData,
    clearDraft,
    draftCount,
  } = useDraftManager('marketplace', initialData, [], draftId);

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

  // Smart category detection based on title
  React.useEffect(() => {
    if (data.title.trim().length > 3) {
      const detectedCategory = detectMarketplaceCategory(data.title);
      if (detectedCategory !== data.category) {
        updateData({ category: detectedCategory as any });
      }
    }
  }, [data.title, data.category, updateData]);

  // Character counts are handled automatically by useCharacterCount hook

  // Category options
  const categories = [
    { id: 'furniture', label: 'Furniture', icon: 'bed', color: '#10B981', description: 'Chairs, tables, sofas' },
    { id: 'electronics', label: 'Electronics', icon: 'phone-portrait', color: '#3B82F6', description: 'Phones, laptops, gadgets' },
    { id: 'kitchen', label: 'Kitchen', icon: 'restaurant', color: '#F59E0B', description: 'Appliances, cookware' },
    { id: 'bedding', label: 'Bedding', icon: 'bed', color: '#8B5CF6', description: 'Sheets, pillows, blankets' },
    { id: 'decor', label: 'Decor', icon: 'flower', color: '#EC4899', description: 'Art, plants, accessories' },
    { id: 'other', label: 'Other', icon: 'cube', color: '#6B7280', description: 'Everything else' },
  ];

  // Condition options
  const conditions = [
    { id: 'new', label: 'New', icon: 'star', color: '#10B981', description: 'Never used' },
    { id: 'like_new', label: 'Like New', icon: 'checkmark-circle', color: '#3B82F6', description: 'Minimal wear' },
    { id: 'good', label: 'Good', icon: 'thumbs-up', color: '#F59E0B', description: 'Light wear' },
    { id: 'fair', label: 'Fair', icon: 'warning', color: '#8B5CF6', description: 'Visible wear' },
    { id: 'poor', label: 'Poor', icon: 'alert-circle', color: '#EF4444', description: 'Heavy wear' },
  ];

  // ✅ FIXED: Business logic extracted to service
  const validateForm = (): boolean => {
    const validationRules = {
      title: { required: true, minLength: 5, maxLength: 100 },
      description: { required: true, minLength: 10, maxLength: 500 },
      price: { required: true, min: 0 },
      pickupLocation: { required: true },
      city: { required: true },
      availableFrom: { required: true },
      availableUntil: { required: true },
      availablePickupTimes: {
        required: false,
        custom: (val: any) => data.pickupScheduling && !val?.trim() ? 'Please provide available pickup times.' : null,
      },
    };

    const result = advancedFeaturesService.utilities.formValidation.validateFields(data, validationRules);
    
    if (!result.isValid && result.firstError) {
      Alert.alert('Validation Error', result.firstError);
      return false;
    }

    // Validate date range
    const dateRangeResult = advancedFeaturesService.utilities.formValidation.validateDateRange(
      data.availableFrom,
      data.availableUntil,
      'availability date'
    );
    if (!dateRangeResult.isValid && dateRangeResult.error) {
      Alert.alert('Validation Error', dateRangeResult.error);
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm() || !currentUser) return;

    try {
      const reliabilityScore =
        currentUser.communityStats?.reliabilityScore ??
        currentUser.communityStats?.dependencyScore ??
        0;

      const itemData: Omit<MarketplaceItem, 'id'> = {
        userId: currentUser.id,
        userName: currentUser.name,
        userReliabilityScore: reliabilityScore,
        title: data.title.trim(),
        description: data.description.trim(),
        price: Number(data.price),
        currency: data.currency || 'USD',
        category: data.category,
        condition: data.condition,
        isNegotiable: data.isNegotiable,
        pickupLocation: data.pickupLocation.trim(),
        city: data.city.trim(),
        availableFrom: data.availableFrom ? new Date(data.availableFrom) : new Date(),
        availableUntil: data.availableUntil ? new Date(data.availableUntil) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Default 30 days
        photos: data.images,
        pickupScheduling: (data as any).pickupScheduling,
        availablePickupTimes: (data as any).availablePickupTimes,
        status: 'available',
        isBundle: false,
        bundleItems: undefined,
        bundleDiscount: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const itemId = await marketplaceApi.createMarketplaceItem(itemData);
      await clearDraft();
      onSuccess(itemId);
    } catch (error) {
      devConsole.error('Error creating marketplace item:', error);
      Alert.alert('Error', 'Failed to create marketplace item. Please try again.');
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <DraftIndicator draftType="marketplace" position="top-right" />
      <UnifiedFormLayout
        title="Sell Item"
        subtitle="List your item in the marketplace"
        icon="bag"
        hasUnsavedChanges={hasUnsavedChanges}
        onSave={handleSubmit}
        onCancel={onClose}
        saveButtonText="List Item"
        cancelButtonText="Cancel"
      >
      {/* Item Details */}
      <UnifiedFormSection
        title="Item Details"
        icon="information-circle"
        isRequired
      >
        <UnifiedFormInput
          label="Title"
          value={data.title}
          onChangeText={(title) => updateData({ title })}
          placeholder="e.g., Wooden desk with drawer"
          maxLength={100}
          characterCount={{ current: titleCount.count, max: titleCount.maxLength }}
          error={titleCount.isOverLimit ? 'Title is too long' : undefined}
          required
          icon="pencil"
        />

        <UnifiedFormInput
          label="Description"
          value={data.description}
          onChangeText={(description) => updateData({ description })}
          placeholder="Describe condition, features, and any important details..."
          multiline
          numberOfLines={3}
          maxLength={500}
          characterCount={{ current: descriptionCount.count, max: descriptionCount.maxLength }}
          error={descriptionCount.isOverLimit ? 'Description is too long' : undefined}
          required
          icon="document-text"
        />

        <UnifiedFormInput
          label="Price (USD)"
          value={data.price}
          onChangeText={(price) => updateData({ price })}
          placeholder="0.00"
          keyboardType="numeric"
          required
          icon="cash"
        />

        <UnifiedToggle
          label="Price is negotiable"
          description="Allow buyers to make offers"
          value={data.isNegotiable}
          onToggle={(isNegotiable) => updateData({ isNegotiable })}
          icon="hand-left"
        />

        <UnifiedFormInput
          label="Currency"
          value={data.currency}
          onChangeText={(currency) => updateData({ currency })}
          placeholder="USD"
          icon="cash"
        />
      </UnifiedFormSection>

      {/* Location & Availability */}
      <UnifiedFormSection
        title="Location & Availability"
        subtitle="Where can buyers pick up the item?"
        icon="location"
        isRequired
      >
        <UnifiedFormInput
          label="Pickup Location"
          value={data.pickupLocation}
          onChangeText={(pickupLocation) => updateData({ pickupLocation })}
          placeholder="e.g., 123 Main St, City"
          required
          icon="location"
        />

        <UnifiedFormInput
          label="City"
          value={data.city}
          onChangeText={(city) => updateData({ city })}
          placeholder="e.g., New York"
          required
          icon="business"
        />

        <UnifiedFormInput
          label="Available From"
          value={data.availableFrom}
          onChangeText={(availableFrom) => updateData({ availableFrom })}
          placeholder="e.g., September 1st, 2024"
          required
          icon="calendar-outline"
        />

        <UnifiedFormInput
          label="Available Until"
          value={data.availableUntil}
          onChangeText={(availableUntil) => updateData({ availableUntil })}
          placeholder="e.g., October 1st, 2024"
          required
          icon="calendar"
        />

        <UnifiedToggle
          label="Enable pickup scheduling"
          description="Let buyers choose a time from your availability"
          value={(data as any).pickupScheduling}
          onToggle={(pickupScheduling) => updateData({ pickupScheduling } as any)}
          icon="time"
        />

        {(data as any).pickupScheduling && (
          <UnifiedFormInput
            label="Available Pickup Times"
            value={(data as any).availablePickupTimes || ''}
            onChangeText={(availablePickupTimes) => updateData({ availablePickupTimes } as any)}
            placeholder="e.g., Weekdays 6-8PM; Weekends 10AM-2PM"
            icon="calendar"
          />
        )}
      </UnifiedFormSection>

      {/* Category & Condition */}
      <UnifiedFormSection
        title="Category"
        icon="grid"
        isRequired
      >
        <UnifiedSelectionGrid
          options={categories}
          selectedValue={data.category}
          onSelect={(category) => updateData({ category: category as any })}
          columns={3}
        />
      </UnifiedFormSection>

      <UnifiedFormSection
        title="Condition"
        icon="checkmark-circle"
        isRequired
      >
        <UnifiedSelectionGrid
          options={conditions}
          selectedValue={data.condition}
          onSelect={(condition) => updateData({ condition: condition as any })}
          columns={3}
        />
      </UnifiedFormSection>

      {/* Photos */}
      <UnifiedFormSection
        title="Photos"
        subtitle="Add up to 5 photos"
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
    </View>
  );
});

export default CreateMarketplaceFormUnified;
