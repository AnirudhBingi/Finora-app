import React from 'react';
import { Alert } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';
import { UnifiedCommunityService } from '../services/UnifiedCommunityService';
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

interface CreateMarketplaceFormUnifiedProps {
  onClose: () => void;
  onSuccess: (itemId: string) => void;
}

export default function CreateMarketplaceFormUnified({ onClose, onSuccess }: CreateMarketplaceFormUnifiedProps) {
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
    price: '',
    category: 'furniture' as const,
    condition: 'good' as const,
    isNegotiable: false,
    images: [] as string[],
  };

  const {
    data,
    hasUnsavedChanges,
    updateData,
    clearDraft,
  } = useDraftManager('marketplace_item_draft', initialData, []);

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

  const validateForm = (): boolean => {
    if (!validateRequired(data.title, 'a title for your item')) return false;
    if (!validateLength(data.title, 'Title', 5, 100)) return false;
    if (!validateRequired(data.description, 'a description for your item')) return false;
    if (!validateLength(data.description, 'Description', 10, 500)) return false;
    if (!validateRequired(data.price, 'a price for your item')) return false;
    if (!validateNumber(data.price, 'Price')) return false;
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm() || !currentUser) return;

    try {
      const itemData: Omit<MarketplaceItem, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: currentUser.id,
        userName: currentUser.name,
        userReliabilityScore: currentUser.reliabilityScore || 0,
        title: data.title.trim(),
        description: data.description.trim(),
        price: Number(data.price),
        currency: 'USD',
        category: data.category,
        condition: data.condition,
        isNegotiable: data.isNegotiable,
        images: data.images,
        status: 'active' as const,
        isActive: true,
        isVerified: false,
        views: 0,
        likes: 0,
        shares: 0,
        userLiked: false,
        userShared: false,
      };

      const itemId = await communityService.createMarketplaceItem(itemData);
      await clearDraft();
      onSuccess(itemId);
    } catch (error) {
      console.error('Error creating marketplace item:', error);
      Alert.alert('Error', 'Failed to create marketplace item. Please try again.');
    }
  };

  return (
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
  );
}
