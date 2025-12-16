import { User, FriendRequest, CommunityPost, MarketplaceItem, RoomListing, RoommateSearch, CommunityEvent } from '../types';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';

export interface PrivacyLevel {
  level: 'public' | 'friends' | 'private';
  description: string;
}

export interface DataAccessRules {
  canViewProfile: boolean;
  canViewContactInfo: boolean;
  canViewReliabilityScore: boolean;
  canViewActivityStats: boolean;
  canViewListings: boolean;
  canViewPosts: boolean;
  canViewMarketplace: boolean;
  canViewRooms: boolean;
  canViewRoommates: boolean;
  canViewEvents: boolean;
  canSendFriendRequest: boolean;
  canMessage: boolean;
  canViewOnlineStatus: boolean;
}

export async function getDataAccessRules(
  viewerId: string,
  targetUserId: string,
  targetUser: User
): Promise<DataAccessRules> {
  try {
    const { friends } = useFriendsStore.getState();
    const isViewingSelf = viewerId === targetUserId;
    const isFriend = friends.some(f => f.id === targetUserId);
    const privacySettings = await getUserPrivacySettings(targetUserId);

    if (isViewingSelf) {
      return getSelfAccessRules();
    }

    if (isFriend) {
      return getFriendAccessRules(privacySettings);
    }

    return getPublicAccessRules(privacySettings);
  } catch (error) {
    console.error('Error getting data access rules:', error);
    return getMinimalAccessRules();
  }
}

export async function canViewCommunityContent(
  viewerId: string,
  content: CommunityPost | MarketplaceItem | RoomListing | RoommateSearch | CommunityEvent,
  contentType: 'post' | 'marketplace' | 'room' | 'roommate' | 'event'
): Promise<boolean> {
  try {
    const { friends } = useFriendsStore.getState();
    
    // Handle different content types with different property names
    const contentUserId = 'userId' in content ? content.userId : 
                         'organizerId' in content ? content.organizerId : 
                         viewerId; // Fallback for CommunityEvent
    const isFriend = friends.some(f => f.id === contentUserId);
    const isOwner = viewerId === contentUserId;

    if (isOwner) {
      return true;
    }

    // Handle isPublic property (not all types have it)
    const isPublic = 'isPublic' in content ? content.isPublic !== false : true;
    if (isPublic) {
      return true;
    }

    if (isFriend && 'isPublic' in content && content.isPublic === false) {
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error checking community content access:', error);
    return false;
  }
}

export function filterUserData(user: User, accessRules: DataAccessRules): Partial<User> {
  const filteredUser: Partial<User> = {
    id: user.id,
    name: user.name,
    profileImage: user.profileImage,
  };

  if (accessRules.canViewContactInfo) {
    filteredUser.email = user.email;
    filteredUser.phone = user.phone;
    filteredUser.location = user.location;
    filteredUser.detailedLocation = user.detailedLocation;
  }

  if (accessRules.canViewProfile) {
    filteredUser.verificationStatus = user.verificationStatus;
    filteredUser.isPremium = user.isPremium;
  }

  return filteredUser;
}

export async function canSendFriendRequest(fromUserId: string, toUserId: string): Promise<boolean> {
  try {
    const { friends, friendRequests } = useFriendsStore.getState();

    if (fromUserId === toUserId) {
      return false;
    }

    if (friends.some(f => f.id === toUserId)) {
      return false;
    }

    if (
      friendRequests.some(
        (r: FriendRequest) => r.fromUserId === fromUserId && r.toUserId === toUserId && r.status === 'pending'
      )
    ) {
      return false;
    }

    const privacySettings = await getUserPrivacySettings(toUserId);
    return privacySettings.allowFriendRequests;
  } catch (error) {
    console.error('Error checking friend request permission:', error);
    return false;
  }
}

async function getUserPrivacySettings(userId: string): Promise<any> {
  try {
    // Placeholder for integration with saved settings
    return {
      allowFriendRequests: true,
      showOnlineStatus: true,
      showInCommunityDirectory: true,
      allowSearchByEmailName: true,
      shareExpenses: true,
      shareChores: true,
      shareBudgets: false,
    };
  } catch (error) {
    console.error('Error getting privacy settings:', error);
    return {
      allowFriendRequests: true,
      showOnlineStatus: false,
      showInCommunityDirectory: false,
      allowSearchByEmailName: false,
      shareExpenses: false,
      shareChores: false,
      shareBudgets: false,
    };
  }
}

function getSelfAccessRules(): DataAccessRules {
  return {
    canViewProfile: true,
    canViewContactInfo: true,
    canViewReliabilityScore: false,
    canViewActivityStats: true,
    canViewListings: true,
    canViewPosts: true,
    canViewMarketplace: true,
    canViewRooms: true,
    canViewRoommates: true,
    canViewEvents: true,
    canSendFriendRequest: false,
    canMessage: false,
    canViewOnlineStatus: false,
  };
}

function getFriendAccessRules(privacySettings: any): DataAccessRules {
  const canShareDetails = privacySettings.shareExpenses || privacySettings.shareChores;

  return {
    canViewProfile: true,
    canViewContactInfo: canShareDetails,
    canViewReliabilityScore: canShareDetails,
    canViewActivityStats: canShareDetails,
    canViewListings: true,
    canViewPosts: true,
    canViewMarketplace: true,
    canViewRooms: true,
    canViewRoommates: true,
    canViewEvents: true,
    canSendFriendRequest: false,
    canMessage: true,
    canViewOnlineStatus: privacySettings.showOnlineStatus,
  };
}

function getPublicAccessRules(privacySettings: any): DataAccessRules {
  return {
    canViewProfile: privacySettings.showInCommunityDirectory,
    canViewContactInfo: false,
    canViewReliabilityScore: false,
    canViewActivityStats: false,
    canViewListings: privacySettings.showInCommunityDirectory,
    canViewPosts: true,
    canViewMarketplace: true,
    canViewRooms: true,
    canViewRoommates: true,
    canViewEvents: true,
    canSendFriendRequest: privacySettings.allowFriendRequests,
    canMessage: false,
    canViewOnlineStatus: false,
  };
}

function getMinimalAccessRules(): DataAccessRules {
  return {
    canViewProfile: false,
    canViewContactInfo: false,
    canViewReliabilityScore: false,
    canViewActivityStats: false,
    canViewListings: false,
    canViewPosts: false,
    canViewMarketplace: false,
    canViewRooms: false,
    canViewRoommates: false,
    canViewEvents: false,
    canSendFriendRequest: false,
    canMessage: false,
    canViewOnlineStatus: false,
  };
}

export const privacyControlService = {
  getDataAccessRules,
  canViewCommunityContent,
  filterUserData,
  canSendFriendRequest,
};

