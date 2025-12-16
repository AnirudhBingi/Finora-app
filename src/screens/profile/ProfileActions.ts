/**
 * Profile Actions
 * 
 * Handles all user actions like friend requests, messaging, profile editing, etc.
 */

import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useProfileStore } from '../../state/stores/useProfileStore';
import { useFriendsStore } from '../../state/stores/useFriendsStore';
import { useCommunityMetaStore } from '../../state/stores/useCommunityMetaStore';
import { User, CommunityBadge } from '../../types';
import { devConsole } from '../../utils/consoleCleanup';
import { advancedFeaturesService } from '../../services/facade/advancedFeaturesService';

export interface ProfileActions {
  handleEditProfile: () => void;
  handleViewSavedItems: () => void;
  handleSendMessage: () => void;
  handleSendFriendRequest: () => Promise<void>;
  handleAcceptFriendRequest: () => Promise<void>;
  handleDeclineFriendRequest: () => Promise<void>;
  handleRemoveFriend: () => Promise<void>;
  handleBlockUser: () => Promise<void>;
  handleViewBadge: (badge: CommunityBadge) => void;
  handleViewPost: (postId: string) => void;
  handleViewRoom: (roomId: string) => void;
  handleViewMarketplaceItem: (itemId: string) => void;
  handleViewExpense: (expenseId: string) => void;
  handleViewChore: (choreId: string) => void;
  handleViewAllPosts: () => void;
  handleViewAllListings: () => void;
  handleShareProfile: () => void;
  handleViewTrustDetails: () => void;
}

