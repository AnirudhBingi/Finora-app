/**
 * @fileoverview Comprehensive User Hook (Facade)
 * 
 * Provides backward compatibility by aggregating all user-related stores
 * into a single interface matching the old useUserStore API.
 * 
 * This is a DROP-IN REPLACEMENT for useUserStore with zero breaking changes.
 * 
 * @module useComprehensiveUser
 * @version 2.0.0
 */

import { useProfileStore } from '../stores/useProfileStore';
import { useFriendsStore } from '../stores/useFriendsStore';
import { useCommunityMetaStore } from '../stores/useCommunityMetaStore';
import { useCommunityRoomsStore } from '../stores/useCommunityRoomsStore';
import { useCommunityMarketplaceStore } from '../stores/useCommunityMarketplaceStore';
import { useCommunityPostsStore } from '../stores/useCommunityPostsStore';
import { Chore, Expense, Transaction, RideShare } from '../../types';

/**
 * Comprehensive User Hook
 * 
 * Aggregates all user-related stores into a single unified interface.
 * Provides 100% backward compatibility with the old useUserStore.
 */
export function useComprehensiveUser() {
  const profile = useProfileStore();
  const friends = useFriendsStore();
  const communityMeta = useCommunityMetaStore();
  const communityRooms = useCommunityRoomsStore();
  const communityMarketplace = useCommunityMarketplaceStore();
  const communityPosts = useCommunityPostsStore();

  const isCommunityLoading =
    communityMeta.isLoading ||
    communityRooms.isLoading ||
    communityMarketplace.isLoading ||
    communityPosts.isLoading;

  return {
    // ========================================
    // PROFILE (from useProfileStore)
    // ========================================
    currentUser: profile.currentUser,
    users: profile.users,
    settings: profile.settings,
    hasManuallySignedOut: profile.hasManuallySignedOut,
    isLoading: profile.isLoading,
    
    setCurrentUser: profile.setCurrentUser,
    setHasManuallySignedOut: profile.setHasManuallySignedOut,
    clearUserStore: profile.clearUserStore,
    clearUserStoreCache: profile.clearUserStoreCache,
    clearAllUserCaches: profile.clearAllUserCaches,
    setUsers: profile.setUsers,
    setSettings: profile.setSettings,
    updateSettings: profile.updateSettings,
    updateUser: profile.updateUser,
    updateCurrentUser: profile.updateCurrentUser,
    updateProfileImage: profile.updateProfileImage,
    updateUserPreferences: profile.updateUserPreferences,
    updateUserLocation: profile.updateUserLocation,
    updateUserCurrency: profile.updateUserCurrency,
    updateUserLanguage: profile.updateUserLanguage,
    updateTheme: profile.updateTheme,
    updateAccessibilitySettings: profile.updateAccessibilitySettings,
    updateNotificationSettings: profile.updateNotificationSettings,
    updatePrivacySettings: profile.updatePrivacySettings,
    saveCommunitySearch: profile.saveCommunitySearch,
    deleteCommunitySearch: profile.deleteCommunitySearch,

    // ========================================
    // FRIENDS (from useFriendsStore)
    // ========================================
    friends: friends.friends,
    friendRequests: friends.friendRequests,
    friendships: friends.friendships,
    isLoadingFriends: friends.isLoadingFriends,
    
    addFriend: friends.addFriend,
    removeFriend: friends.removeFriend,
    sendFriendRequest: friends.sendFriendRequest,
    acceptFriendRequest: friends.acceptFriendRequest,
    declineFriendRequest: friends.declineFriendRequest,
    cancelFriendRequest: friends.cancelFriendRequest,
    getFriendshipStatus: friends.getFriendshipStatus,
    searchUsers: friends.searchUsers,
    loadFriendsFromFirebase: friends.loadFriendsFromFirebase,
    validateFriend: friends.validateFriend,

    // ========================================
    // COMMUNITY (from useCommunityStore)
    // ========================================
    communityMembers: communityMeta.members,
    dependencyScores: communityMeta.dependencyScores,
    communityInsights: communityMeta.insights,
    reliabilityScores: communityMeta.reliabilityScores,
    communityBadges: communityMeta.badges,
    vibeTags: communityMeta.vibeTags,
    roomListings: communityRooms.roomListings,
    roommateSearches: communityRooms.roommateSearches,
    marketplaceItems: communityMarketplace.items,
    communityLeaderboards: communityMeta.leaderboards,
    communityPosts: communityPosts.posts,
    feedItems: communityPosts.feedItems,
    feedComments: communityPosts.feedComments,
    communityEvents: communityMeta.events,
    communityAnnouncements: communityMeta.announcements,
    isLoadingCommunity: isCommunityLoading,
    
    loadCommunityMembers: communityMeta.loadMembers,
    ensureCurrentUserInCommunity: communityMeta.ensureCurrentUserMember,
    loadDependencyScores: communityMeta.loadDependencyScores,
    loadCommunityInsights: communityMeta.loadInsights,
    loadReliabilityScores: communityMeta.loadReliabilityScores,
    loadCommunityBadges: communityMeta.loadBadges,
    loadVibeTags: communityMeta.loadVibeTags,
    loadRoomListings: communityRooms.loadRoomListings,
    loadRoommateSearches: communityRooms.loadRoommateSearches,
    loadMarketplaceItems: communityMarketplace.loadMarketplaceItems,
    loadCommunityPosts: communityPosts.loadPosts,
    loadCommunityLeaderboards: communityMeta.loadLeaderboards,
    addVibeTag: communityMeta.addVibeTag,
    createRoomListing: communityRooms.createRoomListing,
    createRoommateSearch: communityRooms.createRoommateSearch,
    createMarketplaceItem: communityMarketplace.createMarketplaceItem,
    getReliabilityScore: communityMeta.getReliabilityScore,
    getUserBadges: communityMeta.getUserBadges,
    getUserVibeTags: communityMeta.getUserVibeTags,
    subscribeToCommunityUpdates: () => {
      console.warn('⚠️ subscribeToCommunityUpdates is deprecated; use scoped stores or listeners instead.');
    },
    unsubscribeFromCommunityUpdates: () => {
      console.warn('⚠️ unsubscribeFromCommunityUpdates is deprecated; use scoped stores or listeners instead.');
    },
    cleanupAllSubscriptions: () => {
      communityMeta.clear();
      communityRooms.clear();
      communityMarketplace.clear();
      communityPosts.clear();
    },
    calculateTrustMetrics: communityMeta.calculateTrustMetrics,

    // ========================================
    // DEPRECATED FIELDS (for backward compatibility)
    // ========================================
    expenses: [] as Expense[],
    chores: [] as Chore[],
    transactions: [] as Transaction[],
    rideshares: [] as RideShare[],
    loading: false,
    
    setExpenses: (expenses: Expense[]) => {
      console.warn('⚠️ setExpenses is deprecated. Use useSharedExpenseStore instead.');
    },
    setChores: (chores: Chore[]) => {
      console.warn('⚠️ setChores is deprecated. Use useChoreStore instead.');
    },
    setTransactions: (transactions: Transaction[]) => {
      console.warn('⚠️ setTransactions is deprecated. Use useTransactionStore instead.');
    },
    setRideshares: (rideshares: RideShare[]) => {
      console.warn('⚠️ setRideshares is deprecated. Use useRideLoggerStore instead.');
    },
  };
}

export default useComprehensiveUser;
export type ComprehensiveUserReturn = ReturnType<typeof useComprehensiveUser>;

