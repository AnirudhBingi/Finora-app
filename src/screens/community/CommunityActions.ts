/**
 * Community Actions
 * 
 * Handles all user actions like like, save, share, comment, report, etc.
 */

import React, { useRef } from 'react';
import { Alert } from 'react-native';
import { CommunityPost, RoomListing, RoommateSearch, MarketplaceItem, CommunityEvent, User, FeedComment } from '../../types';
import { useAuthStore } from '../../state/useAuthStore';
import { communityService } from '../../services/facade/communityService';
import { advancedFeaturesService } from '../../services/facade/advancedFeaturesService';
import { communityErrorHandler } from '../../utils/communityErrorHandler';
import { devConsole } from '../../utils/consoleCleanup';
import { loadCommunityOverview } from '../../state/stores/communityDataLoader';

export interface CommunityActions {
  handleLike: (itemId: string, itemType: string) => Promise<void>;
  handleSave: (itemId: string, itemType: string) => Promise<void>;
  handleShare: (item: CommunityPost | MarketplaceItem | RoomListing | RoommateSearch | CommunityEvent, itemType: string) => Promise<void>;
  handleComment: (itemId: string, itemType: string, itemTitle?: string) => void;
  handleSubmitComment: (comment: string) => Promise<void>;
  handleReportContent: (itemId: string, itemType: string, itemUserId: string) => Promise<void>;
  handleBlockUser: (userId: string) => Promise<void>;
  handleOwnerActions: (itemId: string, itemType: string, itemUserId: string) => void;
  handleViewerActions: (itemId: string, itemType: string, itemUserId: string) => void;
  handleEditContent: () => void;
  handleMarkAsSold: () => void;
  handleDuplicateContent: () => void;
  handleDeleteContent: () => void;
}

