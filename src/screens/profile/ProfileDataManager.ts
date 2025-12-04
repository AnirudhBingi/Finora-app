/**
 * Profile Data Management
 * 
 * Handles all data loading, state management, and data processing
 * for the user profile screen.
 */

import { useState, useMemo, useEffect } from 'react';
import { useProfileStore } from '../../state/stores/useProfileStore';
import { useFriendsStore } from '../../state/stores/useFriendsStore';
import { useAuthStore } from '../../state/useAuthStore';
import { useSharedExpenseStore } from '../../state/stores/useSharedExpenseStore';
import { useGroupStore } from '../../state/stores/useGroupStore';
import { useChoreStore } from '../../state/useChoreStore';
import { useCommunityMetaStore } from '../../state/stores/useCommunityMetaStore';
import { useCommunityRoomsStore } from '../../state/stores/useCommunityRoomsStore';
import { useCommunityMarketplaceStore } from '../../state/stores/useCommunityMarketplaceStore';
import { useCommunityPostsStore } from '../../state/stores/useCommunityPostsStore';
import { loadCommunityOverview } from '../../state/stores/communityDataLoader';
import { User, CommunityBadge, ReliabilityScore } from '../../types';
import { devConsole } from '../../utils/consoleCleanup';
import { communityFriendsOperations } from '../../features/community/friendsOperations';

export interface ProfileDataState {
  // User data
  targetUser: User | null;
  friendshipStatus: {
    status: 'self' | 'friends' | 'pending_sent' | 'pending_received' | 'none';
    requestId?: string;
  };
  
  // Community data
  userReliabilityScore: ReliabilityScore | undefined;
  userBadges: CommunityBadge[];
  userVibeTags: any[];
  userRooms: any[];
  userItems: any[];
  userPosts: any[];
  
  // Activity data
  userExpenses: any[];
  userChores: any[];
  userGroups: any[];
  mutualFriends: User[];
  
  // UI state
  refreshing: boolean;
}

export interface ProfileDataActions {
  onRefresh: () => Promise<void>;
  getFriendshipStatus: (targetUserId: string | undefined) => {
    status: 'self' | 'friends' | 'pending_sent' | 'pending_received' | 'none';
    requestId?: string;
  };
}

