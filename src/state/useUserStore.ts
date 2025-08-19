import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  User,
  Expense,
  Chore,
  Transaction,
  RideShare,
  ReliabilityScore,
  CommunityBadge,
  VibeTag,
  RoomListing,
  RoommateSearch,
  MarketplaceItem,
  CommunityLeaderboard,
  FriendRequest,
  FriendshipStatus,
  Friendship,
  CommunityMember,
  DependencyScore,
  CommunityInsight,
  CommunityPost,
  FeedItem,
  FeedComment,
  CommunityEvent,
  CommunityAnnouncement,
} from "../types";
import { ReliabilityScoreService } from "../services/reliabilityScoreService";
import { BadgeService } from "../services/badgeService";
import { MarketplaceService } from "../services/marketplaceService";
import { UnifiedCommunityService } from "../services/UnifiedCommunityService";
import dataSyncService from "../services/dataSyncService";

// Lazy load dataSyncService to prevent module-level Firebase initialization
function getDataSyncService() {
  return dataSyncService;
}

interface UserState {
  // Existing state
  currentUser: User | null;
  users: User[];
  expenses: Expense[];
  chores: Chore[];
  transactions: Transaction[];
  rideshares: RideShare[];

  // Settings
  settings: {
    theme: "light" | "dark";
    currency: string;
    language: string;
    notifications: boolean;
    primaryCurrency: string;
    homeCurrency: string;
    privacy: {
      shareExpenses: boolean;
      shareLocation: boolean;
      shareProfile: boolean;
      shareBudgets: boolean;
    };
    accessibility?: {
      fontScale: "small" | "medium" | "large";
      reduceMotion: boolean;
      highContrast: boolean;
      haptics: boolean;
    };
    communityPreferences?: {
      defaultCity?: string;
      defaultTab?: "feed" | "members" | "leaderboard" | "marketplace" | "rooms";
      savedSearches?: Array<{
        id: string;
        name: string;
        tab: "feed" | "members" | "leaderboard" | "marketplace" | "rooms";
        filters: any;
      }>;
    };
  };

  // Friends and relationships
  friends: User[];
  friendRequests: FriendRequest[];
  friendships: Friendship[];

  // Community features state
  communityMembers: CommunityMember[];
  dependencyScores: DependencyScore[];
  communityInsights: CommunityInsight[];
  reliabilityScores: ReliabilityScore[];
  communityBadges: CommunityBadge[];
  vibeTags: VibeTag[];
  roomListings: RoomListing[];
  roommateSearches: RoommateSearch[];
  marketplaceItems: MarketplaceItem[];
  communityLeaderboards: CommunityLeaderboard[];

  // Community feed state
  communityPosts: CommunityPost[];
  feedItems: FeedItem[];
  feedComments: FeedComment[];
  communityEvents: CommunityEvent[];
  communityAnnouncements: CommunityAnnouncement[];

  // Loading states
  isLoading: boolean;
  isLoadingCommunity: boolean;
  isLoadingFriends: boolean;
  loading: boolean;
  // Auth UX flags
  hasManuallySignedOut: boolean;

  // Actions
  setCurrentUser: (user: User | null) => void;
  setHasManuallySignedOut: (value: boolean) => void;
  setUsers: (users: User[]) => void;
  setExpenses: (expenses: Expense[]) => void;
  setChores: (chores: Chore[]) => void;
  setTransactions: (transactions: Transaction[]) => void;
  setRideshares: (rideshares: RideShare[]) => void;
  setSettings: (settings: Partial<UserState["settings"]>) => void;
  saveCommunitySearch: (payload: {
    name: string;
    tab: "feed" | "members" | "leaderboard" | "marketplace" | "rooms";
    filters: any;
  }) => void;
  deleteCommunitySearch: (id: string) => void;

