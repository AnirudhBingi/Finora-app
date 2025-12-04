/**
 * @fileoverview Friends Store
 * 
 * Manages friends, friend requests, and friendships.
 * Extracted from useUserStore.ts for modularity.
 * 
 * @module useFriendsStore
 * @version 2.0.0
 */

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { User, FriendRequest, Friendship, FriendshipStatus } from "../../types";
import { listenerManager } from "../managers/ListenerManager";
import { markActionComplete as markOnboardingActionComplete } from "../../utils/onboardingState";
type CommunityFriendsOperations = typeof import("../../features/community/friendsOperations").communityFriendsOperations;

// Lazy load Firestore to avoid loading it at module initialization
type FirestoreModule = typeof import("firebase/firestore");
type FirebaseModule = typeof import("../../lib/firebase");

let firestoreCache: {
  collection: FirestoreModule["collection"];
  query: FirestoreModule["query"];
  where: FirestoreModule["where"];
  orderBy: FirestoreModule["orderBy"];
  getDocs: FirestoreModule["getDocs"];
  db: ReturnType<FirebaseModule["getFirestore"]>;
} | null = null;

async function getFirestoreUtils() {
  if (firestoreCache) {
    return firestoreCache;
  }
  
  const [firestore, firebase] = await Promise.all([
    import("firebase/firestore"),
    import("../../lib/firebase")
  ]);
  
  firestoreCache = {
    collection: firestore.collection,
    query: firestore.query,
    where: firestore.where,
    orderBy: firestore.orderBy,
    getDocs: firestore.getDocs,
    db: firebase.getFirestore(),
  };
  
  return firestoreCache;
}

let communityFriendsOperationsCache: CommunityFriendsOperations | null = null;
async function loadCommunityFriendsOperations(): Promise<CommunityFriendsOperations> {
  if (communityFriendsOperationsCache) {
    return communityFriendsOperationsCache;
  }
  const module = await import("../../features/community/friendsOperations");
  communityFriendsOperationsCache = module.communityFriendsOperations;
  return communityFriendsOperationsCache;
}

// Cache for useProfileStore to avoid eager loading
let useProfileStoreCache: typeof import("./useProfileStore").useProfileStore | null = null;

const getProfileStore = () => {
  if (useProfileStoreCache) {
    return useProfileStoreCache;
  }
  // Lazy import on first access
  try {
    const profileStoreModule = require("./useProfileStore");
    useProfileStoreCache = profileStoreModule.useProfileStore;
    return useProfileStoreCache;
  } catch {
    // Fallback if require fails
    return null;
  }
};

