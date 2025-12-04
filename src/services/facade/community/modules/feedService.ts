/**
 * Feed Service Module
 * Handles unified feed assembly and filtering
 */

import type { UnifiedFeedItem } from '../types';
import type {
  CommunityPost,
  MarketplaceItem,
  RoomListing,
  RoommateSearch,
  CommunityEvent,
} from '../../../../types/community';

export const feedService = {
  assembleLocal(
    data: {
      communityPosts?: CommunityPost[];
      marketplaceItems?: MarketplaceItem[];
      roomListings?: RoomListing[];
      roommateSearches?: RoommateSearch[];
      communityEvents?: CommunityEvent[];
    } = {},
    _options: {
      postViews?: Record<string, number>;
      storyWindowMs?: number;
      userId?: string | null;
    } = {},
  ): { items: UnifiedFeedItem[] } {
    const items: UnifiedFeedItem[] = [];
    const now = new Date();

    if (Array.isArray(data.communityPosts)) {
      data.communityPosts.forEach((post) => {
        items.push({
          id: post.id,
          type: 'post',
          data: post,
          timestamp: post.createdAt ?? now,
        });
      });
    }

    if (Array.isArray(data.marketplaceItems)) {
      data.marketplaceItems.forEach((item) => {
        items.push({
          id: item.id,
          type: 'marketplace',
          data: item,
          timestamp: item.createdAt ?? now,
        });
      });
    }

    if (Array.isArray(data.roomListings)) {
      data.roomListings.forEach((listing) => {
        items.push({
          id: listing.id,
          type: 'room',
          data: listing,
          timestamp: listing.createdAt ?? now,
        });
      });
    }

    if (Array.isArray(data.roommateSearches)) {
      data.roommateSearches.forEach((search) => {
        items.push({
          id: search.id,
          type: 'roommate',
          data: search,
          timestamp: search.createdAt ?? now,
        });
      });
    }

    if (Array.isArray(data.communityEvents)) {
      data.communityEvents.forEach((event) => {
        items.push({
          id: event.id,
          type: 'event',
          data: event,
          timestamp: event.startDate ?? event.createdAt ?? now,
        });
      });
    }

    items.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    return { items };
  },
  filter(data: UnifiedFeedItem[] = [], selectedCategory?: string, _userId?: string | null): UnifiedFeedItem[] {
    const list = Array.isArray(data) ? data : [];

    switch (selectedCategory) {
      case 'marketplace':
        return list.filter((item) => item.type === 'marketplace');
      case 'housing':
        return list.filter((item) => item.type === 'room');
      case 'roommates':
        return list.filter((item) => item.type === 'roommate');
      case 'events':
        return list.filter((item) => item.type === 'event');
      case 'leaderboard':
        return [];
      case 'saved':
      case 'feed':
      default:
        return list;
    }
  },
};

