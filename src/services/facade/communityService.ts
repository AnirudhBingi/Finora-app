/**
 * Community Service - Root Facade
 * 
 * This is a lightweight wrapper that re-exports focused service modules.
 * Maintains backward compatibility with existing imports.
 * 
 * Structure:
 * - Feed: feedService (unified feed assembly and filtering)
 * - Posts: postsService (community posts CRUD)
 * - Marketplace: marketplaceService (marketplace items)
 * - Rooms: roomsService (room listings and roommate searches)
 * - Events: eventsService (community events)
 * - Comments: commentsService (feed comments)
 * - Media: mediaService (media uploads)
 * - Cache: cacheService (data caching)
 * - Stats: statsService (statistics)
 * - Meta: metaService (badges, tags, leaderboards)
 */

import { feedService } from './community/modules/feedService';
import { postsService } from './community/modules/postsService';
import { marketplaceService } from './community/modules/marketplaceService';
import { roomsService } from './community/modules/roomsService';
import { eventsService } from './community/modules/eventsService';
import { commentsService } from './community/modules/commentsService';
import { mediaService } from './community/modules/mediaService';
import { cacheService } from './community/modules/cacheService';
import { metaService } from './community/modules/metaService';

// Re-export types for backward compatibility
export type { UnifiedFeedItem, UnifiedFeedItemType } from './community/types';

// Root service facade - re-exports modules in same structure
export const communityService = {
  async hydrateCommunity(userId: string) {
    if (!userId) return;
    const [posts, marketplace, rooms] = await Promise.all([
      postsService.getPosts({ pageSize: 10 }),
      marketplaceService.getMarketplaceItems({ pageSize: 10 }),
      roomsService.getRoomListings({ pageSize: 10 }),
    ]);
    cacheService.posts.set(userId, posts.posts ?? []);
    cacheService.marketplace.set(userId, marketplace.items ?? []);
    cacheService.rooms.set(userId, rooms.listings ?? []);
  },
  feed: feedService,
  posts: postsService,
  marketplace: marketplaceService,
  rooms: roomsService,
  events: eventsService,
  comments: commentsService,
  media: mediaService,
  cache: cacheService,
  stats: {
    async invalidate(_userId?: string) {},
  },
  meta: metaService,
};

export default communityService;
