/**
 * @fileoverview Community Friends Operations Module
 *
 * Thin wrappers around friend/friend-request APIs so UI code no longer imports dataSyncService.
 */

import type { FriendRequest, Friendship } from "../../types";
import { useAuthStore } from "../../state/useAuthStore";
import { profileService } from "../../services/facade/profileService";
import type { FriendsService } from "../../services/facade/friendsService";

let friendsServicePromise: Promise<FriendsService> | null = null;
const loadFriendsService = async (): Promise<FriendsService> => {
  if (!friendsServicePromise) {
    friendsServicePromise = import("../../services/facade/friendsService").then((module) => module.friendsService);
  }
  return friendsServicePromise;
};

const requireUserId = (): string => {
  const user = useAuthStore.getState().currentUser;
  const userId = (user as any)?.id || (user as any)?.uid;
  if (!userId) {
    throw new Error("Authentication required");
  }
  return userId;
};

export const communityFriendsOperations = {
  async getUserById(userId: string) {
    return profileService.user.get(userId);
  },

  async getFriendsList(userId: string) {
    const service = await loadFriendsService();
    return service.friendships.list(userId);
  },

  async getFriendships(userId: string) {
    const service = await loadFriendsService();
    return service.friendships.list(userId);
  },

  async createFriendRequest(request: FriendRequest) {
    const service = await loadFriendsService();
    return service.requests.create(request);
  },

  async updateFriendRequest(requestId: string, updates: Partial<FriendRequest>) {
    const service = await loadFriendsService();
    return service.requests.update(requestId, updates);
  },

  async createFriendship(friendship: Friendship) {
    const service = await loadFriendsService();
    return service.friendships.create(friendship);
  },

  async validateFriendship(userId: string, friendId: string) {
    const service = await loadFriendsService();
    return service.friendships.validate(userId, friendId);
  },

  async onFriendRequestsChange(
    userId: string,
    callback: (requests: FriendRequest[]) => void
  ): Promise<() => void> {
    const service = await loadFriendsService();
    return service.requests.onChange(userId, callback);
  },

  ensureCurrentUserId: requireUserId,
};

