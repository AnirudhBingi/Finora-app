import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';
import { UnifiedCommunityService } from '../services/UnifiedCommunityService';
import { MarketplaceItem } from '../types';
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

interface CreateMarketplaceFormProps {
  onClose: () => void;
  onSuccess: (itemId: string) => void;
}

export default function CreateMarketplaceForm({ onClose, onSuccess }: CreateMarketplaceFormProps) {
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
    price: '',
    category: 'furniture' as 'furniture' | 'electronics' | 'kitchen' | 'bedding' | 'decor' | 'other',
    condition: 'good' as 'new' | 'like_new' | 'good' | 'fair' | 'poor',
    images: [] as string[],
    isNegotiable: true,
  };

  const {
    data,
    hasUnsavedChanges,
    showDraftSaved,
    clearDraft,
    updateData,
    showDraftSavedMessage,
  } = useDraftManager('marketplace_item_draft', initialData, [
    initialData.title,
    initialData.description,
    initialData.price,
    initialData.category,
    initialData.condition,
    initialData.images,
    initialData.isNegotiable,
  ]);

  // Image management
  const { images, pickImages, removeImage } = useImageManager(8);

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

  const categories = [
    { id: 'furniture', label: 'Furniture', icon: 'bed', color: '#10B981' },
    { id: 'electronics', label: 'Electronics', icon: 'laptop', color: '#3B82F6' },
    { id: 'kitchen', label: 'Kitchen', icon: 'restaurant', color: '#F59E0B' },
    { id: 'bedding', label: 'Bedding', icon: 'bed', color: '#8B5CF6' },
    { id: 'decor', label: 'Decor', icon: 'flower', color: '#EC4899' },
    { id: 'other', label: 'Other', icon: 'ellipsis-horizontal', color: '#6B7280' },
  ];

  const conditions = [
    { id: 'new', label: 'New', icon: 'star', color: '#10B981' },
    { id: 'like_new', label: 'Like New', icon: 'star-half', color: '#10B981' },
    { id: 'good', label: 'Good', icon: 'checkmark-circle', color: '#3B82F6' },
    { id: 'fair', label: 'Fair', icon: 'alert-circle', color: '#F59E0B' },
    { id: 'poor', label: 'Poor', icon: 'close-circle', color: '#EF4444' },
  ];

  const validateForm = (): boolean => {
    if (!validateRequired(data.title, 'a title for your item')) return false;
    if (!validateLength(data.title, 'Title', 5, 100)) return false;
    if (!validateRequired(data.description, 'a description for your item')) return false;
    if (!validateLength(data.description, 'Description', 10, 500)) return false;
    if (!validateRequired(data.price, 'a price for your item')) return false;
    if (!validateNumber(data.price, 'Price')) return false;
    if (parseFloat(data.price) <= 0) {
      Alert.alert('Error', 'Price must be greater than 0');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    if (!currentUser) {
      Alert.alert('Error', 'You must be logged in to create a marketplace item.');
      return;
    }

    setLoading(true);
    try {
      const itemData: Omit<MarketplaceItem, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: currentUser.id,
        userName: currentUser.name || 'Anonymous',
        userReliabilityScore: 0, // Default value
        title: data.title.trim(),
        description: data.description.trim(),
        category: data.category as 'furniture' | 'electronics' | 'kitchen' | 'bedding' | 'decor' | 'other',
        condition: data.condition as 'new' | 'like_new' | 'good' | 'fair' | 'poor',
        price: parseFloat(data.price),
        currency: currentUser.preferredCurrency || 'USD',
        isNegotiable: data.isNegotiable,
        photos: images,
        pickupLocation: 'Contact seller for details',
        city: currentUser.location || 'Unknown',
        availableFrom: new Date(),
        availableUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        isBundle: false,
        pickupScheduling: false,
        status: 'available' as const,
      };

      const itemId = await communityService.createMarketplaceItem(itemData);
      await clearDraft();
      onSuccess(itemId);
    } catch (error) {
      console.error('Error creating marketplace item:', error);
      Alert.alert('Error', 'Failed to create marketplace item. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = async () => {
    // Trigger draft save
    showDraftSavedMessage();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Create Marketplace Item
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Sell or give away items to your community
          </Text>
          <DraftStatus hasUnsavedChanges={hasUnsavedChanges} />
        </View>

        {/* Category Selection */}
        <FormSection title="Category">
          <SelectionGrid
            options={categories}
            selectedValue={data.category}
            onSelect={(category) => updateData({ category: category as 'furniture' | 'electronics' | 'kitchen' | 'bedding' | 'decor' | 'other' })}
            columns={3}
          />
        </FormSection>

        {/* Condition Selection */}
        <FormSection title="Condition">
          <SelectionGrid
            options={conditions}
            selectedValue={data.condition}
            onSelect={(condition) => updateData({ condition: condition as 'new' | 'like_new' | 'good' | 'fair' | 'poor' })}
            columns={3}
          />
        </FormSection>

        {/* Title Input */}
        <FormSection title="Title">
          <FormInput
            label="Title *"
            value={data.title}
            onChangeText={(title) => updateData({ title })}
            placeholder="Enter item title..."
            maxLength={100}
            characterCount={{ current: titleCount.count, max: titleCount.maxLength }}
            error={titleCount.isOverLimit ? 'Title is too long' : undefined}
          />
        </FormSection>

        {/* Description Input */}
        <FormSection title="Description">
          <FormInput
            label="Description *"
            value={data.description}
            onChangeText={(description) => updateData({ description })}
            placeholder="Describe your item..."
            multiline
            numberOfLines={6}
            maxLength={500}
            characterCount={{ current: descriptionCount.count, max: descriptionCount.maxLength }}
            error={descriptionCount.isOverLimit ? 'Description is too long' : undefined}
          />
        </FormSection>

        {/* Price Input */}
        <FormSection title="Pricing">
          <FormInput
            label="Price *"
            value={data.price}
            onChangeText={(price) => updateData({ price })}
            placeholder="0.00"
            keyboardType="numeric"
            maxLength={10}
          />
          
          {/* Negotiable Toggle */}
          <View style={styles.negotiableContainer}>
            <Text style={[styles.negotiableLabel, { color: colors.textPrimary }]}>
              Price is negotiable
            </Text>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                { backgroundColor: data.isNegotiable ? colors.primary : colors.surfaceVariant }
              ]}
              onPress={() => updateData({ isNegotiable: !data.isNegotiable })}
            >
              <Ionicons
                name={data.isNegotiable ? 'checkmark' : 'close'}
                size={16}
                color={data.isNegotiable ? 'white' : colors.textSecondary}
              />
            </TouchableOpacity>
          </View>
        </FormSection>

        {/* Images */}
        <FormSection title="Images" subtitle="Add up to 8 images of your item">
          <ImageGrid
            images={images}
            onRemoveImage={removeImage}
            maxImages={8}
            onAddImages={pickImages}
          />
        </FormSection>

        {/* Action Buttons */}
        <FormActions
          onClear={clearDraft}
          onSubmit={handleSubmit}
          submitText="Create Listing"
          isSubmitting={loading}
          submitDisabled={!data.title.trim() || !data.description.trim() || !data.price.trim()}
          clearText="Clear Draft"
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
  negotiableContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  negotiableLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginRight: 8,
  },
  toggleButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
