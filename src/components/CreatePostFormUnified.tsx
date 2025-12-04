import React from 'react';
import { Alert } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useUserStore } from '../state/useUserStore';
import { UnifiedCommunityService } from '../services/UnifiedCommunityService';
import { CommunityPost } from '../types';
import { detectCategoryFromTitle } from '../utils/categoryDetection';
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

interface CreatePostFormUnifiedProps {
  onClose: () => void;
  onSuccess: (postId: string) => void;
}

export default function CreatePostFormUnified({ onClose, onSuccess }: CreatePostFormUnifiedProps) {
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
    content: '',
    category: 'general' as const,
    tags: '',
    isPublic: true,
    images: [] as string[],
  };

  const {
    data,
    hasUnsavedChanges,
    updateData,
    clearDraft,
  } = useDraftManager('community_post_draft', initialData, []);

  // Image management
  const { images, pickImages, removeImage } = useImageManager(5);

  // Form validation
  const { validateRequired, validateLength } = useFormValidation();

  // Character counting
  const titleCount = useCharacterCount(data.title, 100);
  const contentCount = useCharacterCount(data.content, 1000);

  // Update images in data when images change
  React.useEffect(() => {
    updateData({ images });
  }, [images]);

  // Smart category detection based on title
  React.useEffect(() => {
    if (data.title.trim().length > 3) {
      const detectedCategory = detectCategoryFromTitle(data.title);
      if (detectedCategory !== data.category) {
        updateData({ category: detectedCategory as any });
      }
    }
  }, [data.title, data.category, updateData]);

  // Character counts are handled automatically by useCharacterCount hook

  // Category options
  const categories = [
    { id: 'general', label: 'General', icon: 'chatbubble', color: '#10B981', description: 'General discussion' },
    { id: 'question', label: 'Question', icon: 'help-circle', color: '#3B82F6', description: 'Ask the community' },
    { id: 'announcement', label: 'Announcement', icon: 'megaphone', color: '#F59E0B', description: 'Important updates' },
    { id: 'event', label: 'Event', icon: 'calendar', color: '#8B5CF6', description: 'Community events' },
    { id: 'help', label: 'Help', icon: 'hand-left', color: '#EC4899', description: 'Offer assistance' },
    { id: 'other', label: 'Other', icon: 'ellipsis-horizontal', color: '#6B7280', description: 'Everything else' },
  ];

  const validateForm = (): boolean => {
    if (!validateRequired(data.title, 'a title for your post')) return false;
    if (!validateLength(data.title, 'Title', 5, 100)) return false;
    if (!validateRequired(data.content, 'content for your post')) return false;
    if (!validateLength(data.content, 'Content', 10, 1000)) return false;
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm() || !currentUser) return;

    try {
      const postData: Omit<CommunityPost, 'id' | 'createdAt' | 'updatedAt' | 'likes' | 'comments' | 'shares' | 'views' | 'userLiked' | 'userCommented' | 'userShared'> = {
        userId: currentUser.id,
        userName: currentUser.name,
        userReliabilityScore: currentUser.reliabilityScore || 0,
        title: data.title.trim(),
        content: data.content.trim(),
        category: data.category,
        tags: data.tags.split(',').map(tag => tag.trim()).filter(Boolean),
        images: data.images,
        isPublic: data.isPublic,
        status: 'active' as const,
        isActive: true,
        isVerified: false,
        userShared: false,
      };

      const postId = await communityService.createCommunityPost(postData);
      await clearDraft();
      onSuccess(postId);
    } catch (error) {
      console.error('Error creating post:', error);
      Alert.alert('Error', 'Failed to create post. Please try again.');
    }
  };

  return (
    <UnifiedFormLayout
      title="Create Post"
      subtitle="Share your thoughts with the community"
      icon="chatbubble"
      hasUnsavedChanges={hasUnsavedChanges}
      onSave={handleSubmit}
      onCancel={onClose}
      saveButtonText="Post"
      cancelButtonText="Cancel"
    >
      {/* Post Content - Moved to top */}
      <UnifiedFormSection
        title="Post Content"
        subtitle="What would you like to share?"
        icon="document-text"
        isRequired
      >
        <UnifiedFormInput
          label="Title"
          value={data.title}
          onChangeText={(title) => updateData({ title })}
          placeholder="Enter post title..."
          maxLength={100}
          characterCount={{ current: titleCount.count, max: titleCount.maxLength }}
          error={titleCount.isOverLimit ? 'Title is too long' : undefined}
          required
          icon="pencil"
        />

        <UnifiedFormInput
          label="Content"
          value={data.content}
          onChangeText={(content) => updateData({ content })}
          placeholder="Share your thoughts..."
          multiline
          numberOfLines={6}
          maxLength={1000}
          characterCount={{ current: contentCount.count, max: contentCount.maxLength }}
          error={contentCount.isOverLimit ? 'Content is too long' : undefined}
          required
          icon="document"
        />

        <UnifiedFormInput
          label="Tags (Optional)"
          value={data.tags}
          onChangeText={(tags) => updateData({ tags })}
          placeholder="Enter tags separated by commas..."
          icon="pricetag"
        />
      </UnifiedFormSection>

      {/* Category Selection - Moved below content */}
      <UnifiedFormSection
        title="Category"
        subtitle="Auto-detected based on your title"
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

      {/* Privacy Settings */}
      <UnifiedFormSection
        title="Privacy"
        subtitle="Who can see this post?"
        icon="shield-checkmark"
      >
        <UnifiedToggle
          label="Public post"
          description="Visible to all community members"
          value={data.isPublic}
          onToggle={(isPublic) => updateData({ isPublic })}
          icon="globe"
        />
      </UnifiedFormSection>

      {/* Photos */}
      <UnifiedFormSection
        title="Photos"
        subtitle="Add photos to your post"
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