export const useCommunityActions = (
  currentUser: User | null,
  selectedItem: { id: string; type: string; userId: string } | null,
  setSelectedItem: (item: { id: string; type: string; userId: string } | null) => void,
  setShowOwnerActionsModal: (show: boolean) => void,
  setShowQuickComment: (show: boolean) => void,
  setCommentItemId: (id: string) => void,
  setCommentItemType: (type: string) => void,
  setCommentItemTitle: (title: string) => void,
  setShowShareModal: (show: boolean) => void,
  setShareItem: (item: CommunityPost | MarketplaceItem | RoomListing | RoommateSearch | CommunityEvent) => void,
  setShareItemType: (type: string) => void
): CommunityActions => {
  const { getCurrentUser } = useAuthStore();

  // Track the current target for commenting so submit has access
  const commentContextRef = useRef<{ id: string; type: string; title: string }>({ id: '', type: 'post', title: '' });

  // Helper to get current user ID with fallback
  const getCurrentUserId = (): string | null => {
    if (currentUser?.id) return currentUser.id;
    const authUser = getCurrentUser();
    return authUser?.id || null;
  };

  // Helper to get display name and avatar safely
  const getCurrentUserDisplay = () => {
    const authUser = getCurrentUser();
    return {
      name: currentUser?.name || authUser?.name || 'User',
      profilePicture: currentUser?.profilePicture || (currentUser as any)?.profileImage || authUser?.profilePicture || (authUser as any)?.profileImage || null,
    };
  };

  const handleLike = async (itemId: string, itemType: string) => {
    const userId = getCurrentUserId();
    if (!userId) {
      Alert.alert('Error', 'Please log in to like content');
      return;
    }

    try {
      const services = communityService;
      
      // Get the current item to check if already liked
      let isLiked = false;
      try {
        switch (itemType) {
          case 'post':
            const post = await services.posts.getPost(itemId);
            isLiked = (post as any)?.likedBy?.[userId] === true || (post as any)?.userLiked === true;
            break;
          case 'marketplace':
            const item = await services.marketplace.getMarketplaceItem(itemId);
            isLiked = (item as any)?.likedBy?.[userId] === true || (item as any)?.userLiked === true;
            break;
          case 'room':
            const room = await services.rooms.getRoomListing(itemId);
            isLiked = (room as any)?.likedBy?.[userId] === true || (room as any)?.userLiked === true;
            break;
          case 'roommate':
            const search = await services.rooms.getRoommateSearch(itemId);
            isLiked = (search as any)?.likedBy?.[userId] === true || (search as any)?.userLiked === true;
            break;
          case 'event':
            const event = await services.events.getEvent(itemId);
            isLiked = (event as any)?.likedBy?.[userId] === true || (event as any)?.userLiked === true;
            break;
        }
      } catch (checkError) {
        devConsole.warn('⚠️ Could not check like status, assuming not liked:', checkError);
        isLiked = false;
      }
      
      // Toggle like/unlike based on current state
      if (isLiked) {
        // Unlike
        switch (itemType) {
          case 'post':
            await services.posts.unlikePost(itemId, userId);
            break;
          case 'marketplace':
            await services.marketplace.unlikeItem(itemId, userId);
            break;
          case 'room':
            await services.rooms.unlikeRoomListing(itemId, userId);
            break;
          case 'roommate':
            await services.rooms.unlikeRoommateSearch(itemId, userId);
            break;
          case 'event':
            await services.events.unlikeEvent(itemId, userId);
            break;
        }
      } else {
        // Like
        switch (itemType) {
          case 'post':
            await services.posts.likePost(itemId, userId);
            break;
          case 'marketplace':
            await services.marketplace.likeItem(itemId, userId);
            break;
          case 'room':
            await services.rooms.likeRoomListing(itemId, userId);
            break;
          case 'roommate':
            await services.rooms.likeRoommateSearch(itemId, userId);
            break;
          case 'event':
            await services.events.likeEvent(itemId, userId);
            break;
        }
      }
      
      // ✅ PERFORMANCE: Invalidate cache after like action
      communityService.cache.invalidate('like_toggled', {
        itemId,
        itemType: itemType as any,
        userId: userId || undefined,
        invalidateRelated: false,
      });
      
      // Refresh community data to reflect changes
      await loadCommunityOverview();
    } catch (error) {
      devConsole.error('❌ Failed to toggle like:', error);
      communityErrorHandler.handleActionError('like content', error);
    }
  };

  const handleSave = async (itemId: string, itemType: string) => {
    const userId = getCurrentUserId();
    if (!userId) {
      Alert.alert('Error', 'Please log in to save content');
      return;
    }

    try {
      const services = communityService;
      
      // Get the current item to check if already saved
      let isSaved = false;
      try {
        switch (itemType) {
          case 'post':
            const post = await services.posts.getPost(itemId);
            isSaved = (post as any)?.savedBy?.[userId] === true || 
                     (Array.isArray((post as any)?.savedBy) && (post as any).savedBy.includes(userId));
            break;
          case 'marketplace':
            const item = await services.marketplace.getMarketplaceItem(itemId);
            isSaved = (item as any)?.savedBy?.[userId] === true || 
                     (Array.isArray((item as any)?.savedBy) && (item as any).savedBy.includes(userId));
            break;
          case 'room':
            const room = await services.rooms.getRoomListing(itemId);
            isSaved = (room as any)?.savedBy?.[userId] === true || 
                     (Array.isArray((room as any)?.savedBy) && (room as any).savedBy.includes(userId));
            break;
          case 'roommate':
            const search = await services.rooms.getRoommateSearch(itemId);
            isSaved = (search as any)?.savedBy?.[userId] === true || 
                     (Array.isArray((search as any)?.savedBy) && (search as any).savedBy.includes(userId));
            break;
          case 'event':
            const event = await services.events.getEvent(itemId);
            isSaved = (event as any)?.savedBy?.[userId] === true || 
                     (Array.isArray((event as any)?.savedBy) && (event as any).savedBy.includes(userId));
            break;
        }
      } catch (checkError) {
        devConsole.warn('⚠️ Could not check save status, assuming not saved:', checkError);
        isSaved = false;
      }
      
      // Toggle save/unsave based on current state
      if (isSaved) {
        // Unsave
        switch (itemType) {
          case 'post':
            await services.posts.unsavePost(itemId, userId);
            break;
          case 'marketplace':
            await services.marketplace.unsaveItem(itemId, userId);
            break;
          case 'room':
            await services.rooms.unsaveRoomListing(itemId, userId);
            break;
          case 'roommate':
            await services.rooms.unsaveRoommateSearch(itemId, userId);
            break;
          case 'event':
            await services.events.unsaveEvent(itemId, userId);
            break;
        }
      } else {
        // Save
        switch (itemType) {
          case 'post':
            await services.posts.savePost(itemId, userId);
            break;
          case 'marketplace':
            await services.marketplace.saveItem(itemId, userId);
            break;
          case 'room':
            await services.rooms.saveRoomListing(itemId, userId);
            break;
          case 'roommate':
            await services.rooms.saveRoommateSearch(itemId, userId);
            break;
          case 'event':
            await services.events.saveEvent(itemId, userId);
            break;
        }
      }
      
      // ✅ PERFORMANCE: Invalidate cache after save action
      communityService.cache.invalidate('save_toggled', {
        itemId,
        itemType: itemType as any,
        userId: userId || undefined,
        invalidateRelated: false,
      });
      
      // Refresh community data to reflect changes
      await loadCommunityOverview();
    } catch (error) {
      devConsole.error('❌ Failed to toggle save:', error);
      communityErrorHandler.handleActionError('save content', error);
    }
  };

  const createShareContent = (itemType: string, itemId: string, title: string, description: string) => {
    const baseUrl = 'https://vibecode.app'; // Replace with actual app URL
    const shareUrl = `${baseUrl}/community/${itemType}/${itemId}`;
    
    return {
      title: `Check this out on Finora: ${title}`,
      message: `${description}\n\n${shareUrl}`,
      url: shareUrl,
    };
  };

  const handleShare = async (
    item: CommunityPost | MarketplaceItem | RoomListing | RoommateSearch | CommunityEvent,
    itemType: string
  ) => {
    try {
      const title = (item as any)?.title || (item as any)?.name || 'Content';
      const description = (item as any)?.description || (item as any)?.content || '';
      const shareContent = createShareContent(itemType, (item as any)?.id, title, description);
      
      // Use React Native Share API
      const { Share } = require('react-native');
      await Share.share(shareContent);
    } catch (error) {
      devConsole.error('❌ Failed to share content:', error);
      Alert.alert('Error', 'Failed to share content');
    }
  };

  const handleComment = (itemId: string, itemType: string, itemTitle: string = 'Content') => {
    // Persist selection for submit
    commentContextRef.current = { id: itemId, type: itemType, title: itemTitle };

    // Reflect into modal state
    setCommentItemId(itemId);
    setCommentItemType(itemType);
    setCommentItemTitle(itemTitle);
    setShowQuickComment(true);
  };

  const handleSubmitComment = async (comment: string) => {
    const { id: activeId, type: activeType } = commentContextRef.current;
    if (!activeId || !activeType) {
      devConsole.error('❌ No active comment target when submitting');
      Alert.alert('Error', 'No content selected to comment on.');
      return;
    }

    // ✅ Use unified comment submission helper
    const { submitCommentUnified } = await import('../../utils/communityCommentHelpers');
    const result = await submitCommentUnified(activeId, activeType, comment);
    
    if (!result.success) {
      Alert.alert('Error', result.error || 'Failed to submit comment. Please try again.');
      throw new Error(result.error || 'Comment submission failed');
    }
    
    // ✅ PERFORMANCE: Invalidate cache after comment submission
    communityService.cache.invalidate('comment_added', {
      itemId: activeId,
      itemType: activeType as any,
      userId: getCurrentUserId() || undefined,
      invalidateRelated: false,
    });
  };

  const handleReportContent = async (itemId: string, itemType: string, itemUserId: string) => {
    try {
      const { name } = getCurrentUserDisplay();
      await advancedFeaturesService.utilities.media.reporting.reportContent({
        contentId: itemId,
        contentType: itemType,
        reporterId: currentUser?.id || '',
        reporterName: name,
        contentTitle: itemType,
        reportedUserId: itemUserId,
        reason: 'Inappropriate content',
        description: 'Content reported by user',
      });
      
      Alert.alert('Reported', 'Content has been reported for review');
    } catch (error) {
      devConsole.error('❌ Failed to report content:', error);
      Alert.alert('Error', 'Failed to report content');
    }
  };

  const handleBlockUser = async (userId: string) => {
    Alert.alert(
      'Block User',
      'Are you sure you want to block this user? You will not see their content anymore.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            try {
              await advancedFeaturesService.utilities.media.reporting.blockUser(userId);
              Alert.alert('Blocked', 'You will no longer see content from this user');
            } catch (error) {
              devConsole.error('❌ Failed to block user:', error);
              Alert.alert('Error', 'Failed to block user');
            }
          }
        }
      ]
    );
  };

  const handleOwnerActions = (itemId: string, itemType: string, itemUserId: string) => {
    if (!currentUser || currentUser.id !== itemUserId) return;
    setSelectedItem({ id: itemId, type: itemType, userId: itemUserId });
    setShowOwnerActionsModal(true);
  };

  const handleViewerActions = (itemId: string, itemType: string, itemUserId: string) => {
    if (currentUser && currentUser.id === itemUserId) return; // owners handled separately
    setSelectedItem({ id: itemId, type: itemType, userId: itemUserId });
    // For now we show the same modal; can customize for viewers if needed
    setShowOwnerActionsModal(true);
  };

  const handleEditContent = () => {
    // Implemented in OwnerActionsModal consumer
  };

  const handleMarkAsSold = () => {
    // Implemented in OwnerActionsModal consumer
  };

  const handleDuplicateContent = () => {
    // Implemented in OwnerActionsModal consumer
  };

  const handleDeleteContent = async () => {
    if (!selectedItem) return;
    try {
      const services = communityService;
      const userId = getCurrentUserId();
      if (!userId) {
        Alert.alert('Error', 'Please log in to delete content');
        return;
      }

      switch (selectedItem.type) {
        case 'post':
          await services.posts.deletePost(selectedItem.id, userId);
          break;
        case 'marketplace':
          if (services.marketplace.deleteItem) {
            await services.marketplace.deleteItem(selectedItem.id, userId);
          }
          break;
        case 'room':
          if (services.rooms.deleteRoomListing) {
            await services.rooms.deleteRoomListing(selectedItem.id, userId);
          }
          break;
        case 'roommate':
          if (services.rooms.deleteRoommateSearch) {
            await services.rooms.deleteRoommateSearch(selectedItem.id, userId);
          }
          break;
        case 'event':
          if (services.events.deleteEvent) {
            await services.events.deleteEvent(selectedItem.id, userId);
          }
          break;
      }

      Alert.alert('Deleted', 'Content has been deleted');
      setSelectedItem(null);

      // ✅ PERFORMANCE: Invalidate cache after delete action
      const deleteEventMap: Record<string, 'post_deleted' | 'marketplace_deleted' | 'room_deleted' | 'roommate_deleted' | 'event_deleted'> = {
        post: 'post_deleted',
        marketplace: 'marketplace_deleted',
        room: 'room_deleted',
        roommate: 'roommate_deleted',
        event: 'event_deleted',
      };
      
      const deleteEvent = deleteEventMap[selectedItem.type] || 'post_deleted';
      communityService.cache.invalidate(deleteEvent, {
        itemId: selectedItem.id,
        itemType: selectedItem.type as any,
        userId: userId || undefined,
        invalidateRelated: true, // Invalidate related caches (feed, user's other items)
      });

      // Refresh lists
      try {
        await loadCommunityOverview();
      } catch (refreshError) {
        devConsole.warn('⚠️ Failed to refresh community overview after delete:', refreshError);
      }
    } catch (error) {
      devConsole.error('❌ Failed to delete content:', error);
      Alert.alert('Error', 'Failed to delete content');
    }
  };

  return {
    handleLike,
    handleSave,
    handleShare,
    handleComment,
    handleSubmitComment,
    handleReportContent,
    handleBlockUser,
    handleOwnerActions,
    handleViewerActions,
    handleEditContent,
    handleMarkAsSold,
    handleDuplicateContent,
    handleDeleteContent,
  };
};
