/**
 * Community Comment Helpers
 * 
 * Unified comment submission and count management
 * Used by both feed modal and detail screens for consistent behavior
 */

import { getCurrentUserId } from './authUtils';
import { communityService } from '../services/facade/communityService';
import { FeedComment } from '../types';
import { devConsole } from './consoleCleanup';

/**
 * Get current user display info for comments
 */
async function getCurrentUserDisplay(): Promise<{ name: string; profilePicture: string | null }> {
  try {
    const { useAuthStore } = await import('../state/useAuthStore');
    const { useProfileStore } = await import('../state/stores/useProfileStore');
    const authUser = useAuthStore.getState().getCurrentUser();
    const userStoreUser = useProfileStore.getState().currentUser;
    
    return {
      name: userStoreUser?.name || authUser?.name || 'User',
      profilePicture: userStoreUser?.profilePicture || (userStoreUser as any)?.profileImage || authUser?.profilePicture || (authUser as any)?.profileImage || null,
    };
  } catch (error) {
    devConsole.warn('⚠️ Failed to get user display info:', error);
    return { name: 'User', profilePicture: null };
  }
}

/**
 * ✅ Unified comment submission
 * Used by both feed modal and detail screen for consistent behavior
 */
export async function submitCommentUnified(
  contentId: string,
  contentType: string,
  commentText: string,
  parentCommentId?: string
): Promise<{ success: boolean; commentId?: string; error?: string }> {
  const userId = getCurrentUserId();
  if (!commentText.trim() || !userId || !contentId || !contentType) {
    return { success: false, error: 'Missing required fields' };
  }

  try {
    const display = await getCurrentUserDisplay();
    const supportedTypes = ['post', 'marketplace', 'room', 'roommate', 'event'] as const;
    const normalizedType = supportedTypes.includes(contentType as any)
      ? (contentType as typeof supportedTypes[number])
      : 'post';

    // Build comment data, omitting userProfilePicture if null/undefined
    const commentData: any = {
      postId: contentId,
      contentId,
      contentType: normalizedType,
      content: commentText.trim(),
      userId,
      userName: display.name,
    };
    
    // Include parentCommentId if this is a reply
    if (parentCommentId) {
      commentData.parentCommentId = parentCommentId;
    }
    
    // Only include userProfilePicture if it has a value (Firestore doesn't accept undefined)
    if (display.profilePicture) {
      commentData.userProfilePicture = display.profilePicture;
    }
    
    const createdComment = await communityService.comments.addComment(commentData);
    
    devConsole.log('✅ Comment submitted successfully');
    
    // ✅ Refresh the affected item in store to sync counts
    try {
      const { loadCommunityOverview } = await import('../state/stores/communityDataLoader');
      await loadCommunityOverview({ forceRefresh: true });
    } catch (refreshError) {
      devConsole.warn('⚠️ Failed to refresh item after comment (non-critical):', refreshError);
    }
    
    return { success: true, commentId: createdComment.id };
  } catch (error) {
    devConsole.error('❌ Failed to submit comment:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to submit comment' 
    };
  }
}