  // Friends actions
  addFriend: (friend: User) => void;
  removeFriend: (friendId: string) => void;
  sendFriendRequest: (toUserId: string, message?: string) => Promise<void>;
  acceptFriendRequest: (requestId: string) => Promise<void>;
  declineFriendRequest: (requestId: string) => Promise<void>;
  cancelFriendRequest: (requestId: string) => Promise<void>;
  getFriendshipStatus: (userId: string) => FriendshipStatus;
  searchUsers: (query: string) => Promise<User[]>;
  loadFriendsFromFirebase: () => Promise<void>;
  validateFriend: (friendId: string) => Promise<boolean>;

  // Community actions
  loadCommunityMembers: () => Promise<void>;
  ensureCurrentUserInCommunity: () => Promise<void>;
  loadDependencyScores: () => Promise<void>;
  loadCommunityInsights: () => Promise<void>;
  loadReliabilityScores: () => Promise<void>;
  loadCommunityBadges: () => Promise<void>;
  loadVibeTags: () => Promise<void>;
  loadRoomListings: () => Promise<void>;
  loadRoommateSearches: () => Promise<void>;
  loadMarketplaceItems: () => Promise<void>;
  loadCommunityLeaderboards: () => Promise<void>;

  // Community creation actions
  addVibeTag: (tag: Omit<VibeTag, "id">) => Promise<void>;
  createRoomListing: (listing: Omit<RoomListing, "id">) => Promise<void>;
  createRoommateSearch: (search: Omit<RoommateSearch, "id">) => Promise<void>;
  createMarketplaceItem: (item: Omit<MarketplaceItem, "id">) => Promise<void>;

  // Getters
  getReliabilityScore: (userId: string) => ReliabilityScore | null;
  getUserBadges: (userId: string) => CommunityBadge[];
  getUserVibeTags: (userId: string) => VibeTag[];

  // Real-time subscriptions
  subscribeToCommunityUpdates: () => void;
  unsubscribeFromCommunityUpdates: () => void;
}

