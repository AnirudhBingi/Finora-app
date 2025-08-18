import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import { CommunityPost, FeedItem, CommunityEvent, CommunityAnnouncement, User, Group, Friendship } from "../types";
import { UnifiedCommunityService } from "./UnifiedCommunityService";
import dataSyncService from "./dataSyncService";

export interface FeedAlgorithmConfig {
  // Priority weights (0-1, higher = more important)
  friendPostWeight: number;
  groupPostWeight: number;
  communityPostWeight: number;

  // Time decay factors
  timeDecayFactor: number;

  // Engagement boost factors
  likeBoostFactor: number;
  commentBoostFactor: number;
  shareBoostFactor: number;

  // Content type preferences
  accommodationBoost: number;
  marketplaceBoost: number;
  eventBoost: number;
  questionBoost: number;

  // User reliability score influence
  reliabilityScoreWeight: number;

  // Maximum items per feed
  maxFeedItems: number;

  // Cache duration (in minutes)
  cacheDuration: number;
}

export interface FeedScore {
  item: FeedItem;
  score: number;
  factors: {
    baseScore: number;
    friendBoost: number;
    groupBoost: number;
    timeDecay: number;
    engagementBoost: number;
    contentTypeBoost: number;
    reliabilityBoost: number;
  };
}

export class FeedAlgorithmService {
  private static defaultConfig: FeedAlgorithmConfig = {
    friendPostWeight: 0.8,
    groupPostWeight: 0.6,
    communityPostWeight: 0.3,
    timeDecayFactor: 0.1,
    likeBoostFactor: 0.05,
    commentBoostFactor: 0.1,
    shareBoostFactor: 0.15,
    accommodationBoost: 0.2,
    marketplaceBoost: 0.15,
    eventBoost: 0.25,
    questionBoost: 0.1,
    reliabilityScoreWeight: 0.1,
    maxFeedItems: 50,
    cacheDuration: 5,
  };

  private static feedCache: Map<string, { items: FeedItem[]; timestamp: number }> = new Map();

  /**
   * Generate personalized feed for a user
   */
  static async generatePersonalizedFeed(
    userId: string,
    config: Partial<FeedAlgorithmConfig> = {},
  ): Promise<FeedItem[]> {
    const finalConfig = { ...this.defaultConfig, ...config };

    // Check cache first
    const cacheKey = `feed_${userId}`;
    const cached = this.feedCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < finalConfig.cacheDuration * 60 * 1000) {
      return cached.items;
    }

