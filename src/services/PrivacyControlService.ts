import { User, FriendRequest, CommunityPost, MarketplaceItem, RoomListing, RoommateSearch, CommunityEvent } from '../types';
import { useUserStore } from '../state/useUserStore';

export interface PrivacyLevel {
  level: 'public' | 'friends' | 'private';
  description: string;
}

export interface DataAccessRules {
  // User profile data access
  canViewProfile: boolean;
  canViewContactInfo: boolean;
  canViewReliabilityScore: boolean;
  canViewActivityStats: boolean;
  canViewListings: boolean;
  
  // Community content access
  canViewPosts: boolean;
  canViewMarketplace: boolean;
  canViewRooms: boolean;
  canViewRoommates: boolean;
  canViewEvents: boolean;
  
  // Interaction permissions
  canSendFriendRequest: boolean;
  canMessage: boolean;
  canViewOnlineStatus: boolean;
}

export class PrivacyControlService {
  private static instance: PrivacyControlService;
  
  public static getInstance(): PrivacyControlService {
    if (!PrivacyControlService.instance) {
      PrivacyControlService.instance = new PrivacyControlService();
    }
    return PrivacyControlService.instance;
  }

  /**
   * Determine what data a user can access about another user
   */
  async getDataAccessRules(
    viewerId: string,
    targetUserId: string,
    targetUser: User
  ): Promise<DataAccessRules> {
    try {
      // Get viewer's data
      const { friends, currentUser } = useUserStore.getState();
      const isViewingSelf = viewerId === targetUserId;
      const isFriend = friends.some(f => f.id === targetUserId);
      
      // Get target user's privacy settings
      const privacySettings = await this.getUserPrivacySettings(targetUserId);
      
      if (isViewingSelf) {
        return this.getSelfAccessRules();
      }
      
      if (isFriend) {
        return this.getFriendAccessRules(privacySettings);
      }
      
      return this.getPublicAccessRules(privacySettings);
    } catch (error) {
      console.error('Error getting data access rules:', error);
      return this.getMinimalAccessRules();
    }
  }

  /**
   * Check if user can view specific community content
   */
  async canViewCommunityContent(
    viewerId: string,
    content: CommunityPost | MarketplaceItem | RoomListing | RoommateSearch | CommunityEvent,
    contentType: 'post' | 'marketplace' | 'room' | 'roommate' | 'event'
  ): Promise<boolean> {
    try {
      const { friends } = useUserStore.getState();
      const isFriend = friends.some(f => f.id === content.userId);
      const isOwner = viewerId === content.userId;
      
      if (isOwner) return true;
      
      // Check if content is public
      if (content.isPublic !== false) return true;
      
      // Check if content is shared with friends only
      if (isFriend && content.isPublic === false) return true;
      
      return false;
    } catch (error) {
      console.error('Error checking community content access:', error);
      return false;
    }
  }

  /**
   * Filter user data based on access rules
   */
  filterUserData(user: User, accessRules: DataAccessRules): Partial<User> {
    const filteredUser: Partial<User> = {
      id: user.id,
      name: user.name,
      profileImage: user.profileImage,
    };

    // Add contact info if allowed
    if (accessRules.canViewContactInfo) {
      filteredUser.email = user.email;
      filteredUser.phone = user.phone;
      filteredUser.location = user.location;
    }

    // Add detailed location if allowed
    if (accessRules.canViewContactInfo) {
      filteredUser.detailedLocation = user.detailedLocation;
    }

    // Add verification status if allowed
    if (accessRules.canViewProfile) {
      filteredUser.verificationStatus = user.verificationStatus;
      filteredUser.isPremium = user.isPremium;
    }

    return filteredUser;
  }

  /**
   * Check if user can send friend request
   */
  async canSendFriendRequest(fromUserId: string, toUserId: string): Promise<boolean> {
    try {
      const { friends, friendRequests } = useUserStore.getState();
      
      // Can't send to self
      if (fromUserId === toUserId) return false;
      
      // Can't send if already friends
      if (friends.some(f => f.id === toUserId)) return false;
      
      // Can't send if already pending
      if (friendRequests.some(r => 
        r.fromUserId === fromUserId && 
        r.toUserId === toUserId && 
        r.status === 'pending'
      )) return false;
      
      // Check target user's privacy settings
      const privacySettings = await this.getUserPrivacySettings(toUserId);
      return privacySettings.allowFriendRequests;
    } catch (error) {
      console.error('Error checking friend request permission:', error);
      return false;
    }
  }

  /**
   * Get user's privacy settings
   */
  private async getUserPrivacySettings(userId: string): Promise<any> {
    try {
      // This would integrate with SettingsService
      // For now, return default settings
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

  /**
   * Self access rules - can see everything
   */
  private getSelfAccessRules(): DataAccessRules {
    return {
      canViewProfile: true,
      canViewContactInfo: true,
      canViewReliabilityScore: false, // Don't show own score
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

  /**
   * Friend access rules - can see most data
   */
  private getFriendAccessRules(privacySettings: any): DataAccessRules {
    return {
      canViewProfile: true,
      canViewContactInfo: privacySettings.shareExpenses || privacySettings.shareChores,
      canViewReliabilityScore: privacySettings.shareExpenses || privacySettings.shareChores,
      canViewActivityStats: privacySettings.shareExpenses || privacySettings.shareChores,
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

  /**
   * Public access rules - limited data
   */
  private getPublicAccessRules(privacySettings: any): DataAccessRules {
    return {
      canViewProfile: privacySettings.showInCommunityDirectory,
      canViewContactInfo: false,
      canViewReliabilityScore: false,
      canViewActivityStats: false,
      canViewListings: privacySettings.showInCommunityDirectory,
      canViewPosts: true, // Public posts are visible
      canViewMarketplace: true, // Public marketplace items are visible
      canViewRooms: true, // Public room listings are visible
      canViewRoommates: true, // Public roommate searches are visible
      canViewEvents: true, // Public events are visible
      canSendFriendRequest: privacySettings.allowFriendRequests,
      canMessage: false,
      canViewOnlineStatus: false,
    };
  }

  /**
   * Minimal access rules - fallback
   */
  private getMinimalAccessRules(): DataAccessRules {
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
}