// Store subscriptions for cleanup
let communitySubscriptions: (() => void)[] = [];

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      // Initial state
      currentUser: null,
      users: [],
      expenses: [],
      chores: [],
      transactions: [],
      rideshares: [],
      settings: {
        theme: "light",
        currency: "USD",
        language: "en",
        notifications: true,
        primaryCurrency: "USD",
        homeCurrency: "USD",
        privacy: {
          shareExpenses: true,
          shareLocation: false,
          shareProfile: true,
          shareBudgets: false,
        },
        accessibility: {
          fontScale: "medium",
          reduceMotion: false,
          highContrast: false,
          haptics: true,
        },
        communityPreferences: {
          defaultCity: undefined,
          defaultTab: "feed",
          savedSearches: [],
        },
      },
      friends: [],
      friendRequests: [],
      friendships: [],
      communityMembers: [],
      dependencyScores: [],
      communityInsights: [],
      reliabilityScores: [],
      communityBadges: [],
      vibeTags: [],
      roomListings: [],
      roommateSearches: [],
      marketplaceItems: [],
      communityLeaderboards: [],

      // Community feed state
      communityPosts: [],
      feedItems: [],
      feedComments: [],
      communityEvents: [],
      communityAnnouncements: [],

      isLoading: false,
      isLoadingCommunity: false,
      isLoadingFriends: false,
      loading: false,
      hasManuallySignedOut: false,

      // Existing actions
      setCurrentUser: (user) => set({ currentUser: user }),
      setHasManuallySignedOut: (value) => set({ hasManuallySignedOut: value }),
      setUsers: (users) => set({ users }),
      setExpenses: (expenses) => set({ expenses }),
      setChores: (chores) => set({ chores }),
      setTransactions: (transactions) => set({ transactions }),
      setRideshares: (rideshares) => set({ rideshares }),
      setSettings: (settings) => set((state) => ({ settings: { ...state.settings, ...settings } })),
      saveCommunitySearch: (payload: {
        name: string;
        tab: "feed" | "members" | "leaderboard" | "marketplace" | "rooms";
        filters: any;
      }) => {
        const { settings } = get();
        const next = {
          ...(settings.communityPreferences || { savedSearches: [], defaultCity: undefined, defaultTab: "feed" }),
          savedSearches: [
            ...(settings.communityPreferences?.savedSearches || []),
            { id: Date.now().toString(), ...payload },
          ],
        };
        set({ settings: { ...settings, communityPreferences: next } });
      },
      deleteCommunitySearch: (id: string) => {
        const { settings } = get();
        const next = {
          ...(settings.communityPreferences || { savedSearches: [], defaultCity: undefined, defaultTab: "feed" }),
          savedSearches: (settings.communityPreferences?.savedSearches || []).filter((s) => s.id !== id),
        };
        set({ settings: { ...settings, communityPreferences: next } });
      },

      // Friends actions
      addFriend: (friend) => {
        set((state) => ({
          friends: [...state.friends.filter((f) => f.id !== friend.id), friend],
        }));
      },

      removeFriend: (friendId) => {
        set((state) => ({
          friends: state.friends.filter((f) => f.id !== friendId),
        }));
      },

      sendFriendRequest: async (toUserId, message) => {
        const { currentUser } = get();
        if (!currentUser) throw new Error("No current user");

        const tempRequest: FriendRequest = {
          id: Date.now().toString(),
          fromUserId: currentUser.id,
          fromUserName: currentUser.name,
          fromUserEmail: currentUser.email,
          toUserId,
          toUserName: "", // Will be filled when we find the user
          toUserEmail: "",
          status: "pending",
          message: message || `Hi! I'd like to add you as a friend on BillChop.`,
          createdAt: new Date(),
        };

        // Find the target user
        const targetUser = get().users.find((u) => u.id === toUserId);
        if (targetUser) {
          tempRequest.toUserName = targetUser.name;
          tempRequest.toUserEmail = targetUser.email;
        }

        set((state) => ({
          friendRequests: [...state.friendRequests, tempRequest],
          isLoading: true,
        }));

        try {
          const firebaseId = await getDataSyncService().createFriendRequest(tempRequest);

          // Update the request with the Firebase-generated ID
          set((state) => ({
            friendRequests: state.friendRequests.map((r) => (r.id === tempRequest.id ? { ...r, id: firebaseId } : r)),
            isLoading: false,
          }));
        } catch (error) {
          set((state) => ({
            friendRequests: state.friendRequests.filter((r) => r.id !== tempRequest.id),
            isLoading: false,
          }));
          console.warn("⚠️ Failed to send friend request:", error);
          throw error;
        }
      },

      acceptFriendRequest: async (requestId) => {
        const request = get().friendRequests.find((r) => r.id === requestId);
        if (!request) throw new Error("Friend request not found");

        const { currentUser } = get();
        if (!currentUser) throw new Error("No current user");

        set((state) => ({
          friendRequests: state.friendRequests.map((r) =>
            r.id === requestId ? { ...r, status: "accepted" as const, respondedAt: new Date() } : r,
          ),
          isLoading: true,
        }));

        try {
          await getDataSyncService().updateFriendRequest(requestId, {
            status: "accepted",
            respondedAt: new Date(),
          });

          // Create friendship in Firebase
          await getDataSyncService().createSimpleFriendship(currentUser.id, request.fromUserId, "accepted");
          await getDataSyncService().createSimpleFriendship(request.fromUserId, currentUser.id, "accepted");

          // Reload friends from Firebase
          await get().loadFriendsFromFirebase();

          set({ isLoading: false });
        } catch (error) {
          set((state) => ({
            friendRequests: state.friendRequests.map((r) =>
              r.id === requestId ? { ...r, status: "pending" as const, respondedAt: undefined } : r,
            ),
            isLoading: false,
          }));
          console.warn("⚠️ Failed to accept friend request:", error);
          throw error;
        }
      },

      declineFriendRequest: async (requestId) => {
        const prevRequests = get().friendRequests;
        set((state) => ({
          friendRequests: state.friendRequests.map((r) =>
            r.id === requestId ? { ...r, status: "declined" as const, respondedAt: new Date() } : r,
          ),
          isLoading: true,
        }));

        try {
          await getDataSyncService().updateFriendRequest(requestId, {
            status: "declined",
            respondedAt: new Date(),
          });
          set({ isLoading: false });
        } catch (error) {
          set({ friendRequests: prevRequests, isLoading: false });
          console.warn("⚠️ Failed to decline friend request:", error);
          throw error;
        }
      },

      cancelFriendRequest: async (requestId) => {
        const prevRequests = get().friendRequests;
        set((state) => ({
          friendRequests: state.friendRequests.map((r) =>
            r.id === requestId ? { ...r, status: "cancelled" as const } : r,
          ),
          isLoading: true,
        }));

        try {
          await getDataSyncService().updateFriendRequest(requestId, {
            status: "cancelled",
          });
          set({ isLoading: false });
        } catch (error) {
          set({ friendRequests: prevRequests, isLoading: false });
          console.warn("⚠️ Failed to cancel friend request:", error);
          throw error;
        }
      },

      getFriendshipStatus: (userId) => {
        const { currentUser, friends, friendRequests } = get();
        if (!currentUser) return { userId, status: "none" };

        // Check if already friends
        const isFriend = friends.some((f) => f.id === userId);
        if (isFriend) return { userId, status: "friends" };

        // Check for pending requests
        const sentRequest = friendRequests.find(
          (r) => r.fromUserId === currentUser.id && r.toUserId === userId && r.status === "pending",
        );
        if (sentRequest) return { userId, status: "pending_sent", requestId: sentRequest.id };

        const receivedRequest = friendRequests.find(
          (r) => r.fromUserId === userId && r.toUserId === currentUser.id && r.status === "pending",
        );
        if (receivedRequest) return { userId, status: "pending_received", requestId: receivedRequest.id };

        return { userId, status: "none" };
      },

      searchUsers: async (query) => {
        try {
          // In a real implementation, this would search Firebase users collection
          // For now, return mock data with proper Firebase-style IDs
          const mockUsers: User[] = [
            {
              id: "user_" + Date.now().toString() + "_1",
              name: "John Doe",
              email: "john@example.com",
              createdAt: new Date(),
              isActive: true,
              preferences: { currency: "USD", language: "en", notifications: true },
            },
            {
              id: "user_" + Date.now().toString() + "_2",
              name: "Jane Smith",
              email: "jane@example.com",
              createdAt: new Date(),
              isActive: true,
              preferences: { currency: "USD", language: "en", notifications: true },
            },
          ];

          return mockUsers.filter(
            (user) =>
              user.name.toLowerCase().includes(query.toLowerCase()) ||
              user.email.toLowerCase().includes(query.toLowerCase()),
          );
        } catch (error) {
          console.warn("⚠️ Failed to search users:", error);
          return [];
        }
      },

      loadFriendsFromFirebase: async () => {
        const { currentUser } = get();
        if (!currentUser) return;

        set({ isLoadingFriends: true });
        try {
          const friends = await getDataSyncService().getFriendsList(currentUser.id);
          set({ friends, isLoadingFriends: false });
        } catch (error) {
          console.warn("⚠️ Error loading friends from Firebase:", error);
          set({ isLoadingFriends: false });
        }
      },

      validateFriend: async (friendId) => {
        const { currentUser } = get();
        if (!currentUser) return false;

        try {
          return await getDataSyncService().validateFriendship(currentUser.id, friendId);
        } catch (error) {
          console.warn("⚠️ Error validating friend:", error);
          return false;
        }
      },

      loadCommunityMembers: async () => {
        set({ isLoadingCommunity: true });
        try {
          const { currentUser } = get();
          if (!currentUser) return;

          // Ensure current user is added to community members
          await get().ensureCurrentUserInCommunity();

          // Load community members from Firebase
          const members = await getDataSyncService().getCommunityMembers(50);

          // Create current user as a community member if not already included
          const currentUserMember: CommunityMember = {
            id: currentUser.id,
            userId: currentUser.id,
            userName: currentUser.name,
            userEmail: currentUser.email,
            profilePicture: currentUser.profilePicture,
            isVisible: true,
            showInDirectory: true,
            showDependencyScore: true,
            lastActiveAt: new Date(),
            totalExpenses: 0, // Will be calculated from actual data
            totalChores: 0, // Will be calculated from actual data
            totalPoints: 0, // Will be calculated from actual data
            dependencyScore: 0.5, // Default score
            reliabilityScore: 0.8, // Default score
            responseTime: 24, // Default response time in hours
            completionRate: 0.9, // Default completion rate
            groupsJoined: 0, // Will be calculated from actual data
            friendsCount: 0, // Will be calculated from actual data
            reputation: 100, // Default reputation score
            location: currentUser.location,
            preferences: currentUser.preferences?.privacySettings
              ? {
                  lookingFor: ["shared_accommodation", "travel", "social"],
                  maxDistance: 50,
                  activityLevel: "medium",
                  budgetRange: "medium",
                }
              : undefined,
          };

          // Check if current user is already in the members list
          const existingMemberIndex = members.findIndex((member) => member.userId === currentUser.id);

          if (existingMemberIndex === -1) {
            // Add current user to the beginning of the list
            members.unshift(currentUserMember);
          } else {
            // Update existing member with current user data
            members[existingMemberIndex] = {
              ...members[existingMemberIndex],
              userName: currentUser.name,
              userEmail: currentUser.email,
              profilePicture: currentUser.profilePicture,
              lastActiveAt: new Date(),
            };
          }

          set({ communityMembers: members });
        } catch (error) {
          console.warn("⚠️ Error loading community members:", error);
          // Fallback to empty array with current user
          const { currentUser } = get();
          if (currentUser) {
            const fallbackMember: CommunityMember = {
              id: currentUser.id,
              userId: currentUser.id,
              userName: currentUser.name,
              userEmail: currentUser.email,
              profilePicture: currentUser.profilePicture,
              isVisible: true,
              showInDirectory: true,
              showDependencyScore: true,
              lastActiveAt: new Date(),
              totalExpenses: 0,
              totalChores: 0,
              totalPoints: 0,
              dependencyScore: 0.5,
              reliabilityScore: 0.8,
              responseTime: 24,
              completionRate: 0.9,
              groupsJoined: 0,
              friendsCount: 0,
              reputation: 100,
              location: currentUser.location,
              preferences: currentUser.preferences?.privacySettings
                ? {
                    lookingFor: ["shared_accommodation", "travel", "social"],
                    maxDistance: 50,
                    activityLevel: "medium",
                    budgetRange: "medium",
                  }
                : undefined,
            };
            set({ communityMembers: [fallbackMember] });
          } else {
            set({ communityMembers: [] });
          }
        } finally {
          set({ isLoadingCommunity: false });
        }
      },

      ensureCurrentUserInCommunity: async () => {
        try {
          const { currentUser } = get();
          if (!currentUser) return;

          // Check if current user already exists in community members
          const existingMembers = await getDataSyncService().getCommunityMembers(1000); // Get all members
          const existingMember = existingMembers.find((member) => member.userId === currentUser.id);

          if (!existingMember) {
            // Create current user as a community member
            const newMember: CommunityMember = {
              id: currentUser.id,
              userId: currentUser.id,
              userName: currentUser.name,
              userEmail: currentUser.email,
              profilePicture: currentUser.profilePicture,
              isVisible: true,
              showInDirectory: true,
              showDependencyScore: true,
              lastActiveAt: new Date(),
              totalExpenses: 0,
              totalChores: 0,
              totalPoints: 0,
              dependencyScore: 0.5,
              reliabilityScore: 0.8,
              responseTime: 24,
              completionRate: 0.9,
              groupsJoined: 0,
              friendsCount: 0,
              reputation: 100,
              location: currentUser.location,
              preferences: currentUser.preferences?.privacySettings
                ? {
                    lookingFor: ["shared_accommodation", "travel", "social"],
                    maxDistance: 50,
                    activityLevel: "medium",
                    budgetRange: "medium",
                  }
                : undefined,
            };

            // Add to Firebase
            await getDataSyncService().createCommunityMember(newMember);
            console.log("Added current user to community members");
          }
        } catch (error) {
          console.warn("⚠️ Error ensuring current user in community:", error);
        }
      },

      loadDependencyScores: async () => {
        set({ isLoadingCommunity: true });
        try {
          const { currentUser, users } = get();
          if (!currentUser) return;

          // Load dependency scores for all users
          const scores: DependencyScore[] = [];
          for (const user of users) {
            const score = await getDataSyncService().getDependencyScore(user.id);
            if (score) {
              scores.push(score);
            }
          }
          set({ dependencyScores: scores });
        } catch (error) {
          console.warn("⚠️ Error loading dependency scores:", error);
          set({ dependencyScores: [] });
        } finally {
          set({ isLoadingCommunity: false });
        }
      },

      loadCommunityInsights: async () => {
        set({ isLoadingCommunity: true });
        try {
          const { currentUser } = get();
          if (!currentUser) return;

          // Load community insights from Firebase
          const insights = await getDataSyncService().getCommunityInsights(10);
          set({ communityInsights: insights });
        } catch (error) {
          console.warn("⚠️ Error loading community insights:", error);
          set({ communityInsights: [] });
        } finally {
          set({ isLoadingCommunity: false });
        }
      },

      // Community loading actions
      loadReliabilityScores: async () => {
        set({ isLoadingCommunity: true });
        try {
          const { currentUser, users } = get();
          if (!currentUser) return;

          // Load from Firebase
          const scores: ReliabilityScore[] = [];

          // Get current user's score
          const userScore = await UnifiedCommunityService.getInstance().getReliabilityScore(currentUser.id);
          if (userScore) {
            scores.push(userScore);
          }

          // Get scores for other users in the community
          for (const user of users) {
            if (user.id !== currentUser.id) {
              const score = await UnifiedCommunityService.getInstance().getReliabilityScore(user.id);
              if (score) {
                scores.push(score);
              }
            }
          }

          set({ reliabilityScores: scores });
        } catch (error) {
          console.warn("⚠️ Error loading reliability scores:", error);
        } finally {
          set({ isLoadingCommunity: false });
        }
      },

      loadCommunityBadges: async () => {
        set({ isLoadingCommunity: true });
        try {
          const { currentUser, users } = get();
          if (!currentUser) return;

          const badges: CommunityBadge[] = [];

          // Get badges for all users
          for (const user of users) {
            const userBadges = await UnifiedCommunityService.getInstance().getUserBadges(user.id);
            badges.push(...userBadges);
          }

          set({ communityBadges: badges });
        } catch (error) {
          console.warn("⚠️ Error loading community badges:", error);
        } finally {
          set({ isLoadingCommunity: false });
        }
      },

      loadVibeTags: async () => {
        set({ isLoadingCommunity: true });
        try {
          const { currentUser, users } = get();
          if (!currentUser) return;

          const tags: VibeTag[] = [];

          // Get vibe tags for all users
          for (const user of users) {
            const userTags = await UnifiedCommunityService.getInstance().getUserVibeTags(user.id);
            tags.push(...userTags);
          }

          set({ vibeTags: tags });
        } catch (error) {
          console.warn("⚠️ Error loading vibe tags:", error);
        } finally {
          set({ isLoadingCommunity: false });
        }
      },

      loadRoomListings: async () => {
        set({ isLoadingCommunity: true });
        try {
          const listings = await UnifiedCommunityService.getInstance().getRoomListings();
          set({ roomListings: listings });
        } catch (error) {
          console.warn("⚠️ Error loading room listings:", error);
        } finally {
          set({ isLoadingCommunity: false });
        }
      },

      loadRoommateSearches: async () => {
        set({ isLoadingCommunity: true });
        try {
          // Mock data for now - in real app this would come from Firebase
          const searches = await MarketplaceService.getInstance().getRoommateSearches();
          set({ roommateSearches: searches });
        } catch (error) {
          console.warn("⚠️ Error loading roommate searches:", error);
        } finally {
          set({ isLoadingCommunity: false });
        }
      },

      loadMarketplaceItems: async () => {
        set({ isLoadingCommunity: true });
        try {
          const items = await UnifiedCommunityService.getInstance().getMarketplaceItems();
          set({ marketplaceItems: items });
        } catch (error) {
          console.warn("⚠️ Error loading marketplace items:", error);
        } finally {
          set({ isLoadingCommunity: false });
        }
      },

      loadCommunityLeaderboards: async () => {
        set({ isLoadingCommunity: true });
        try {
          // Load global leaderboard
          const globalLeaderboard = await UnifiedCommunityService.getInstance().getCommunityLeaderboards("reliability");

          // Ensure we have the correct type - flatten if needed
          const leaderboards = Array.isArray(globalLeaderboard) ? globalLeaderboard : [globalLeaderboard];

          set({ communityLeaderboards: leaderboards });
        } catch (error: any) {
          console.warn("⚠️ Error loading community leaderboards:", error);

          // Check if it's an index error and provide fallback
          if (error.message && error.message.includes("requires an index")) {
            console.log("Firestore index not found. Using fallback leaderboard data.");

            // Create fallback leaderboard data
            const fallbackLeaderboard: CommunityLeaderboard = {
              id: "fallback-leaderboard",
              type: "global",
              scope: "global",
              period: "all_time",
              entries: [
                {
                  userId: "demo-user-1",
                  userName: "Demo User 1",
                  reliabilityScore: 95,
                  rank: 1,
                  totalExpenses: 15,
                  totalChores: 8,
                  totalPoints: 120,
                  lastActiveAt: new Date(),
                },
                {
                  userId: "demo-user-2",
                  userName: "Demo User 2",
                  reliabilityScore: 87,
                  rank: 2,
                  totalExpenses: 12,
                  totalChores: 6,
                  totalPoints: 98,
                  lastActiveAt: new Date(),
                },
                {
                  userId: "demo-user-3",
                  userName: "Demo User 3",
                  reliabilityScore: 82,
                  rank: 3,
                  totalExpenses: 10,
                  totalChores: 5,
                  totalPoints: 85,
                  lastActiveAt: new Date(),
                },
              ],
              lastUpdated: new Date(),
              nextUpdate: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
              totalParticipants: 3,
            };

            set({ communityLeaderboards: [fallbackLeaderboard] });
          } else {
            // For other errors, set empty array
            set({ communityLeaderboards: [] });
          }
        } finally {
          set({ isLoadingCommunity: false });
        }
      },

      // Community creation actions
      addVibeTag: async (tagData) => {
        try {
          const { currentUser } = get();
          if (!currentUser) throw new Error("No current user");

          const newTagId = await UnifiedCommunityService.getInstance().addVibeTag({
            ...tagData,
            userId: currentUser.id,
          });

          // Add to local state
          const newTag: VibeTag = {
            id: newTagId,
            ...tagData,
            userId: currentUser.id,
            addedBy: currentUser.id,
            addedAt: new Date(),
            isVerified: false,
            verificationCount: 0,
          };

          set((state) => ({
            vibeTags: [...state.vibeTags, newTag],
          }));
        } catch (error) {
          console.warn("⚠️ Error adding vibe tag:", error);
          throw error;
        }
      },

      createRoomListing: async (listingData) => {
        try {
          const { currentUser } = get();
          if (!currentUser) throw new Error("No current user");

          const newListingId = await UnifiedCommunityService.getInstance().createRoomListing({
            ...listingData,
            userId: currentUser.id,
            userName: currentUser.name,
          });

          // Add to local state
          const newListing: RoomListing = {
            id: newListingId,
            ...listingData,
            userId: currentUser.id,
            userName: currentUser.name,
            createdAt: new Date(),
            status: "active",
          };

          set((state) => ({
            roomListings: [newListing, ...state.roomListings],
          }));
        } catch (error) {
          console.warn("⚠️ Error creating room listing:", error);
          throw error;
        }
      },

      createRoommateSearch: async (searchData) => {
        try {
          const { currentUser } = get();
          if (!currentUser) throw new Error("No current user");

          const newSearchId = await MarketplaceService.getInstance().createRoommateSearch({
            ...searchData,
            userId: currentUser.id,
            userName: currentUser.name,
          });

          // Create the full object locally
          const newSearch: RoommateSearch = {
            id: newSearchId,
            ...searchData,
            userId: currentUser.id,
            userName: currentUser.name,
            createdAt: new Date(),
            status: "active",
          };

          // Add to local state
          set((state) => ({
            roommateSearches: [newSearch, ...state.roommateSearches],
          }));
        } catch (error) {
          console.warn("⚠️ Error creating roommate search:", error);
          throw error;
        }
      },

      createMarketplaceItem: async (itemData) => {
        try {
          const { currentUser } = get();
          if (!currentUser) throw new Error("No current user");

          const newItemId = await UnifiedCommunityService.getInstance().createMarketplaceItem({
            ...itemData,
            userId: currentUser.id,
            userName: currentUser.name,
          });

          // Add to local state
          const newItem: MarketplaceItem = {
            id: newItemId,
            ...itemData,
            userId: currentUser.id,
            userName: currentUser.name,
            createdAt: new Date(),
            status: "available",
          };

          set((state) => ({
            marketplaceItems: [newItem, ...state.marketplaceItems],
          }));
        } catch (error) {
          console.warn("⚠️ Error creating marketplace item:", error);
          throw error;
        }
      },

      // Getters
      getReliabilityScore: (userId) => {
        const { reliabilityScores } = get();
        return reliabilityScores.find((score) => score.userId === userId) || null;
      },

      getUserBadges: (userId) => {
        const { communityBadges } = get();
        return communityBadges.filter((badge) => badge.userId === userId);
      },

      getUserVibeTags: (userId) => {
        const { vibeTags } = get();
        return vibeTags.filter((tag) => tag.userId === userId);
      },

      // Real-time subscriptions
      subscribeToCommunityUpdates: () => {
        const { currentUser } = get();
        if (!currentUser) return;

        // Subscribe to reliability score updates
        const scoreSubscription = UnifiedCommunityService.getInstance().subscribeToUserReliabilityScore(
          currentUser.id,
          (score) => {
            if (score) {
              set((state) => ({
                reliabilityScores: state.reliabilityScores.map((s) => (s.userId === currentUser.id ? score : s)),
              }));
            }
          },
        );

        // Subscribe to badge updates
        const badgeSubscription = UnifiedCommunityService.getInstance().subscribeToUserBadges(
          currentUser.id,
          (badges) => {
            set((state) => ({
              communityBadges: [...state.communityBadges.filter((b) => b.userId !== currentUser.id), ...badges],
            }));
          },
        );

        // Subscribe to room listings
        const listingSubscription = UnifiedCommunityService.getInstance().subscribeToRoomListings((listings) => {
          set({ roomListings: listings });
        });

        // Subscribe to marketplace items
        const itemSubscription = UnifiedCommunityService.getInstance().subscribeToMarketplaceItems((items) => {
          set({ marketplaceItems: items });
        });

        // Store subscriptions for cleanup
        communitySubscriptions = [scoreSubscription, badgeSubscription, listingSubscription, itemSubscription];
      },

      unsubscribeFromCommunityUpdates: () => {
        communitySubscriptions.forEach((unsubscribe) => unsubscribe());
        communitySubscriptions = [];
      },
    }),
    {
      name: "user-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        currentUser: state.currentUser,
        settings: state.settings,
        friends: state.friends,
        friendRequests: state.friendRequests,
        friendships: state.friendships,
      }),
    },
  ),
);