const createLocalFriendshipId = () => `friendship_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

const buildFriendshipRecord = (user1Id: string, user2Id: string): Friendship => ({
  id: createLocalFriendshipId(),
  user1Id,
  user2Id,
  status: 'active',
  createdAt: new Date(),
  lastInteractionAt: new Date(),
  sharedExpenses: 0,
  sharedChores: 0,
  totalTransactions: 0,
  averageSettlementTime: 0,
  trustScore: 0.5,
  notificationPreferences: {
    expenses: true,
    chores: true,
    settlements: true,
    community: true,
  },
});
interface FriendsState {
  friends: User[];
  friendRequests: FriendRequest[];
  friendships: Friendship[];
  blockedUsers: string[];
  isLoadingFriends: boolean;

  clearFriendRequests: () => void;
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
  subscribeToFriendRequests: (userId: string) => () => void;
  blockUser: (userId: string) => Promise<void>;
  unblockUser: (userId: string) => Promise<void>;
}

export const useFriendsStore = create<FriendsState>()(
  persist(
    (set, get) => ({
      friends: [],
      friendRequests: [],
      friendships: [],
      blockedUsers: [],
      isLoadingFriends: false,

      // Clear friend requests when user changes
      clearFriendRequests: () => {
        set({ friendRequests: [] });
      },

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
        const profileStoreModule = await import('./useProfileStore');
        const useProfileStore = profileStoreModule.useProfileStore;
        if (!useProfileStore) {
          throw new Error('useProfileStore not available');
        }
        const currentUser = useProfileStore.getState().currentUser;
        if (!currentUser) throw new Error("No current user");

        // Get target user info
        let toUserName = "";
        let toUserEmail = "";
        try {
          const communityOps = await loadCommunityFriendsOperations();
          const targetUser = await communityOps.getUserById(toUserId);
          if (targetUser) {
            toUserName = targetUser.name || "";
            toUserEmail = targetUser.email || "";
          }
        } catch (error) {
          console.warn("⚠️ Could not fetch target user info:", error);
        }

        const tempRequest: FriendRequest = {
          id: Date.now().toString(),
          fromUserId: currentUser.id,
          fromUserName: currentUser.name,
          fromUserEmail: currentUser.email,
          toUserId,
          toUserName,
          toUserEmail,
          status: "pending",
          message: message || `Hi! I'd like to add you as a friend.`,
          createdAt: new Date(),
        };

        set((state) => ({
          friendRequests: [...state.friendRequests, tempRequest],
        }));

        try {
          if (!tempRequest.fromUserId || !tempRequest.toUserId) {
            throw new Error("Missing required user IDs");
          }
          if (!tempRequest.fromUserName || !tempRequest.toUserName) {
            console.warn("⚠️ Missing user names in friend request:", tempRequest);
          }
          
          const communityOps = await loadCommunityFriendsOperations();
          const firebaseId = await communityOps.createFriendRequest(tempRequest);

          set((state) => ({
            friendRequests: state.friendRequests.map((r) => (r.id === tempRequest.id ? { ...r, id: firebaseId } : r)),
          }));
          
          console.log('✅ Friend request sent successfully:', firebaseId);
        } catch (error) {
          console.error('❌ Failed to send friend request:', error);
          console.error('❌ Request data:', JSON.stringify(tempRequest, null, 2));
          set((state) => ({
            friendRequests: state.friendRequests.filter((r) => r.id !== tempRequest.id),
          }));
          
          // Provide a more user-friendly error
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          throw new Error(`Failed to send friend request: ${errorMessage}`);
        }
      },

      acceptFriendRequest: async (requestId) => {
        const request = get().friendRequests.find((r) => r.id === requestId);
        if (!request) throw new Error("Friend request not found");

        const profileStoreModule = await import('./useProfileStore');
        const useProfileStore = profileStoreModule.useProfileStore;
        if (!useProfileStore) {
          throw new Error('useProfileStore not available');
        }
        const currentUser = useProfileStore.getState().currentUser;
        if (!currentUser) throw new Error("No current user");

        set((state) => ({
          friendRequests: state.friendRequests.map((r) =>
            r.id === requestId ? { ...r, status: "accepted" as const, respondedAt: new Date() } : r,
          ),
        }));

        try {
          const communityOps = await loadCommunityFriendsOperations();
          await communityOps.updateFriendRequest(requestId, {
            status: "accepted",
            respondedAt: new Date(),
          });

          const friendshipRecord = buildFriendshipRecord(currentUser.id, request.fromUserId);
          await communityOps.createFriendship(friendshipRecord);

          await get().loadFriendsFromFirebase();

          // Track onboarding action completion for both parties
          try {
            // Mark for the person who accepted (current user)
            await markOnboardingActionComplete(currentUser.id, 'add-friend');
            // Also mark for the person who sent the request
            await markOnboardingActionComplete(request.fromUserId, 'add-friend');
          } catch (error) {
            console.warn('⚠️ Failed to track onboarding action:', error);
          }
        } catch (error) {
          set((state) => ({
            friendRequests: state.friendRequests.map((r) =>
              r.id === requestId ? { ...r, status: "pending" as const } : r,
            ),
          }));
          throw error;
        }
      },

      declineFriendRequest: async (requestId) => {
        const prevRequests = get().friendRequests;
        set((state) => ({
          friendRequests: state.friendRequests.map((r) =>
            r.id === requestId ? { ...r, status: "declined" as const, respondedAt: new Date() } : r,
          ),
        }));

        try {
          const communityOps = await loadCommunityFriendsOperations();
          await communityOps.updateFriendRequest(requestId, {
            status: "declined",
            respondedAt: new Date(),
          });
        } catch (error) {
          set({ friendRequests: prevRequests });
          throw error;
        }
      },

      cancelFriendRequest: async (requestId) => {
        const prevRequests = get().friendRequests;
        set((state) => ({
          friendRequests: state.friendRequests.map((r) =>
            r.id === requestId ? { ...r, status: "cancelled" as const } : r,
          ),
        }));

        try {
          const communityOps = await loadCommunityFriendsOperations();
          await communityOps.updateFriendRequest(requestId, { status: "cancelled" });
        } catch (error) {
          set({ friendRequests: prevRequests });
          throw error;
        }
      },

      getFriendshipStatus: (userId) => {
        const useProfileStore = getProfileStore();
        if (!useProfileStore) {
          return { userId, status: "none" };
        }
        const currentUser = useProfileStore.getState().currentUser;
        const { friends, friendRequests } = get();
        
        if (!currentUser) return { userId, status: "none" };

        const isFriend = friends.some((f) => f.id === userId);
        if (isFriend) return { userId, status: "friends" };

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
          const { useProfileStore } = await import('./useProfileStore');
          const currentUser = useProfileStore.getState().currentUser;
          
          // Lazy load Firestore utilities
          const { collection, query: firestoreQuery, where, getDocs, db } = await getFirestoreUtils();
          
          // Get all active users (simpler query without composite index)
          const usersRef = collection(db, "users");
          const q = firestoreQuery(usersRef, where("isActive", "==", true));
          
          const querySnapshot = await getDocs(q);
          const users: User[] = [];
          const queryLower = query.toLowerCase();
          
          querySnapshot.forEach((doc) => {
            const userData = doc.data() as any;
            const userId = doc.id;
            
            // Skip current user
            if (currentUser && userId === currentUser.id) {
              return;
            }
            
            // Filter by name or email matching the query
            const name = userData.name || '';
            const email = userData.email || '';
            
            if (name.toLowerCase().includes(queryLower) ||
                email.toLowerCase().includes(queryLower)) {
              users.push({ id: userId, ...userData } as User);
            }
          });
          
          // Sort by name client-side (no index needed)
          users.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
          
          console.log(`✅ Found ${users.length} users matching "${query}"`);
          return users;
        } catch (error) {
          console.error("❌ Failed to search users:", error);
          return [];
        }
      },

      loadFriendsFromFirebase: async () => {
        const profileStoreModule = await import('./useProfileStore');
        const useProfileStore = profileStoreModule.useProfileStore;
        if (!useProfileStore) {
          throw new Error('useProfileStore not available');
        }
        const currentUser = useProfileStore.getState().currentUser;
        if (!currentUser) return;

        set({ isLoadingFriends: true });
        try {
          const communityOps = await loadCommunityFriendsOperations();
          const friendships = await communityOps.getFriendsList(currentUser.id);
          
          // ✅ FIXED: Extract unique friend IDs from friendships and fetch User objects
          // Deduplicate by extracting friend IDs (not current user's ID)
          const friendIdsSet = new Set<string>();
          friendships.forEach(friendship => {
            // A friendship has user1Id and user2Id - the friend is the one that's not current user
            if (friendship.user1Id === currentUser.id) {
              friendIdsSet.add(friendship.user2Id);
            } else if (friendship.user2Id === currentUser.id) {
              friendIdsSet.add(friendship.user1Id);
            }
          });
          
          // Fetch User objects for each unique friend ID
          const friendUsers: User[] = [];
          const uniqueFriendIds = Array.from(friendIdsSet);
          
          for (const friendId of uniqueFriendIds) {
            try {
              const friendUser = await communityOps.getUserById(friendId);
              if (friendUser) {
                friendUsers.push(friendUser);
              }
            } catch (error) {
              console.warn(`⚠️ Failed to fetch user ${friendId}:`, error);
            }
          }
          
          // ✅ FIXED: Deduplicate friends array by ID before setting
          const deduplicatedFriends = friendUsers.reduce((acc, friend) => {
            if (!acc.find(f => f.id === friend.id)) {
              acc.push(friend);
            }
            return acc;
          }, [] as User[]);
          
          set({ 
            friendships, 
            friends: deduplicatedFriends,
            isLoadingFriends: false 
          });
        } catch (error) {
          console.error("❌ Error loading friends:", error);
          set({ isLoadingFriends: false });
        }
      },

      validateFriend: async (friendId) => {
        const profileStoreModule = await import('./useProfileStore');
        const useProfileStore = profileStoreModule.useProfileStore;
        if (!useProfileStore) {
          throw new Error('useProfileStore not available');
        }
        const currentUser = useProfileStore.getState().currentUser;
        if (!currentUser) return false;

        try {
          const communityOps = await loadCommunityFriendsOperations();
          return await communityOps.validateFriendship(currentUser.id, friendId);
        } catch (error) {
          console.error("❌ Error validating friend:", error);
          return false;
        }
      },

      subscribeToFriendRequests: (userId: string) => {
        if (!userId) {
          console.warn("⚠️ Cannot subscribe to friend requests without userId");
          return () => {};
        }

        const listenerKey = `friend-requests:${userId}`;
        
        // Only clear friend requests if this is a new subscription (listener not already active)
        // This prevents clearing requests when the same user subscribes from multiple screens
        if (!listenerManager.isActive(listenerKey)) {
          // Clear existing friend requests when subscribing to a new user
          // This prevents showing previous user's friend requests
          set({ friendRequests: [] });
        }

        // Register the setup function that will be called on first subscriber
        listenerManager.register(listenerKey, () => {
          let unsubscribe: (() => void) | undefined;
          let isStopped = false;

          loadCommunityFriendsOperations()
            .then((communityOps) =>
              communityOps.onFriendRequestsChange(userId, (items: FriendRequest[]) => {
                const normalized = Array.isArray(items)
                  ? items.map((r) => ({
                      id: r.id || '',
                      fromUserId: r.fromUserId || '',
                      fromUserName: r.fromUserName || '',
                      fromUserEmail: r.fromUserEmail || '',
                      toUserId: r.toUserId || '',
                      toUserName: r.toUserName || '',
                      toUserEmail: r.toUserEmail || '',
                      status: r.status || 'pending',
                      message: r.message,
                      createdAt: r.createdAt instanceof Date ? r.createdAt : r.createdAt ? new Date(r.createdAt) : new Date(),
                      respondedAt: r.respondedAt instanceof Date ? r.respondedAt : r.respondedAt ? new Date(r.respondedAt) : undefined,
                    }))
                  : [];

                listenerManager.notifySubscribers(listenerKey, normalized);
              })
            )
            .then((stop) => {
              if (isStopped) {
                stop();
                return;
              }
              unsubscribe = stop;
            })
            .catch((error) => {
              console.error('❌ Failed to subscribe to friend requests:', error);
            });

          return () => {
            isStopped = true;
            if (unsubscribe) {
              unsubscribe();
            }
          };
        });

        // Subscribe to the listener
        return listenerManager.subscribe(
          listenerKey,
          (requests: FriendRequest[]) => {
            set({ friendRequests: requests });
          },
          {
            debounce: true,
            priority: 'important',
            autoCleanupAfter: 120000
          }
        );
      },

      blockUser: async (userId) => {
        const profileStoreModule = await import('./useProfileStore');
        const useProfileStore = profileStoreModule.useProfileStore;
        if (!useProfileStore) {
          throw new Error('useProfileStore not available');
        }
        const currentUser = useProfileStore.getState().currentUser;
        if (!currentUser) throw new Error("No current user");

        const { blockedUsers } = get();
        
        // Check if already blocked
        if (blockedUsers.includes(userId)) {
          console.log("User already blocked");
          return;
        }

        set({ blockedUsers: [...blockedUsers, userId] });

        try {
          const profileStoreModule = await import('./useProfileStore');
          const useProfileStore = profileStoreModule.useProfileStore;
          if (!useProfileStore) {
            throw new Error('useProfileStore not available');
          }
          await useProfileStore.getState().updateUserPreferences({
            blockedUsers: [...blockedUsers, userId],
          });

          // Remove from friends if they were friends
          const { removeFriend } = get();
          await removeFriend(userId);

          // Cancel any pending friend requests
          const { friendRequests, cancelFriendRequest, declineFriendRequest } = get();
          const sentRequest = friendRequests.find(
            (r) => r.fromUserId === currentUser.id && r.toUserId === userId && r.status === "pending"
          );
          if (sentRequest) {
            await cancelFriendRequest(sentRequest.id);
          }

          const receivedRequest = friendRequests.find(
            (r) => r.fromUserId === userId && r.toUserId === currentUser.id && r.status === "pending"
          );
          if (receivedRequest) {
            await declineFriendRequest(receivedRequest.id);
          }

          console.log("✅ User blocked successfully");
        } catch (error) {
          console.error("❌ Failed to block user:", error);
          // Revert optimistic update
          set({ blockedUsers });
          throw error;
        }
      },

      unblockUser: async (userId) => {
        const profileStoreModule = await import('./useProfileStore');
        const useProfileStore = profileStoreModule.useProfileStore;
        if (!useProfileStore) {
          throw new Error('useProfileStore not available');
        }
        const currentUser = useProfileStore.getState().currentUser;
        if (!currentUser) throw new Error("No current user");

        const { blockedUsers } = get();
        
        if (!blockedUsers.includes(userId)) {
          console.log("User is not blocked");
          return;
        }

        const updatedBlockedUsers = blockedUsers.filter(id => id !== userId);
        set({ blockedUsers: updatedBlockedUsers });

        try {
          const profileStoreModule = await import('./useProfileStore');
          const useProfileStore = profileStoreModule.useProfileStore;
          if (!useProfileStore) {
            throw new Error('useProfileStore not available');
          }
          await useProfileStore.getState().updateUserPreferences({
            blockedUsers: updatedBlockedUsers,
          });

          console.log("✅ User unblocked successfully");
        } catch (error) {
          console.error("❌ Failed to unblock user:", error);
          // Revert optimistic update
          set({ blockedUsers });
          throw error;
        }
      },
    }),
    {
      name: "friends-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        friends: state.friends,
        friendRequests: state.friendRequests,
        friendships: state.friendships,
        blockedUsers: state.blockedUsers,
      }),
    },
  ),
);

export default useFriendsStore;

