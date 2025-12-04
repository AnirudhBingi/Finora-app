/**
 * Cache Service Module
 * Handles community data caching
 */

import type {
  CommunityPost,
  MarketplaceItem,
  RoomListing,
} from '../../../../types/community';

const communityCacheStores = {
  posts: new Map<string, CommunityPost[]>(),
  marketplace: new Map<string, MarketplaceItem[]>(),
  rooms: new Map<string, RoomListing[]>(),
};

export const cacheService = {
  posts: communityCacheStores.posts,
  marketplace: communityCacheStores.marketplace,
  rooms: communityCacheStores.rooms,
  async invalidate(_event?: string, _payload?: Record<string, unknown>) {},
  async clear() {
    communityCacheStores.posts.clear();
    communityCacheStores.marketplace.clear();
    communityCacheStores.rooms.clear();
  },
};