    try {
      // Step 1: Get user's social connections
      const userConnections = await this.getUserConnections(userId);

      // Step 2: Collect all potential feed items
      const allItems = await this.collectFeedItems(userId, userConnections);

      // Step 3: Score and rank items
      const scoredItems = await this.scoreFeedItems(allItems, userId, userConnections, finalConfig);

      // Step 4: Sort by score and limit
      const sortedItems = scoredItems
        .sort((a, b) => b.score - a.score)
        .slice(0, finalConfig.maxFeedItems)
        .map((item) => item.item);

      // Cache the result
      this.feedCache.set(cacheKey, {
        items: sortedItems,
        timestamp: Date.now(),
      });

      return sortedItems;
    } catch (error) {
      console.error("Error generating personalized feed:", error);
      return [];
    }
  }

  /**
   * Get user's friends, groups, and other connections
   */
  private static async getUserConnections(userId: string) {
    const connections = {
      friends: [] as string[],
      groups: [] as string[],
      friendOfFriends: [] as string[],
      recentInteractions: [] as string[],
    };

    try {
      // Get user's friends
      const friendships = await dataSyncService.getFriendships(userId);
      connections.friends = friendships
        .filter((f) => f.status === "active")
        .map((f) => (f.user1Id === userId ? f.user2Id : f.user1Id));

      // Get user's groups
      const userGroups = await dataSyncService.getGroups(userId);
      connections.groups = userGroups.map((g) => g.id);

      // Get friends of friends (for broader social network)
      const friendOfFriends = new Set<string>();
      for (const friendId of connections.friends) {
        const friendFriendships = await dataSyncService.getFriendships(friendId);
        friendFriendships
          .filter((f) => f.status === "active")
          .forEach((f) => {
            const friendOfFriend = f.user1Id === friendId ? f.user2Id : f.user1Id;
            if (friendOfFriend !== userId && !connections.friends.includes(friendOfFriend)) {
              friendOfFriends.add(friendOfFriend);
            }
          });
      }
      connections.friendOfFriends = Array.from(friendOfFriends);

      // Get recent interactions (users the current user has interacted with)
      const recentInteractions = await this.getRecentInteractions(userId);
      connections.recentInteractions = recentInteractions;
    } catch (error) {
      console.error("Error getting user connections:", error);
    }

    return connections;
  }

  /**
   * Get users the current user has recently interacted with
   */
  private static async getRecentInteractions(userId: string): Promise<string[]> {
    try {
      // Get recent expenses, comments, likes, etc.
      const recentInteractions = new Set<string>();

      // Get recent expenses (people user has split bills with)
      const recentExpenses = await dataSyncService.getExpenses(userId);
      recentExpenses.forEach((expense) => {
        expense.splitBetween.forEach((memberId) => {
          if (memberId !== userId) {
            recentInteractions.add(memberId);
          }
        });
      });

      // Get recent comments (people user has commented on)
      const recentComments = await UnifiedCommunityService.getInstance().getCommunityPosts({ userId, limit: 10 });
      recentComments.forEach((comment) => {
        if (comment.userId !== userId) {
          recentInteractions.add(comment.userId);
        }
      });

      return Array.from(recentInteractions);
    } catch (error) {
      console.error("Error getting recent interactions:", error);
      return [];
    }
  }

  /**
   * Collect all potential feed items from various sources
   */
  private static async collectFeedItems(
    userId: string,
    connections: { friends: string[]; groups: string[]; friendOfFriends: string[]; recentInteractions: string[] },
  ): Promise<FeedItem[]> {
    const allItems: FeedItem[] = [];

    try {
      // 1. Posts from friends (highest priority)
      for (const friendId of connections.friends) {
        const friendPosts = await UnifiedCommunityService.getInstance().getCommunityPosts({
          userId: friendId,
          limit: 10,
        });
        friendPosts.forEach((post) => {
          allItems.push({
            id: `post-${post.id}`,
            type: "post",
            data: post,
            createdAt: post.createdAt,
            priority: "high",
          });
        });
      }

      // 2. Posts from user's groups
      for (const groupId of connections.groups) {
        const groupPosts = await this.getGroupPosts(groupId);
        groupPosts.forEach((post) => {
          allItems.push({
            id: `post-${post.id}`,
            type: "post",
            data: post,
            createdAt: post.createdAt,
            priority: "high",
          });
        });
      }

      // 3. Posts from friends of friends
      for (const friendOfFriendId of connections.friendOfFriends.slice(0, 20)) {
        // Limit to avoid too many queries
        const friendOfFriendPosts = await UnifiedCommunityService.getInstance().getCommunityPosts({
          userId: friendOfFriendId,
          limit: 5,
        });
        friendOfFriendPosts.forEach((post) => {
          allItems.push({
            id: `post-${post.id}`,
            type: "post",
            data: post,
            createdAt: post.createdAt,
            priority: "medium",
          });
        });
      }

      // 4. Posts from recent interactions
      for (const interactionId of connections.recentInteractions.slice(0, 10)) {
        const interactionPosts = await UnifiedCommunityService.getInstance().getCommunityPosts({
          userId: interactionId,
          limit: 3,
        });
        interactionPosts.forEach((post) => {
          allItems.push({
            id: `post-${post.id}`,
            type: "post",
            data: post,
            createdAt: post.createdAt,
            priority: "medium",
          });
        });
      }

      // 5. Community events
      // Community events not yet implemented in unified service
      const communityEvents: any[] = [];
      communityEvents.forEach((event) => {
        allItems.push({
          id: `event-${event.id}`,
          type: "community_event",
          data: event,
          createdAt: event.createdAt,
          priority: "high",
        });
      });

      // 6. System announcements
      // Announcements not yet implemented in unified service
      const announcements: any[] = [];
      announcements.forEach((announcement) => {
        allItems.push({
          id: `announcement-${announcement.id}`,
          type: "system_announcement",
          data: announcement,
          createdAt: announcement.createdAt,
          priority: announcement.priority,
          isPinned: announcement.isPinned,
        });
      });

      // 7. Popular community posts (fallback content)
      const popularPosts = await UnifiedCommunityService.getInstance().getCommunityPosts({ limit: 20 });
      popularPosts.forEach((post) => {
        // Only add if not already included from friends/groups
        const alreadyIncluded = allItems.some(
          (item) => item.type === "post" && (item.data as CommunityPost).id === post.id,
        );

        if (!alreadyIncluded) {
          allItems.push({
            id: `post-${post.id}`,
            type: "post",
            data: post,
            createdAt: post.createdAt,
            priority: "low",
          });
        }
      });
    } catch (error) {
      console.error("Error collecting feed items:", error);
    }

    return allItems;
  }

  /**
   * Get posts from a specific group
   */
  private static async getGroupPosts(groupId: string): Promise<CommunityPost[]> {
    try {
      // This would query posts that are tagged with the group or shared in the group
      const groupPosts = await UnifiedCommunityService.getInstance().getCommunityPosts({
        // Add group filter when implemented
        limit: 10,
      });
      return groupPosts;
    } catch (error) {
      console.error("Error getting group posts:", error);
      return [];
    }
  }

  /**
   * Score feed items based on various factors
   */
  private static async scoreFeedItems(
    items: FeedItem[],
    userId: string,
    connections: { friends: string[]; groups: string[]; friendOfFriends: string[]; recentInteractions: string[] },
    config: FeedAlgorithmConfig,
  ): Promise<FeedScore[]> {
    const scoredItems: FeedScore[] = [];

    for (const item of items) {
      const score = await this.calculateItemScore(item, userId, connections, config);
      scoredItems.push(score);
    }

    return scoredItems;
  }

  /**
   * Calculate score for a single feed item
   */
  private static async calculateItemScore(
    item: FeedItem,
    userId: string,
    connections: { friends: string[]; groups: string[]; friendOfFriends: string[]; recentInteractions: string[] },
    config: FeedAlgorithmConfig,
  ): Promise<FeedScore> {
    const factors = {
      baseScore: 0,
      friendBoost: 0,
      groupBoost: 0,
      timeDecay: 0,
      engagementBoost: 0,
      contentTypeBoost: 0,
      reliabilityBoost: 0,
    };

    let totalScore = 0;

    // Base score based on item type
    factors.baseScore = this.getBaseScore(item);
    totalScore += factors.baseScore;

    // Friend boost
    if (item.type === "post") {
      const post = item.data as CommunityPost;
      if (connections.friends.includes(post.userId)) {
        factors.friendBoost = config.friendPostWeight;
        totalScore += factors.friendBoost;
      } else if (connections.friendOfFriends.includes(post.userId)) {
        factors.friendBoost = config.friendPostWeight * 0.5;
        totalScore += factors.friendBoost;
      } else if (connections.recentInteractions.includes(post.userId)) {
        factors.friendBoost = config.friendPostWeight * 0.3;
        totalScore += factors.friendBoost;
      }
    }

    // Group boost (if post is from user's group)
    if (item.type === "post") {
      const post = item.data as CommunityPost;
      // Check if post is related to user's groups
      // This would be implemented when group posts are properly tagged
      factors.groupBoost = config.groupPostWeight * 0.5; // Placeholder
      totalScore += factors.groupBoost;
    }

    // Time decay (newer posts get higher scores)
    const hoursSinceCreation = (Date.now() - item.createdAt.getTime()) / (1000 * 60 * 60);
    factors.timeDecay = Math.exp(-config.timeDecayFactor * hoursSinceCreation);
    totalScore += factors.timeDecay;

    // Engagement boost
    if (item.type === "post") {
      const post = item.data as CommunityPost;
      factors.engagementBoost =
        post.likes * config.likeBoostFactor +
        post.comments * config.commentBoostFactor +
        post.shares * config.shareBoostFactor;
      totalScore += factors.engagementBoost;
    }

    // Content type boost
    if (item.type === "post") {
      const post = item.data as CommunityPost;
      factors.contentTypeBoost = this.getContentTypeBoost(post.type, config);
      totalScore += factors.contentTypeBoost;
    }

    // Reliability score boost
    if (item.type === "post") {
      const post = item.data as CommunityPost;
      factors.reliabilityBoost = post.userReliabilityScore * config.reliabilityScoreWeight;
      totalScore += factors.reliabilityBoost;
    }

    // Priority boost
    if (item.priority === "high") {
      totalScore += 2;
    } else if (item.priority === "medium") {
      totalScore += 1;
    }

    // Pinned items boost
    if (item.isPinned) {
      totalScore += 3;
    }

    return {
      item,
      score: totalScore,
      factors,
    };
  }

  /**
   * Get base score for different item types
   */
  private static getBaseScore(item: FeedItem): number {
    switch (item.type) {
      case "post":
        return 1;
      case "community_event":
        return 2;
      case "system_announcement":
        return 3;
      case "leaderboard_update":
        return 0.5;
      case "badge_awarded":
        return 1.5;
      default:
        return 1;
    }
  }

  /**
   * Get content type boost based on post type
   */
  private static getContentTypeBoost(postType: CommunityPost["type"], config: FeedAlgorithmConfig): number {
    switch (postType) {
      case "accommodation":
        return config.accommodationBoost;
      case "marketplace":
        return config.marketplaceBoost;
      case "event":
        return config.eventBoost;
      case "question":
        return config.questionBoost;
      default:
        return 0;
    }
  }

  /**
   * Clear feed cache for a user
   */
  static clearUserFeedCache(userId: string): void {
    const cacheKey = `feed_${userId}`;
    this.feedCache.delete(cacheKey);
  }

  /**
   * Clear all feed cache
   */
  static clearAllFeedCache(): void {
    this.feedCache.clear();
  }

  /**
   * Get feed insights for a user
   */
  static async getFeedInsights(userId: string): Promise<{
    totalPosts: number;
    friendPosts: number;
    groupPosts: number;
    communityPosts: number;
    averageEngagement: number;
    topContentTypes: string[];
  }> {
    try {
      const connections = await this.getUserConnections(userId);
      const feedItems = await this.collectFeedItems(userId, connections);

      const insights = {
        totalPosts: feedItems.length,
        friendPosts: 0,
        groupPosts: 0,
        communityPosts: 0,
        averageEngagement: 0,
        topContentTypes: [] as string[],
      };

      const contentTypeCounts: { [key: string]: number } = {};
      let totalEngagement = 0;

      feedItems.forEach((item) => {
        if (item.type === "post") {
          const post = item.data as CommunityPost;

          if (connections.friends.includes(post.userId)) {
            insights.friendPosts++;
          } else if (connections.groups.length > 0) {
            insights.groupPosts++;
          } else {
            insights.communityPosts++;
          }

          // Count content types
          contentTypeCounts[post.type] = (contentTypeCounts[post.type] || 0) + 1;

          // Calculate engagement
          totalEngagement += post.likes + post.comments + post.shares;
        }
      });

      insights.averageEngagement = insights.totalPosts > 0 ? totalEngagement / insights.totalPosts : 0;
      insights.topContentTypes = Object.entries(contentTypeCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .map(([type]) => type);

      return insights;
    } catch (error) {
      console.error("Error getting feed insights:", error);
      return {
        totalPosts: 0,
        friendPosts: 0,
        groupPosts: 0,
        communityPosts: 0,
        averageEngagement: 0,
        topContentTypes: [],
      };
    }
  }
}
