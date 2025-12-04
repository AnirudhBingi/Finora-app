import { CommunityPost, MarketplaceItem, RoomListing, RoommateSearch, CommunityEvent, ReliabilityScore, User } from '../types';

export interface FeedItem {
  id: string;
  type: 'post' | 'marketplace' | 'room' | 'roommate' | 'event';
  data: CommunityPost | MarketplaceItem | RoomListing | RoommateSearch | CommunityEvent;
  timestamp: Date;
  category: string;
  score: number; // Relevance score (0-100)
  reason?: string; // Why this was recommended
}

export interface PersonalizationFactors {
  userReliabilityScore: number;
  userInterests?: string[];
  friendIds: string[];
  recentActivity: {
    viewedCategories: string[];
    likedItems: string[];
    savedItems: string[];
  };
  location?: string;
  budget?: { min: number; max: number };
}

export class ForYouFeedAlgorithm {
  private static instance: ForYouFeedAlgorithm;

  private constructor() {}

  static getInstance(): ForYouFeedAlgorithm {
    if (!ForYouFeedAlgorithm.instance) {
      ForYouFeedAlgorithm.instance = new ForYouFeedAlgorithm();
    }
    return ForYouFeedAlgorithm.instance;
  }

  /**
   * Generate personalized feed with scoring
   */
  generateForYouFeed(
    allContent: {
      posts: CommunityPost[];
      marketplace: MarketplaceItem[];
      rooms: RoomListing[];
      roommates: RoommateSearch[];
      events: CommunityEvent[];
    },
    factors: PersonalizationFactors,
    creatorScores: Map<string, ReliabilityScore>
  ): FeedItem[] {
    const feedItems: FeedItem[] = [];

    // Convert all content to feed items with scores
    allContent.posts.forEach(post => {
      feedItems.push({
        id: `post_${post.id}`,
        type: 'post',
        data: post,
        timestamp: post.createdAt,
        category: 'Community Post',
        score: this.scorePost(post, factors, creatorScores),
        reason: this.getRecommendationReason(post, factors, creatorScores),
      });
    });

    allContent.marketplace.forEach(item => {
      feedItems.push({
        id: `marketplace_${item.id}`,
        type: 'marketplace',
        data: item,
        timestamp: item.createdAt,
        category: 'Marketplace',
        score: this.scoreMarketplaceItem(item, factors, creatorScores),
        reason: this.getRecommendationReason(item, factors, creatorScores),
      });
    });

    allContent.rooms.forEach(room => {
      feedItems.push({
        id: `room_${room.id}`,
        type: 'room',
        data: room,
        timestamp: room.createdAt,
        category: 'Housing',
        score: this.scoreRoomListing(room, factors, creatorScores),
        reason: this.getRecommendationReason(room, factors, creatorScores),
      });
    });

    allContent.roommates.forEach(search => {
      feedItems.push({
        id: `roommate_${search.id}`,
        type: 'roommate',
        data: search,
        timestamp: search.createdAt,
        category: 'Roommate Search',
        score: this.scoreRoommateSearch(search, factors, creatorScores),
        reason: this.getRecommendationReason(search, factors, creatorScores),
      });
    });

    allContent.events.forEach(event => {
      feedItems.push({
        id: `event_${event.id}`,
        type: 'event',
        data: event,
        timestamp: event.createdAt,
        category: 'Event',
        score: this.scoreEvent(event, factors, creatorScores),
        reason: this.getRecommendationReason(event, factors, creatorScores),
      });
    });

    // Sort by score (highest first) and recency
    return feedItems.sort((a, b) => {
      // Primary sort by score
      if (Math.abs(a.score - b.score) > 10) {
        return b.score - a.score;
      }
      // Secondary sort by recency for similar scores
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    });
  }

  /**
   * Score a community post
   */
  private scorePost(
    post: CommunityPost,
    factors: PersonalizationFactors,
    creatorScores: Map<string, ReliabilityScore>
  ): number {
    let score = 50; // Base score

    // Creator reliability (0-20 points)
    const creatorScore = creatorScores.get(post.userId);
    if (creatorScore) {
      score += (creatorScore.score / 100) * 20;
    }

    // Friend boost (0-15 points)
    if (factors.friendIds.includes(post.userId)) {
      score += 15;
    }

    // Recency (0-15 points)
    const hoursAgo = (Date.now() - new Date(post.createdAt).getTime()) / (1000 * 60 * 60);
    if (hoursAgo < 1) score += 15;
    else if (hoursAgo < 6) score += 10;
    else if (hoursAgo < 24) score += 5;

    // Engagement (0-10 points)
    const engagement = (post.likes?.length || 0) + (post.comments?.length || 0);
    score += Math.min(10, engagement / 2);

    return Math.min(100, Math.round(score));
  }

