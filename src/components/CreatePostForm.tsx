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
import { CommunityPost } from '../types';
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

interface CreatePostFormProps {
  onClose: () => void;
  onSuccess: (postId: string) => void;
}

export default function CreatePostForm({ onClose, onSuccess }: CreatePostFormProps) {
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
    content: '',
    category: 'general',
    images: [] as string[],
  };

  const {
    data,
    hasUnsavedChanges,
    showDraftSaved,
    clearDraft,
    updateData,
    showDraftSavedMessage,
  } = useDraftManager('community_post_draft', initialData, [
    initialData.title,
    initialData.content,
    initialData.category,
    initialData.images,
  ]);

  // Image management
  const { images, pickImages, removeImage } = useImageManager(5);

  // Form validation
  const { validateRequired, validateLength } = useFormValidation();

  // Character counts
  const titleCount = useCharacterCount(100);
  const contentCount = useCharacterCount(1000);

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
    contentCount.updateCount(data.content);
  }, [data.content]);

  const categories = [
    { id: 'general', label: 'General', icon: 'chatbubble', color: '#3B82F6' },
    { id: 'question', label: 'Question', icon: 'help-circle', color: '#10B981' },
    { id: 'announcement', label: 'Announcement', icon: 'megaphone', color: '#F59E0B' },
    { id: 'event', label: 'Event', icon: 'calendar', color: '#8B5CF6' },
    { id: 'recommendation', label: 'Recommendation', icon: 'star', color: '#EC4899' },
  ];

  const validateForm = (): boolean => {
    if (!validateRequired(data.title, 'a title for your post')) return false;
    if (!validateLength(data.title, 'Title', 5, 100)) return false;
    if (!validateRequired(data.content, 'content for your post')) return false;
    if (!validateLength(data.content, 'Content', 10, 1000)) return false;
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    if (!currentUser) {
      Alert.alert('Error', 'You must be logged in to create a post.');
      return;
    }

    setLoading(true);
    try {
      const postData: Omit<CommunityPost, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: currentUser.id,
        userName: currentUser.name || 'Anonymous',
        userProfilePicture: currentUser.profileImage || '',
        userReliabilityScore: 0, // Default value
        type: 'general' as const,
        title: data.title.trim(),
        content: data.content.trim(),
        images: images,
        location: {
          city: currentUser.location || 'Unknown',
          country: 'Unknown'
        },
        isPublic: true,
        tags: [data.category],
        isActive: true,
        isVerified: false,
        status: 'active' as const,
        likes: 0,
        comments: 0,
        shares: 0,
        views: 0,
        userLiked: false,
        userCommented: false,
        userShared: false,
      };

      const postId = await communityService.createCommunityPost(postData);
      await clearDraft();
      onSuccess(postId);
    } catch (error) {
      console.error('Error creating post:', error);
      Alert.alert('Error', 'Failed to create post. Please try again.');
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
          <Text style={[styles.title, { color: colors.textPrimary }]}>Create Community Post</Text>
          <DraftStatus hasUnsavedChanges={hasUnsavedChanges} />
        </View>

        {/* Category Selection */}
        <FormSection title="Category">
          <SelectionGrid
            options={categories}
            selectedValue={data.category}
            onSelect={(category) => updateData({ category })}
            columns={3}
          />
        </FormSection>

        {/* Title Input */}
        <FormSection title="Title">
          <FormInput
            label="Title *"
            value={data.title}
            onChangeText={(title) => updateData({ title })}
            placeholder="Enter post title..."
            maxLength={100}
            characterCount={{ current: titleCount.count, max: titleCount.maxLength }}
            error={titleCount.isOverLimit ? 'Title is too long' : undefined}
          />
        </FormSection>

        {/* Content Input */}
        <FormSection title="Content">
          <FormInput
            label="Content *"
            value={data.content}
            onChangeText={(content) => updateData({ content })}
            placeholder="Share your thoughts..."
            multiline
            numberOfLines={8}
            maxLength={1000}
            characterCount={{ current: contentCount.count, max: contentCount.maxLength }}
            error={contentCount.isOverLimit ? 'Content is too long' : undefined}
          />
        </FormSection>

        {/* Images */}
        <FormSection title="Images" subtitle="Add up to 5 images to your post">
          <ImageGrid
            images={images}
            onRemoveImage={removeImage}
            maxImages={5}
            onAddImages={pickImages}
          />
        </FormSection>

        {/* Action Buttons */}
        <FormActions
          onClear={clearDraft}
          onSubmit={handleSubmit}
          submitText="Create Post"
          isSubmitting={loading}
          submitDisabled={!data.title.trim() || !data.content.trim()}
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
    marginBottom: 10,
  },
});