export const useProfileActions = (
  targetUserId: string | undefined,
  profileContext: {
    isSelf: boolean;
    isFriend: boolean;
    isPendingSent: boolean;
    isPendingReceived: boolean;
    canSendRequest: boolean;
  },
  friendshipStatus: {
    status: 'self' | 'friends' | 'pending_sent' | 'pending_received' | 'none';
    requestId?: string;
  },
  setShowEditProfileModal: (show: boolean) => void,
  setSelectedBadge: (badge: CommunityBadge | null) => void,
  setShowBadgeModal: (show: boolean) => void
): ProfileActions => {
  const navigation = useNavigation();
  const { currentUser } = useProfileStore();
  const { sendFriendRequest, acceptFriendRequest, declineFriendRequest, removeFriend, blockUser, unblockUser } = useFriendsStore();

  const handleEditProfile = () => {
    setShowEditProfileModal(true);
  };

  const handleViewSavedItems = () => {
    (navigation as any).navigate('SavedItems');
  };

  const handleSendMessage = () => {
    if (!targetUserId || profileContext.isSelf) return;
    
    (navigation as any).navigate('Chat', {
      userId: targetUserId,
      userName: 'User' // This would come from targetUser data
    });
  };

  const handleSendFriendRequest = async () => {
    if (!targetUserId || profileContext.isSelf) return;
    
    try {
      await sendFriendRequest(targetUserId);
      Alert.alert('Friend Request Sent', 'Your friend request has been sent successfully!');
    } catch (error) {
      devConsole.error('❌ Failed to send friend request:', error);
      Alert.alert('Error', 'Failed to send friend request. Please try again.');
    }
  };

  const handleAcceptFriendRequest = async () => {
    if (!friendshipStatus.requestId) return;
    
    try {
      await acceptFriendRequest(friendshipStatus.requestId);
      Alert.alert('Friend Request Accepted', 'You are now friends!');
    } catch (error) {
      devConsole.error('❌ Failed to accept friend request:', error);
      Alert.alert('Error', 'Failed to accept friend request. Please try again.');
    }
  };

  const handleDeclineFriendRequest = async () => {
    if (!friendshipStatus.requestId) return;
    
    try {
      await declineFriendRequest(friendshipStatus.requestId);
      Alert.alert('Friend Request Declined', 'The friend request has been declined.');
    } catch (error) {
      devConsole.error('❌ Failed to decline friend request:', error);
      Alert.alert('Error', 'Failed to decline friend request. Please try again.');
    }
  };

  const handleRemoveFriend = async () => {
    if (!targetUserId || !profileContext.isFriend) return;
    
    Alert.alert(
      'Remove Friend',
      'Are you sure you want to remove this friend? You will no longer see their activity or be able to share expenses with them.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeFriend(targetUserId);
              Alert.alert('Friend Removed', 'This person has been removed from your friends list.');
            } catch (error) {
              devConsole.error('❌ Failed to remove friend:', error);
              Alert.alert('Error', 'Failed to remove friend. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleBlockUser = async () => {
    if (!targetUserId || profileContext.isSelf) return;
    
    Alert.alert(
      'Block User',
      'Are you sure you want to block this user? You will not see their content or be able to interact with them.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            try {
              await blockUser(targetUserId);
              Alert.alert('User Blocked', 'This user has been blocked. They will no longer see your content or be able to interact with you.');
            } catch (error) {
              devConsole.error('❌ Failed to block user:', error);
              Alert.alert('Error', 'Failed to block user. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleReportUser = async () => {
    if (!targetUserId || profileContext.isSelf || !currentUser) return;
    
    // Use the same report modal pattern as content reporting
    // For now, we'll use a simple Alert - can be enhanced with a modal later
    Alert.alert(
      'Report User',
      'Why are you reporting this user?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Spam', onPress: () => submitUserReport('Spam') },
        { text: 'Harassment', onPress: () => submitUserReport('Harassment or Bullying') },
        { text: 'Inappropriate', onPress: () => submitUserReport('Inappropriate Content') },
        { text: 'Other', onPress: () => submitUserReport('Other') },
      ]
    );
  };

  const submitUserReport = async (reason: string) => {
    if (!targetUserId || !currentUser) return;
    
    try {
      const { advancedFeaturesService } = await import('../services/facade/advancedFeaturesService');
      await advancedFeaturesService.utilities.media.reporting.reportUser({
        reportedUserId: targetUserId,
        reporterId: currentUser.id,
        reporterName: currentUser.name || 'User',
        reason,
        description: '',
      });
      
      Alert.alert('Reported', 'Thank you for your report. Our team will review it shortly.');
    } catch (error) {
      devConsole.error('❌ Failed to report user:', error);
      Alert.alert('Error', 'Failed to submit report. Please try again.');
    }
  };

  const handleViewBadge = (badge: CommunityBadge) => {
    setSelectedBadge(badge);
    setShowBadgeModal(true);
  };

  const handleViewPost = (postId: string) => {
    (navigation as any).navigate('UnifiedCommunityDetail', { 
      contentId: postId, 
      contentType: 'post' 
    });
  };

  const handleViewRoom = (roomId: string) => {
    (navigation as any).navigate('UnifiedCommunityDetail', { 
      contentId: roomId, 
      contentType: 'room' 
    });
  };

  const handleViewMarketplaceItem = (itemId: string) => {
    (navigation as any).navigate('UnifiedCommunityDetail', { 
      contentId: itemId, 
      contentType: 'marketplace' 
    });
  };

  const handleViewExpense = (expenseId: string) => {
    (navigation as any).navigate('ExpenseDetail', { expenseId });
  };

  const handleViewChore = (choreId: string) => {
    (navigation as any).navigate('EditChore', { choreId });
  };

  const handleViewAllPosts = () => {
    if (!targetUserId) return;
    
    (navigation as any).navigate('MyPosts', { userId: targetUserId });
  };

  const handleViewAllListings = () => {
    if (!targetUserId) return;
    
    (navigation as any).navigate('MyListings', { userId: targetUserId });
  };

  const handleShareProfile = async () => {
    if (!targetUserId) return;

    try {
      const { users } = useProfileStore.getState();
      const targetUser = users.find(u => u.id === targetUserId);
      
      if (!targetUser && !profileContext.isSelf) {
        Alert.alert('Error', 'User information not available');
        return;
      }

      const shareContent = {
        title: profileContext.isSelf ? `${currentUser?.name}'s Profile on Finora` : `${targetUser?.name}'s Profile on Finora`,
        message: profileContext.isSelf 
          ? `Check out my profile on Finora - track expenses with friends! Join me at finora.app`
          : `Check out ${targetUser?.name}'s profile on Finora!`,
        type: 'profile' as any,
        itemId: targetUserId,
        itemTitle: profileContext.isSelf ? `${currentUser?.name}'s Profile` : `${targetUser?.name}'s Profile`,
        itemDescription: targetUser?.preferences?.bio || 'Finora user',
        itemImage: currentUser?.profileImage || targetUser?.profilePicture,
      };

      const success = await advancedFeaturesService.utilities.shareContent(shareContent);
      
      if (success) {
        devConsole.log('✅ Profile shared successfully');
      }
    } catch (error) {
      devConsole.error('❌ Failed to share profile:', error);
      Alert.alert('Error', 'Failed to share profile. Please try again.');
    }
  };

  const handleViewTrustDetails = () => {
    if (!targetUserId) return;

    // Show trust details in a modal or navigate to a details screen
    const { getReliabilityScore } = useCommunityMetaStore.getState();
    const score = getReliabilityScore(targetUserId);
    
    if (score) {
      const details = `
Reliability Score: ${score.score}/100

Split Bill Score: ${score.splitBillScore}/100
Chore Score: ${score.choreScore}/100
Verification Score: ${score.verificationScore}/100

Settlement Rate: ${score.splitBillMetrics.settlementTimeliness}%
Completion Rate: ${score.choreMetrics.completionRate}%
Payment Consistency: ${score.splitBillMetrics.paymentConsistency}%
      `.trim();
      
      Alert.alert(
        'Trust Details',
        details,
        [{ text: 'Close' }]
      );
    } else {
      Alert.alert('Trust Details', 'No trust data available for this user yet.');
    }
  };

  return {
    handleEditProfile,
    handleViewSavedItems,
    handleSendMessage,
    handleSendFriendRequest,
    handleAcceptFriendRequest,
    handleDeclineFriendRequest,
    handleRemoveFriend,
    handleBlockUser,
    handleReportUser,
    handleViewBadge,
    handleViewPost,
    handleViewRoom,
    handleViewMarketplaceItem,
    handleViewExpense,
    handleViewChore,
    handleViewAllPosts,
    handleViewAllListings,
    handleShareProfile,
    handleViewTrustDetails,
  };
};