  /**
   * Score a marketplace item
   */
  private scoreMarketplaceItem(
    item: MarketplaceItem,
    factors: PersonalizationFactors,
    creatorScores: Map<string, ReliabilityScore>
  ): number {
    let score = 50;

    // Seller reliability (0-25 points) - Very important for marketplace
    const sellerScore = creatorScores.get(item.sellerId);
    if (sellerScore) {
      score += (sellerScore.score / 100) * 25;
    }

    // Price range match (0-15 points)
    if (factors.budget) {
      if (item.price >= factors.budget.min && item.price <= factors.budget.max) {
        score += 15;
      } else if (item.price <= factors.budget.max * 1.2) {
        score += 8; // Slightly over budget
      }
    }

    // Location match (0-10 points)
    if (factors.location && item.location?.toLowerCase().includes(factors.location.toLowerCase())) {
      score += 10;
    }

    // Recency (0-10 points)
    const hoursAgo = (Date.now() - new Date(item.createdAt).getTime()) / (1000 * 60 * 60);
    if (hoursAgo < 1) score += 10;
    else if (hoursAgo < 6) score += 7;
    else if (hoursAgo < 24) score += 4;

    // Interest match (0-10 points)
    if (factors.userInterests && item.category && 
        factors.userInterests.includes(item.category.toLowerCase())) {
      score += 10;
    }

    return Math.min(100, Math.round(score));
  }

  /**
   * Score a room listing
   */
  private scoreRoomListing(
    room: RoomListing,
    factors: PersonalizationFactors,
    creatorScores: Map<string, ReliabilityScore>
  ): number {
    let score = 50;

    // Landlord reliability (0-25 points)
    const landlordScore = creatorScores.get(room.landlordId);
    if (landlordScore) {
      score += (landlordScore.score / 100) * 25;
    }

    // Budget match (0-20 points) - Critical for housing
    if (factors.budget) {
      const rent = room.rent || 0;
      if (rent >= factors.budget.min && rent <= factors.budget.max) {
        score += 20;
      } else if (rent <= factors.budget.max * 1.1) {
        score += 10;
      }
    }

    // Location match (0-15 points) - Very important
    if (factors.location && room.location?.toLowerCase().includes(factors.location.toLowerCase())) {
      score += 15;
    }

    // Recency (0-10 points)
    const daysAgo = (Date.now() - new Date(room.createdAt).getTime()) / (1000 * 60 * 60 * 24);
    if (daysAgo < 1) score += 10;
    else if (daysAgo < 3) score += 7;
    else if (daysAgo < 7) score += 4;

    return Math.min(100, Math.round(score));
  }

  /**
   * Score a roommate search
   */
  private scoreRoommateSearch(
    search: RoommateSearch,
    factors: PersonalizationFactors,
    creatorScores: Map<string, ReliabilityScore>
  ): number {
    let score = 50;

    // Searcher reliability (0-30 points) - Critical for roommate trust
    const searcherScore = creatorScores.get(search.userId);
    if (searcherScore) {
      score += (searcherScore.score / 100) * 30;
    }

    // Budget compatibility (0-20 points)
    if (factors.budget && search.budget) {
      const overlapMin = Math.max(factors.budget.min, search.budget.min);
      const overlapMax = Math.min(factors.budget.max, search.budget.max);
      if (overlapMax >= overlapMin) {
        const overlapPercentage = (overlapMax - overlapMin) / ((factors.budget.max - factors.budget.min) || 1);
        score += overlapPercentage * 20;
      }
    }

    // Location match (0-15 points)
    if (factors.location && search.preferredLocation?.toLowerCase().includes(factors.location.toLowerCase())) {
      score += 15;
    }

    // Recency (0-10 points)
    const daysAgo = (Date.now() - new Date(search.createdAt).getTime()) / (1000 * 60 * 60 * 24);
    if (daysAgo < 1) score += 10;
    else if (daysAgo < 3) score += 7;
    else if (daysAgo < 7) score += 4;

    return Math.min(100, Math.round(score));
  }

