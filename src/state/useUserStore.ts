import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { collection, query as firestoreQuery, where, orderBy, getDocs } from "firebase/firestore";
import { firestore as db } from "../lib/firebase";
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
import { EnhancedTrustMetricsService } from "../services/EnhancedTrustMetricsService";
import { useExpenseStore } from "./useExpenseStore";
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
  clearUserStore: () => void; // Add method to clear all user data
  clearUserStoreCache: () => Promise<void>; // Clear AsyncStorage cache
  clearAllUserCaches: () => Promise<void>; // Clear all AsyncStorage caches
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
  cleanupAllSubscriptions: () => void;

  // User management actions
  addUser: (user: User) => void;
  updateUser: (userId: string, updates: Partial<User>) => void;
  updateCurrentUser: (updates: Partial<User>) => void;
  // Enhanced user profile management
  updateProfileImage: (imageUri: string) => void;
  updateUserPreferences: (preferences: Partial<User['preferences']>) => void;
  updateUserLocation: (location: string) => void;
  updateUserCurrency: (currency: string) => void;
  updateUserLanguage: (language: string) => void;
  calculateTrustMetrics: (userId: string) => Promise<void>;
  
  // Settings management
  updateSettings: (settings: Partial<UserState['settings']>) => void;
  updateTheme: (theme: 'light' | 'dark' | 'auto') => Promise<boolean>;
  updateAccessibilitySettings: (settings: any) => Promise<boolean>;
  updateNotificationSettings: (settings: any) => Promise<boolean>;
  updatePrivacySettings: (settings: any) => Promise<boolean>;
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
      setCurrentUser: (user) => {
        // Development logging removed for production
        
        // If setting a new user, clear any old cached data first
        if (user && user.id !== get().currentUser?.id) {
          // Development logging removed for production
          AsyncStorage.removeItem("user-storage").catch(error => 
            console.warn("⚠️ Failed to clear old cached data:", error)
          );
        }
        
        set({ currentUser: user });
      },
      setHasManuallySignedOut: (value) => set({ hasManuallySignedOut: value }),
      clearUserStore: () => {
        // Clear AsyncStorage cache first
        AsyncStorage.removeItem("user-storage").catch(error => 
          console.warn("⚠️ Failed to clear AsyncStorage cache:", error)
        );
        
        // Then clear the store state
        set({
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
          isLoading: false,
          isLoadingCommunity: false,
          isLoadingFriends: false,
          loading: false,
          hasManuallySignedOut: false,
        });
      },
      
      // Clear AsyncStorage cache to remove old user data
      clearUserStoreCache: async () => {
        try {
          await AsyncStorage.removeItem("user-storage");
          // Cache cleared successfully
        } catch (error) {
          console.warn("⚠️ Failed to clear AsyncStorage cache:", error);
        }
      },
      
      // Clear ALL AsyncStorage caches that might contain user data
      clearAllUserCaches: async () => {
        try {
          const keysToRemove = [
            "user-storage",
            "auth-storage", 
            "expense-storage",
            "chore-storage",
            "user-guide-storage",
            "ride-logger-storage",
            "notification-storage"
          ];
          
          for (const key of keysToRemove) {
            await AsyncStorage.removeItem(key);
          }
          
          console.log("✅ Cleared all AsyncStorage caches");
        } catch (error) {
          console.warn("⚠️ Failed to clear some AsyncStorage caches:", error);
        }
      },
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
          // Search Firebase users collection
          const usersRef = collection(db, "users");
          const q = firestoreQuery(
            usersRef,
            where("isActive", "==", true),
            orderBy("name")
          );
          
          const querySnapshot = await getDocs(q);
          const users: User[] = [];
          
          querySnapshot.forEach((doc) => {
            const userData = doc.data() as any;
            if (userData.name?.toLowerCase().includes(query.toLowerCase()) ||
                userData.email?.toLowerCase().includes(query.toLowerCase())) {
              users.push({ id: doc.id, ...userData } as User);
            }
          });
          
          return users;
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
            location: currentUser.location ? {
              city: currentUser.location,
              country: "Unknown"
            } : undefined,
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
              location: currentUser.location ? {
                city: currentUser.location,
                country: "Unknown"
              } : undefined,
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
              location: currentUser.location ? {
                city: currentUser.location,
                country: "Unknown"
              } : undefined,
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
            const scoreValue = await getDataSyncService().getDependencyScore(user.id);
            if (scoreValue !== null) {
              scores.push({
                id: `dep_${user.id}`,
                userId: user.id,
                userName: user.name,
                dependencyScore: scoreValue,
                reliabilityScore: 0.5, // Default value
                activityScore: 0.5, // Default value
                responseScore: 0.5, // Default value
                metrics: {
                  totalExpenses: 0,
                  totalChores: 0,
                  completedChores: 0,
                  pendingChores: 0,
                  averageResponseTime: 24,
                  completionRate: 0.5,
                  settlementRate: 0.5,
                  groupParticipation: 0,
                  friendInteractions: 0,
                  lastActivityDays: 30,
                },
                lastUpdated: new Date(),
                nextUpdate: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
              });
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
          const globalLeaderboard = await UnifiedCommunityService.getInstance().getCommunityLeaderboards({
            type: "reliability",
            scope: "global",
            period: "all"
          });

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
              entries: [], // No hardcoded users
              lastUpdated: new Date(),
              nextUpdate: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
              totalParticipants: 0, // No hardcoded users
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
        console.log('🧹 Cleaning up community subscriptions:', communitySubscriptions.length);
        communitySubscriptions.forEach((unsubscribe) => {
          try {
            unsubscribe();
          } catch (error) {
            console.warn('⚠️ Error unsubscribing from community updates:', error);
          }
        });
        communitySubscriptions = [];
      },

      // Cleanup all subscriptions - call this on app unmount
      cleanupAllSubscriptions: () => {
        console.log('🧹 Cleaning up all user store subscriptions');
        communitySubscriptions.forEach((unsubscribe) => {
          try {
            unsubscribe();
          } catch (error) {
            console.warn('⚠️ Error during cleanup:', error);
          }
        });
        communitySubscriptions = [];
      },

      // User management actions
      addUser: (user: User) => {
        set((state) => ({
          users: [...state.users.filter((u) => u.id !== user.id), user],
        }));
      },

      updateUser: (userId: string, updates: Partial<User>) => {
        set((state) => ({
          users: state.users.map((user) =>
            user.id === userId ? { ...user, ...updates } : user
          ),
          currentUser: state.currentUser?.id === userId 
            ? { ...state.currentUser, ...updates } 
            : state.currentUser,
        }));

        // Sync to Firebase if user ID is available
        const currentUser = get().currentUser;
        if (currentUser?.id === userId) {
                  // Sync to Firebase using dataSyncService
        dataSyncService.updateUser(userId, updates).catch((error) => {
          console.error('Failed to sync user updates to Firebase:', error);
        });
        }
      },

      updateCurrentUser: (updates: Partial<User>) => {
        set((state) => ({
          currentUser: state.currentUser ? { ...state.currentUser, ...updates } : null,
          users: state.users.map((user) =>
            user.id === state.currentUser?.id ? { ...user, ...updates } : user
          ),
        }));

        // Sync to Firebase
        const currentUser = get().currentUser;
        if (currentUser?.id) {
                  // Sync to Firebase using dataSyncService
        dataSyncService.updateUser(currentUser.id, updates).catch((error) => {
          console.error('Failed to sync current user updates to Firebase:', error);
        });
        }
      },

      // Enhanced user profile management
      updateProfileImage: (imageUri: string) => {
        const currentUser = get().currentUser;
        if (currentUser) {
          set((state) => ({
            currentUser: { ...state.currentUser!, profileImage: imageUri },
            users: state.users.map((user) =>
              user.id === currentUser.id ? { ...user, profileImage: imageUri } : user
            ),
          }));

          // Sync to Firebase using dataSyncService
          dataSyncService.updateUserProfileImage(currentUser.id, imageUri).catch((error) => {
            console.error('Failed to sync profile image to Firebase:', error);
          });
        }
      },

      updateUserPreferences: (preferences: Partial<User['preferences']>) => {
        const currentUser = get().currentUser;
        if (currentUser) {
          const updatedPreferences = { 
            ...(currentUser.preferences || {}), 
            ...preferences,
            // Ensure required fields are present
            currency: preferences?.currency || (currentUser.preferences?.currency || 'USD'),
            language: preferences?.language || (currentUser.preferences?.language || 'en'),
            notifications: preferences?.notifications || (currentUser.preferences?.notifications || {
              email: true,
              sms: true,
              push: true
            })
          };
          
          set((state) => ({
            currentUser: { ...state.currentUser!, preferences: updatedPreferences },
            users: state.users.map((user) =>
              user.id === currentUser.id ? { ...user, preferences: updatedPreferences } : user
            ),
          }));

          // Sync to Firebase using dataSyncService
          dataSyncService.updateUserPreferences(currentUser.id, updatedPreferences).catch((error) => {
            console.error('Failed to sync preferences to Firebase:', error);
          });
        }
      },

      updateUserLocation: (location: string) => {
        const currentUser = get().currentUser;
        if (currentUser) {
          set((state) => ({
            currentUser: { ...state.currentUser!, location },
            users: state.users.map((user) =>
              user.id === currentUser.id ? { ...user, location } : user
            ),
          }));

          // Sync to Firebase using dataSyncService
          dataSyncService.updateUserLocation(currentUser.id, location).catch((error) => {
            console.error('Failed to sync location to Firebase:', error);
          });
        }
      },

      updateUserCurrency: (currency: string) => {
        const currentUser = get().currentUser;
        if (currentUser) {
          console.log('🔄 Updating user currency to:', currency);
          
          const updatedPreferences = { 
            ...(currentUser.preferences || {}), 
            currency,
            language: currentUser.preferences?.language || 'en',
            notifications: currentUser.preferences?.notifications || {
              email: true,
              sms: true,
              push: true
            }
          };
          
          // ✅ FIX: Update ALL currency-related fields atomically
          set((state) => ({
            currentUser: { 
              ...state.currentUser!, 
              preferences: updatedPreferences,
              preferredCurrency: currency  // ✅ Update top-level field
            },
            settings: {
              ...state.settings,
              currency: currency,          // ✅ Update settings.currency
              primaryCurrency: currency    // ✅ Update settings.primaryCurrency
            },
            users: state.users.map((user) =>
              user.id === currentUser.id ? { 
                ...user, 
                preferences: updatedPreferences,
                preferredCurrency: currency 
              } : user
            ),
          }));

          console.log('✅ Currency updated in local state - all fields synchronized');

          // Sync to Firebase using dataSyncService
          dataSyncService.updateUserCurrency(currentUser.id, currency).catch((error) => {
            console.error('Failed to sync currency to Firebase:', error);
          });
        }
      },

      updateUserLanguage: (language: string) => {
        const currentUser = get().currentUser;
        if (currentUser) {
          console.log('🔄 Updating user language to:', language);
          
          const updatedPreferences = { 
            ...(currentUser.preferences || {}), 
            language,
          };
          
          // ✅ Update language in all relevant places
          set((state) => ({
            currentUser: { 
              ...state.currentUser!, 
              preferences: updatedPreferences
            },
            settings: {
              ...state.settings,
              language: language
            },
            users: state.users.map((user) =>
              user.id === currentUser.id ? { 
                ...user, 
                preferences: updatedPreferences
              } : user
            ),
          }));

          console.log('✅ Language updated in local state - all fields synchronized');

          // Sync to Firebase
          dataSyncService.updateUserPreferences(currentUser.id, updatedPreferences).catch((error) => {
            console.error('Failed to sync language to Firebase:', error);
          });
        }
      },

      calculateTrustMetrics: async (userId: string) => {
        try {
          const state = get();
          const { expenses, chores, transactions, friends } = state;
          // Get groups from expense store
          const { groups } = useExpenseStore.getState();
          
          // Calculate trust metrics using the enhanced service
          const trustMetrics = await EnhancedTrustMetricsService.calculateTrustMetrics(
            userId,
            expenses,
            chores,
            transactions,
            groups,
            friends
          );

          // Update the reliability scores in the store
          set((state) => ({
            reliabilityScores: state.reliabilityScores.map(score => 
              score.userId === userId ? trustMetrics : score
            ).concat(
              state.reliabilityScores.find(score => score.userId === userId) 
                ? [] 
                : [trustMetrics]
            )
          }));

          console.log('✅ Trust metrics calculated and updated for user:', userId);
        } catch (error) {
          console.error('❌ Failed to calculate trust metrics:', error);
        }
      },

      // Community post management
      addCommunityPost: (post: CommunityPost) => {
        set((state) => ({
          communityPosts: [post, ...state.communityPosts]
        }));
      },

      setCommunityPosts: (posts: CommunityPost[]) => {
        set({ communityPosts: posts });
      },

      updateCommunityPost: (postId: string, updates: Partial<CommunityPost>) => {
        set((state) => ({
          communityPosts: state.communityPosts.map(post => 
            post.id === postId ? { ...post, ...updates } : post
          )
        }));
      },

      removeCommunityPost: (postId: string) => {
        set((state) => ({
          communityPosts: state.communityPosts.filter(post => post.id !== postId)
        }));
      },

      // Settings management methods
      updateSettings: (settings: Partial<UserState['settings']>) => {
        set((state) => ({
          settings: { ...state.settings, ...settings }
        }));
      },

      updateTheme: async (theme: 'light' | 'dark' | 'auto') => {
        try {
          const currentUser = get().currentUser;
          if (!currentUser) {
            console.error('❌ No current user found');
            return false;
          }

          const { settingsService } = await import('../services/SettingsService');
          const success = await settingsService.updateTheme(currentUser.id, theme);
          
          if (success) {
            get().updateSettings({ theme });
          }
          
          return success;
        } catch (error) {
          console.error('❌ Failed to update theme:', error);
          return false;
        }
      },

      updateAccessibilitySettings: async (settings: any) => {
        try {
          const currentUser = get().currentUser;
          if (!currentUser) {
            console.error('❌ No current user found');
            return false;
          }

          const { settingsService } = await import('../services/SettingsService');
          const success = await settingsService.updateAccessibilitySettings(currentUser.id, settings);
          
          if (success) {
            get().updateSettings({ 
              accessibility: { ...get().settings.accessibility, ...settings }
            });
          }
          
          return success;
        } catch (error) {
          console.error('❌ Failed to update accessibility settings:', error);
          return false;
        }
      },

      updateNotificationSettings: async (settings: any) => {
        try {
          const currentUser = get().currentUser;
          if (!currentUser) {
            console.error('❌ No current user found');
            return false;
          }

          const { settingsService } = await import('../services/SettingsService');
          const success = await settingsService.updateNotificationSettings(currentUser.id, settings);
          
          if (success) {
            get().updateSettings({ 
              notifications: { ...get().settings.notifications, ...settings }
            });
          }
          
          return success;
        } catch (error) {
          console.error('❌ Failed to update notification settings:', error);
          return false;
        }
      },

      updatePrivacySettings: async (settings: any) => {
        try {
          const currentUser = get().currentUser;
          if (!currentUser) {
            console.error('❌ No current user found');
            return false;
          }

          const { settingsService } = await import('../services/SettingsService');
          const success = await settingsService.updatePrivacySettings(currentUser.id, settings);
          
          if (success) {
            get().updateSettings({ 
              privacy: { ...get().settings.privacy, ...settings }
            });
          }
          
          return success;
        } catch (error) {
          console.error('❌ Failed to update privacy settings:', error);
          return false;
        }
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

// Note: The connection to auth store is handled in the main app initialization
// to avoid circular dependencies. The user store will be updated when the auth store changes.