export const useProfileDataManager = (targetUserId: string | undefined) => {
  // Subscribe to users array to ensure reactivity when users are added
  const users = useProfileStore((state) => state.users);
  const { friends, friendRequests } = useFriendsStore();
  
  // Use useAuthStore for currentUser - it's the source of truth for auth
  const { currentUser: authCurrentUser } = useAuthStore();
  
  const {
    reliabilityScores,
    badges: communityBadges,
    vibeTags,
  } = useCommunityMetaStore();
  const { roomListings } = useCommunityRoomsStore();
  const { items: marketplaceItems } = useCommunityMarketplaceStore();
  const { posts: communityPosts } = useCommunityPostsStore();
  
  const { calculateTrustMetrics } = useCommunityMetaStore();
  const { expenses } = useSharedExpenseStore();
  const { groups } = useGroupStore();
  const { chores } = useChoreStore();
  
  const [refreshing, setRefreshing] = useState(false);
  const { getUserById } = useProfileStore();

  // Fetch user if targetUserId is provided but user not found in store
  useEffect(() => {
    async function fetchUserIfNeeded() {
      if (!targetUserId || targetUserId === authCurrentUser?.id) {
        return; // Don't fetch if viewing own profile
      }
      
      const foundUser = users.find(u => u.id === targetUserId);
      if (!foundUser) {
        // User not in store, fetch it
        try {
          const fetchedUser = await getUserById(targetUserId);
          if (fetchedUser) {
            // User will be added to store by getUserById
            devConsole.log('✅ Fetched user for profile:', fetchedUser.name);
          }
        } catch (error) {
          devConsole.error('❌ Failed to fetch user:', error);
        }
      }
    }
    
    fetchUserIfNeeded();
  }, [targetUserId, users, authCurrentUser?.id, getUserById]);

  // Helper function to get friendship status
  const getFriendshipStatus = (targetUserId: string | undefined) => {
    // If no targetUserId provided, it's the self-profile
    if (!targetUserId) {
      return { status: 'self' as const, requestId: undefined };
    }
    
    // If current user is viewing their own profile
    if (!authCurrentUser || targetUserId === authCurrentUser.id) {
      return { status: 'self' as const, requestId: undefined };
    }

    // Check if already friends
    const isFriend = friends.some(f => f.id === targetUserId);
    if (isFriend) return { status: 'friends' as const, requestId: undefined };

    // Check for pending requests
    const sentRequest = friendRequests.find(
      r => r.fromUserId === authCurrentUser.id && r.toUserId === targetUserId && r.status === 'pending'
    );
    if (sentRequest) return { status: 'pending_sent' as const, requestId: sentRequest.id };

    const receivedRequest = friendRequests.find(
      r => r.fromUserId === targetUserId && r.toUserId === authCurrentUser.id && r.status === 'pending'
    );
    if (receivedRequest) return { status: 'pending_received' as const, requestId: receivedRequest.id };

    return { status: 'none' as const, requestId: undefined };
  };

  // Get target user
  // Only fall back to authCurrentUser if targetUserId is undefined (viewing own profile)
  // If targetUserId is provided but user not found, return null (will need to fetch)
  const targetUser = targetUserId 
    ? (users.find(u => u.id === targetUserId) || null)
    : authCurrentUser;
  
  // Get friendship status
  const friendshipStatus = getFriendshipStatus(targetUserId);
  
  // Create profile context
  const profileContext = {
    isSelf: friendshipStatus.status === 'self',
    isFriend: friendshipStatus.status === 'friends',
    isPendingSent: friendshipStatus.status === 'pending_sent',
    isPendingReceived: friendshipStatus.status === 'pending_received',
    canSendRequest: friendshipStatus.status === 'none',
  };

  // Get effective user ID - use targetUserId if provided, otherwise currentUser for self-profile
  const effectiveUserId = targetUserId || authCurrentUser?.id;

  // State for reliability score (may need to fetch separately)
  const [fetchedReliabilityScore, setFetchedReliabilityScore] = useState<ReliabilityScore | null>(null);

  // Get user-specific data from store
  const storeReliabilityScore = reliabilityScores.find(s => s.userId === effectiveUserId);
  
  // Use fetched score if store doesn't have it
  const userReliabilityScore = storeReliabilityScore || fetchedReliabilityScore;

  // Fetch reliability score if not in store and targetUserId is provided
  useEffect(() => {
    async function fetchReliabilityScoreIfNeeded() {
      if (!effectiveUserId || !targetUserId || targetUserId === authCurrentUser?.id) {
        return; // Don't fetch for self or if no target user
      }
      
      // If score not in store, fetch it
      if (!storeReliabilityScore) {
        try {
          const { advancedFeaturesService } = await import('../../services/facade/advancedFeaturesService');
          const score = await advancedFeaturesService.reliability.scores.get(effectiveUserId);
          if (score) {
            setFetchedReliabilityScore(score);
            // Also add to store for future use (avoid duplicates)
            const { useCommunityMetaStore } = await import('../../state/stores/useCommunityMetaStore');
            const store = useCommunityMetaStore.getState();
            const existingScore = store.reliabilityScores.find(s => s.userId === effectiveUserId);
            if (!existingScore) {
              useCommunityMetaStore.setState((state) => ({
                reliabilityScores: [...state.reliabilityScores, score]
              }));
            }
          }
        } catch (error) {
          devConsole.warn('⚠️ Failed to fetch reliability score for user:', error);
        }
      }
    }
    
    fetchReliabilityScoreIfNeeded();
  }, [effectiveUserId, targetUserId, authCurrentUser?.id, storeReliabilityScore]);
  const userBadges = communityBadges.filter(b => b.userId === effectiveUserId);
  const userVibeTags = vibeTags.filter(t => t.userId === effectiveUserId);
  const userRooms = roomListings.filter(r => r.userId === effectiveUserId);
  const userItems = marketplaceItems.filter(i => i.userId === effectiveUserId);
  const userPosts = communityPosts.filter(p => p.userId === effectiveUserId);
  
  // Get activity data
  const safeExpenses = Array.isArray(expenses) ? expenses.filter(Boolean) : [];
  const safeChores = Array.isArray(chores) ? chores.filter(Boolean) : [];
  const safeGroups = Array.isArray(groups) ? groups.filter(Boolean) : [];

  const userExpenses = safeExpenses.filter(e => effectiveUserId && (e.createdBy === effectiveUserId || e.splitBetween.includes(effectiveUserId)));
  const userChores = safeChores.filter(c => effectiveUserId && (c.assignedTo === effectiveUserId || c.createdBy === effectiveUserId));
  const userGroups = safeGroups.filter(g => effectiveUserId && g.members.includes(effectiveUserId));
  
  // Calculate mutual friends
  const [mutualFriends, setMutualFriends] = useState<User[]>([]);

  useEffect(() => {
    async function computeMutuals() {
      try {
        if (!targetUserId || !authCurrentUser) {
          setMutualFriends([]);
          return;
        }

        // Current user's friends are already User[] in store
        const currentUserFriends = friends;
        const currentUserFriendIds = new Set(currentUserFriends.map(u => u.id));

        // Fetch target user's friendships and extract friendIds
        const targetFriendships: any[] = await communityFriendsOperations.getFriendsList(targetUserId);
        const targetFriendIds = new Set(
          (targetFriendships || [])
            .map((f: any) => f.friendId)
            .filter((id: any) => typeof id === 'string')
        );

        // Intersection of IDs, then map back to User objects we already have
        const mutual = currentUserFriends.filter(u => targetFriendIds.has(u.id));
        setMutualFriends(mutual);
      } catch (error) {
        devConsole.error('❌ Failed to compute mutual friends:', error);
        setMutualFriends([]);
      }
    }

    computeMutuals();
  }, [targetUserId, authCurrentUser?.id, friends]);

  // Actions
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      // Refresh all data from Firebase
      await loadCommunityOverview({ forceRefresh: true });
      // Add other data refresh calls here if needed
    } catch (error) {
      devConsole.error('❌ Failed to refresh profile data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  return {
    // State
    targetUser,
    friendshipStatus,
    profileContext,
    userReliabilityScore,
    userBadges,
    userVibeTags,
    userRooms,
    userItems,
    userPosts,
    userExpenses,
    userChores,
    userGroups,
    mutualFriends,
    refreshing,
    
    // Actions
    onRefresh,
    getFriendshipStatus,
  };
};