  /**
   * Score an event
   */
  private scoreEvent(
    event: CommunityEvent,
    factors: PersonalizationFactors,
    creatorScores: Map<string, ReliabilityScore>
  ): number {
    let score = 50;

    // Organizer reliability (0-20 points)
    const organizerScore = creatorScores.get(event.organizerId);
    if (organizerScore) {
      score += (organizerScore.score / 100) * 20;
    }

    // Friend hosting (0-15 points)
    if (factors.friendIds.includes(event.organizerId)) {
      score += 15;
    }

    // Location match (0-10 points)
    if (factors.location && event.location?.toLowerCase().includes(factors.location.toLowerCase())) {
      score += 10;
    }

    // Event proximity (0-15 points)
    const eventDate = new Date(event.date);
    const daysUntil = (eventDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    if (daysUntil > 0 && daysUntil <= 7) {
      score += 15; // Event happening this week
    } else if (daysUntil > 7 && daysUntil <= 30) {
      score += 10; // Event this month
    }

    // Attendance (0-10 points)
    const attendees = event.attendees?.length || 0;
    score += Math.min(10, attendees / 2);

    return Math.min(100, Math.round(score));
  }

  /**
   * Get recommendation reason
   */
  private getRecommendationReason(
    item: any,
    factors: PersonalizationFactors,
    creatorScores: Map<string, ReliabilityScore>
  ): string {
    const reasons: string[] = [];

    // Check creator
    const creatorId = item.userId || item.sellerId || item.landlordId || item.organizerId;
    if (creatorId) {
      const creatorScore = creatorScores.get(creatorId);
      if (creatorScore && creatorScore.score >= 90) {
        reasons.push('Highly reliable creator');
      }
      
      if (factors.friendIds.includes(creatorId)) {
        reasons.push('Posted by your friend');
      }
    }

    // Check recency
    const hoursAgo = (Date.now() - new Date(item.createdAt).getTime()) / (1000 * 60 * 60);
    if (hoursAgo < 1) {
      reasons.push('Just posted');
    } else if (hoursAgo < 6) {
      reasons.push('New today');
    }

    // Check location
    if (factors.location && item.location?.toLowerCase().includes(factors.location.toLowerCase())) {
      reasons.push('Near you');
    }

    // Check budget (for marketplace and housing)
    if (factors.budget && (item.price || item.rent)) {
      const amount = item.price || item.rent;
      if (amount >= factors.budget.min && amount <= factors.budget.max) {
        reasons.push('In your budget');
      }
    }

    // Check engagement
    const likes = item.likes?.length || 0;
    if (likes > 10) {
      reasons.push('Popular');
    }

    return reasons.length > 0 ? reasons[0] : 'Recommended for you';
  }

  /**
   * Filter feed to show only high-reliability creators
   */
  filterByReliability(
    items: FeedItem[],
    minScore: number,
    creatorScores: Map<string, ReliabilityScore>
  ): FeedItem[] {
    return items.filter(item => {
      const data = item.data as any;
      const creatorId = data.userId || data.sellerId || data.landlordId || data.organizerId;
      if (!creatorId) return false;

      const creatorScore = creatorScores.get(creatorId);
      return creatorScore && creatorScore.score >= minScore;
    });
  }

  /**
   * Diversify feed (mix content types)
   */
  diversifyFeed(items: FeedItem[], maxConsecutiveSameType: number = 2): FeedItem[] {
    const result: FeedItem[] = [];
    const remaining = [...items];
    let lastType: string | null = null;
    let sameTypeCount = 0;

    while (remaining.length > 0) {
      // Find next item with different type if we've had too many of same type
      let nextIndex = 0;
      
      if (lastType && sameTypeCount >= maxConsecutiveSameType) {
        nextIndex = remaining.findIndex(item => item.type !== lastType);
        if (nextIndex === -1) {
          // No different type available, reset counter
          nextIndex = 0;
          sameTypeCount = 0;
        }
      }

      const item = remaining.splice(nextIndex, 1)[0];
      result.push(item);

      if (item.type === lastType) {
        sameTypeCount++;
      } else {
        lastType = item.type;
        sameTypeCount = 1;
      }
    }

    return result;
  }

  /**
   * Boost content from highly reliable users
   */
  applyTrustBoost(
    items: FeedItem[],
    creatorScores: Map<string, ReliabilityScore>
  ): FeedItem[] {
    return items.map(item => {
      const data = item.data as any;
      const creatorId = data.userId || data.sellerId || data.landlordId || data.organizerId;
      
      if (creatorId) {
        const creatorScore = creatorScores.get(creatorId);
        if (creatorScore) {
          // Boost score for highly reliable creators
          if (creatorScore.score >= 90) {
            item.score = Math.min(100, item.score + 15);
          } else if (creatorScore.score >= 75) {
            item.score = Math.min(100, item.score + 8);
          }
        }
      }

      return item;
    });
  }

  /**
   * Insert featured/sponsored content
   */
  insertFeaturedContent(
    items: FeedItem[],
    featuredItems: FeedItem[],
    interval: number = 10
  ): FeedItem[] {
    const result = [...items];
    let insertIndex = interval;
    let featuredIndex = 0;

    while (featuredIndex < featuredItems.length && insertIndex < result.length) {
      result.splice(insertIndex, 0, {
        ...featuredItems[featuredIndex],
        score: 100, // Featured items get top score
        reason: 'Featured',
      });
      insertIndex += interval + 1;
      featuredIndex++;
    }

    return result;
  }

  /**
   * Calculate compatibility score for roommate matching
   */
  calculateCompatibilityScore(
    search1: RoommateSearch,
    search2: RoommateSearch | User,
    score1: ReliabilityScore,
    score2?: ReliabilityScore
  ): {
    compatibilityPercentage: number;
    matchingFactors: string[];
    mismatchingFactors: string[];
  } {
    let matches = 0;
    let total = 0;
    const matchingFactors: string[] = [];
    const mismatchingFactors: string[] = [];

    // Reliability score similarity (weight: 2)
    total += 2;
    if (score2) {
      const scoreDiff = Math.abs(score1.score - score2.score);
      if (scoreDiff <= 10) {
        matches += 2;
        matchingFactors.push('Similar reliability scores');
      } else {
        mismatchingFactors.push('Different reliability levels');
      }
    }

    // Budget compatibility (weight: 2)
    if ('budget' in search2 && search1.budget && search2.budget) {
      total += 2;
      const overlapMin = Math.max(search1.budget.min, search2.budget.min);
      const overlapMax = Math.min(search1.budget.max, search2.budget.max);
      if (overlapMax >= overlapMin) {
        matches += 2;
        matchingFactors.push('Compatible budgets');
      } else {
        mismatchingFactors.push('Budget mismatch');
      }
    }

    // Location preference (weight: 2)
    if ('preferredLocation' in search2 && search1.preferredLocation && search2.preferredLocation) {
      total += 2;
      if (search1.preferredLocation.toLowerCase() === search2.preferredLocation.toLowerCase()) {
        matches += 2;
        matchingFactors.push('Same preferred location');
      } else {
        mismatchingFactors.push('Different locations');
      }
    }

    // Move-in date (weight: 1)
    if ('moveInDate' in search2 && search1.moveInDate && search2.moveInDate) {
      total += 1;
      const daysDiff = Math.abs(
        new Date(search1.moveInDate).getTime() - new Date(search2.moveInDate).getTime()
      ) / (1000 * 60 * 60 * 24);
      if (daysDiff <= 14) {
        matches += 1;
        matchingFactors.push('Similar move-in dates');
      }
    }

    // Lifestyle preferences (weight: 1 each)
    const lifestyleFactors = [
      { key: 'smoker', label: 'Smoking preference' },
      { key: 'pets', label: 'Pet preference' },
      { key: 'vegetarian', label: 'Diet preference' },
      { key: 'workFromHome', label: 'Work schedule' },
    ];

    lifestyleFactors.forEach(factor => {
      if (factor.key in search1 && factor.key in search2) {
        total += 1;
        if (search1[factor.key as keyof RoommateSearch] === search2[factor.key as keyof typeof search2]) {
          matches += 1;
          matchingFactors.push(factor.label);
        } else {
          mismatchingFactors.push(factor.label);
        }
      }
    });

    const compatibilityPercentage = total > 0 ? Math.round((matches / total) * 100) : 0;

    return {
      compatibilityPercentage,
      matchingFactors,
      mismatchingFactors,
    };
  }
}

export const forYouFeedAlgorithm = ForYouFeedAlgorithm.getInstance();

