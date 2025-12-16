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
  sort(data: UnifiedFeedItem[] = [], sortBy: 'newest' | 'most_liked' | 'trending' = 'newest'): UnifiedFeedItem[] {
    const list = Array.isArray(data) ? [...data] : [];

    switch (sortBy) {
      case 'newest':
        return list.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      
      case 'most_liked':
        return list.sort((a, b) => {
          const aLikes = this.getLikesCount(a);
          const bLikes = this.getLikesCount(b);
          if (aLikes !== bLikes) {
            return bLikes - aLikes;
          }
          // If same likes, sort by newest
          return b.timestamp.getTime() - a.timestamp.getTime();
        });
      
      case 'trending':
        return list.sort((a, b) => {
          const aScore = this.calculateTrendingScore(a);
          const bScore = this.calculateTrendingScore(b);
          if (aScore !== bScore) {
            return bScore - aScore;
          }
          // If same score, sort by newest
          return b.timestamp.getTime() - a.timestamp.getTime();
        });
      
      default:
        return list.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    }
  },
  getLikesCount(item: UnifiedFeedItem): number {
    const data = item.data as any;
    if (typeof data.likes === 'number') {
      return data.likes;
    }
    if (data.likedBy && typeof data.likedBy === 'object') {
      return Object.values(data.likedBy).filter(v => v === true).length;
    }
    return 0;
  },
  getCommentsCount(item: UnifiedFeedItem): number {
    const data = item.data as any;
    if (typeof data.comments === 'number') {
      return data.comments;
    }
    return 0;
  },
  calculateTrendingScore(item: UnifiedFeedItem): number {
    const now = Date.now();
    const createdAt = item.timestamp.getTime();
    const ageInHours = (now - createdAt) / (1000 * 60 * 60);
    
    // Time decay factor: posts get less relevant as they age
    // Exponential decay: score decreases by half every 24 hours
    const timeDecay = Math.pow(0.5, ageInHours / 24);
    
    // Engagement metrics
    const likes = this.getLikesCount(item);
    const comments = this.getCommentsCount(item);
    
    // Weighted score: likes are worth more than comments
    // Recent engagement is boosted more
    const engagementScore = (likes * 2) + comments;
    
    // Trending score = engagement * time decay
    // This means newer posts with engagement rank higher
    return engagementScore * timeDecay;
  },
};

