import { firestoreService, storageService, functionsService } from "./firebase";
import {
  CommunityPost,
  CommunityMember,
  CommunityBadge,
  VibeTag,
  RoomListing,
  RoommateSearch,
  MarketplaceItem,
  MarketplaceTransaction,
  CommunityLeaderboard,
  ReliabilityScore,
  User,
  RoomListingStatus,
  MarketplaceItemStatus,
} from "../types";
import { CommunityInsightsService } from "./CommunityInsightsService";

export class UnifiedCommunityService {
  private static instance: UnifiedCommunityService;
  private insightsService: CommunityInsightsService;

  private constructor() {
    this.insightsService = CommunityInsightsService.getInstance();
  }

  public static getInstance(): UnifiedCommunityService {
    if (!UnifiedCommunityService.instance) {
      UnifiedCommunityService.instance = new UnifiedCommunityService();
    }
    return UnifiedCommunityService.instance;
  }

  // ==================== COMMUNITY POSTS ====================

  /**
   * Create a new community post
   */
  async createCommunityPost(postData: Omit<CommunityPost, "id" | "createdAt" | "updatedAt">): Promise<string> {
    try {
      // Upload images if provided
      let imageUrls: string[] = [];
      if (postData.images && postData.images.length > 0) {
        imageUrls = await Promise.all(
          postData.images.map(async (image, index) => {
            const fileName = `community-posts/${postData.userId}/${Date.now()}_${index}.jpg`;
            return await storageService.uploadFile(fileName, image);
          }),
        );
      }

      const postId = await firestoreService.createDocument("community_posts", {
        ...postData,
        images: imageUrls,
        likes: 0,
        comments: 0,
        shares: 0,
        views: 0,
        userLiked: false,
        userCommented: false,
        userShared: false,
        isActive: true,
        isVerified: false,
        status: "active",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      console.log("✅ Community post created successfully:", postId);
      return postId;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get community posts with filters
   */
  async getCommunityPosts(filters?: {
    type?: string;
    userId?: string;
    category?: string;
    location?: string;
    limit?: number;
  }): Promise<CommunityPost[]> {
    try {
      const queryFilters: Array<{ field: string; operator: any; value: any }> = [
        { field: "isActive", operator: "==", value: true },
      ];

      if (filters?.type && filters.type !== "all") {
        queryFilters.push({ field: "type", operator: "==", value: filters.type });
      }

      if (filters?.userId) {
        queryFilters.push({ field: "userId", operator: "==", value: filters.userId });
      }

      if (filters?.category) {
        queryFilters.push({ field: "tags", operator: "array-contains", value: filters.category });
      }

      if (filters?.location) {
        queryFilters.push({ field: "location.city", operator: "==", value: filters.location });
      }

      const posts = await firestoreService.queryDocuments(
        "community_posts",
        queryFilters,
        "createdAt",
        "desc",
        filters?.limit,
      );
      return posts as CommunityPost[];
    } catch (error) {
      return [];
    }
  }

  /**
   * Update community post
   */
  async updateCommunityPost(postId: string, updates: Partial<CommunityPost>): Promise<void> {
    try {
      await firestoreService.updateDocument("community_posts", postId, {
        ...updates,
        updatedAt: new Date(),
      });
      console.log("✅ Community post updated successfully");
    } catch (error) {
      console.error("❌ Failed to update community post:", error);
      throw error;
    }
  }

  /**
   * Delete community post
   */
  async deleteCommunityPost(postId: string): Promise<void> {
    try {
      await firestoreService.updateDocument("community_posts", postId, {
        isActive: false,
        status: "removed",
        updatedAt: new Date(),
      });
      console.log("✅ Community post deleted successfully");
    } catch (error) {
      console.error("❌ Failed to delete community post:", error);
      throw error;
    }
  }

  // ==================== ROOM LISTINGS ====================

  /**
   * Create a new room listing
   */
  async createRoomListing(listingData: Omit<RoomListing, "id" | "createdAt" | "updatedAt">): Promise<string> {
    try {
      // Upload photos if provided
      let photoUrls: string[] = [];
      if (listingData.photos && listingData.photos.length > 0) {
        photoUrls = await Promise.all(
          listingData.photos.map(async (photo, index) => {
            const fileName = `room-listings/${listingData.userId}/${Date.now()}_${index}.jpg`;
            return await storageService.uploadFile(fileName, photo);
          }),
        );
      }

      const listingId = await firestoreService.createDocument("room_listings", {
        ...listingData,
        photos: photoUrls,
        status: "active",
        views: 0,
        inquiries: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      console.log("✅ Room listing created successfully:", listingId);
      return listingId;
    } catch (error) {
      console.error("❌ Failed to create room listing:", error);
      throw error;
    }
  }

  /**
   * Get room listings with filters
   */
  async getRoomListings(filters?: {
    city?: string;
    state?: string;
    maxRent?: number;
    roomType?: "shared" | "private";
    limit?: number;
  }): Promise<RoomListing[]> {
    try {
      const queryFilters: Array<{ field: string; operator: any; value: any }> = [
        { field: "status", operator: "==", value: "active" },
      ];

      if (filters?.city) {
        queryFilters.push({ field: "city", operator: "==", value: filters.city });
      }

      if (filters?.state) {
        queryFilters.push({ field: "state", operator: "==", value: filters.state });
      }

      if (filters?.maxRent) {
        queryFilters.push({ field: "rent", operator: "<=", value: filters.maxRent });
      }

      if (filters?.roomType) {
        queryFilters.push({ field: "roomType", operator: "==", value: filters.roomType });
      }

      const listings = await firestoreService.queryDocuments(
        "room_listings",
        queryFilters,
        "createdAt",
        "desc",
        filters?.limit,
      );
      return listings as RoomListing[];
    } catch (error) {
      console.error("❌ Failed to get room listings:", error);
      return [];
    }
  }

  // ==================== MARKETPLACE ====================

  /**
   * Create marketplace item
   */
  async createMarketplaceItem(itemData: Omit<MarketplaceItem, "id" | "createdAt" | "updatedAt">): Promise<string> {
    try {
      // Upload photos if provided
      let photoUrls: string[] = [];
      if (itemData.photos && itemData.photos.length > 0) {
        photoUrls = await Promise.all(
          itemData.photos.map(async (photo, index) => {
            const fileName = `marketplace/${itemData.userId}/${Date.now()}_${index}.jpg`;
            return await storageService.uploadFile(fileName, photo);
          }),
        );
      }

      const itemId = await firestoreService.createDocument("marketplace_items", {
        ...itemData,
        photos: photoUrls,
        status: "active",
        views: 0,
        inquiries: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      console.log("✅ Marketplace item created successfully:", itemId);
      return itemId;
    } catch (error) {
      console.error("❌ Failed to create marketplace item:", error);
      throw error;
    }
  }

  /**
   * Get marketplace items with filters
   */
  async getMarketplaceItems(filters?: {
    category?: string;
    maxPrice?: number;
    condition?: string;
    userId?: string;
    limit?: number;
  }): Promise<MarketplaceItem[]> {
    try {
      const queryFilters: Array<{ field: string; operator: any; value: any }> = [
        { field: "status", operator: "==", value: "active" },
      ];

      if (filters?.category) {
        queryFilters.push({ field: "category", operator: "==", value: filters.category });
      }

      if (filters?.maxPrice) {
        queryFilters.push({ field: "price", operator: "<=", value: filters.maxPrice });
      }

      if (filters?.condition) {
        queryFilters.push({ field: "condition", operator: "==", value: filters.condition });
      }

      if (filters?.userId) {
        queryFilters.push({ field: "userId", operator: "==", value: filters.userId });
      }

      const items = await firestoreService.queryDocuments(
        "marketplace_items",
        queryFilters,
        "createdAt",
        "desc",
        filters?.limit,
      );
      return items as MarketplaceItem[];
    } catch (error) {
      console.error("❌ Failed to get marketplace items:", error);
      return [];
    }
  }

  // ==================== ROOMMATE SEARCH ====================

  /**
   * Create roommate search
   */
  async createRoommateSearch(searchData: Omit<RoommateSearch, "id" | "createdAt" | "updatedAt">): Promise<string> {
    try {
      const searchId = await firestoreService.createDocument("roommate_searches", {
        ...searchData,
        status: "active",
        views: 0,
        inquiries: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      console.log("✅ Roommate search created successfully:", searchId);
      return searchId;
    } catch (error) {
      console.error("❌ Failed to create roommate search:", error);
      throw error;
    }
  }

  /**
   * Get roommate searches with filters
   */
  async getRoommateSearches(filters?: {
    city?: string;
    maxBudget?: number;
    moveInDate?: Date;
    limit?: number;
  }): Promise<RoommateSearch[]> {
    try {
      const queryFilters: Array<{ field: string; operator: any; value: any }> = [
        { field: "status", operator: "==", value: "active" },
      ];

      if (filters?.city) {
        queryFilters.push({ field: "location.city", operator: "==", value: filters.city });
      }

      if (filters?.maxBudget) {
        queryFilters.push({ field: "budget.max", operator: "<=", value: filters.maxBudget });
      }

      if (filters?.moveInDate) {
        queryFilters.push({ field: "moveInDate", operator: ">=", value: filters.moveInDate });
      }

      const searches = await firestoreService.queryDocuments(
        "roommate_searches",
        queryFilters,
        "createdAt",
        "desc",
        filters?.limit,
      );
      return searches as RoommateSearch[];
    } catch (error) {
      console.error("❌ Failed to get roommate searches:", error);
      return [];
    }
  }

  // ==================== COMMUNITY MEMBERS ====================

  /**
   * Get community members
   */
  async getCommunityMembers(filters?: {
    city?: string;
    interests?: string[];
    limit?: number;
  }): Promise<CommunityMember[]> {
    try {
      const queryFilters: Array<{ field: string; operator: any; value: any }> = [
        { field: "isActive", operator: "==", value: true },
      ];

      if (filters?.city) {
        queryFilters.push({ field: "location.city", operator: "==", value: filters.city });
      }

      if (filters?.interests && filters.interests.length > 0) {
        queryFilters.push({ field: "interests", operator: "array-contains-any", value: filters.interests });
      }

      const members = await firestoreService.queryDocuments(
        "community_members",
        queryFilters,
        "reliabilityScore",
        "desc",
        filters?.limit,
      );
      return members as CommunityMember[];
    } catch (error) {
      return [];
    }
  }

  // ==================== RELIABILITY SCORES ====================

  /**
   * Get reliability score for a user
   */
  async getReliabilityScore(userId: string): Promise<ReliabilityScore | null> {
    try {
      const score = await firestoreService.getDocument("reliability_scores", userId);
      return score as ReliabilityScore;
    } catch (error) {
      console.error("❌ Failed to get reliability score:", error);
      return null;
    }
  }

  /**
   * Create reliability score
   */
  async createReliabilityScore(scoreData: Omit<ReliabilityScore, "id">): Promise<string> {
    try {
      const scoreId = await firestoreService.createDocument("reliability_scores", {
        ...scoreData,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      console.log("✅ Reliability score created successfully:", scoreId);
      return scoreId;
    } catch (error) {
      console.error("❌ Failed to create reliability score:", error);
      throw error;
    }
  }

  /**
   * Update reliability score
   */
  async updateReliabilityScore(userId: string, scoreData: Partial<ReliabilityScore>): Promise<void> {
    try {
      await firestoreService.updateDocument("reliability_scores", userId, {
        ...scoreData,
        updatedAt: new Date(),
      });
      console.log("✅ Reliability score updated successfully");
    } catch (error) {
      console.error("❌ Failed to update reliability score:", error);
      throw error;
    }
  }

  // ==================== COMMUNITY BADGES ====================

  /**
   * Get user badges
   */
  async getUserBadges(userId: string): Promise<CommunityBadge[]> {
    try {
      const queryFilters: Array<{ field: string; operator: any; value: any }> = [
        { field: "userId", operator: "==", value: userId },
        { field: "isActive", operator: "==", value: true },
      ];

      const badges = await firestoreService.queryDocuments("community_badges", queryFilters);
      return badges as CommunityBadge[];
    } catch (error) {
      console.error("❌ Failed to get user badges:", error);
      return [];
    }
  }

  // ==================== VIBE TAGS ====================

  /**
   * Get vibe tags for a user
   */
  async getUserVibeTags(userId: string): Promise<VibeTag[]> {
    try {
      const queryFilters: Array<{ field: string; operator: any; value: any }> = [
        { field: "userId", operator: "==", value: userId },
        { field: "isActive", operator: "==", value: true },
      ];

      const tags = await firestoreService.queryDocuments("vibe_tags", queryFilters);
      return tags as VibeTag[];
    } catch (error) {
      console.error("❌ Failed to get user vibe tags:", error);
      return [];
    }
  }

  /**
   * Add vibe tag for a user
   */
  async addVibeTag(tagData: Omit<VibeTag, "id">): Promise<string> {
    try {
      const tagId = await firestoreService.createDocument("vibe_tags", {
        ...tagData,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      console.log("✅ Vibe tag added successfully:", tagId);
      return tagId;
    } catch (error) {
      console.error("❌ Failed to add vibe tag:", error);
      throw error;
    }
  }

  /**
   * Subscribe to user reliability score changes
   */
  subscribeToUserReliabilityScore(userId: string, callback: (score: ReliabilityScore) => void): () => void {
    try {
      const unsubscribe = firestoreService.subscribeToDocument("reliability_scores", userId, (doc) => {
        if (doc) {
          callback(doc as ReliabilityScore);
        }
      });
      return unsubscribe;
    } catch (error) {
      console.error("❌ Failed to subscribe to reliability score:", error);
      return () => {};
    }
  }

  /**
   * Subscribe to user badges
   */
  subscribeToUserBadges(userId: string, callback: (badges: CommunityBadge[]) => void): () => void {
    try {
      const unsubscribe = firestoreService.subscribeToCollection("community_badges", (docs) => {
        const userBadges = docs.filter((doc: any) => doc.userId === userId && doc.isActive);
        callback(userBadges as CommunityBadge[]);
      });
      return unsubscribe;
    } catch (error) {
      console.error("❌ Failed to subscribe to user badges:", error);
      throw error;
    }
  }

  /**
   * Subscribe to room listings
   */
  subscribeToRoomListings(callback: (listings: RoomListing[]) => void): () => void {
    try {
      const unsubscribe = firestoreService.subscribeToCollection("room_listings", (docs) => {
        const activeListings = docs.filter((doc: any) => doc.status === "active");
        callback(activeListings as RoomListing[]);
      });
      return unsubscribe;
    } catch (error) {
      console.error("❌ Failed to subscribe to room listings:", error);
      throw error;
    }
  }

  /**
   * Subscribe to marketplace items
   */
  subscribeToMarketplaceItems(callback: (items: MarketplaceItem[]) => void): () => void {
    try {
      const unsubscribe = firestoreService.subscribeToCollection("marketplace_items", (docs) => {
        const activeItems = docs.filter((doc: any) => doc.status === "active");
        callback(activeItems as MarketplaceItem[]);
      });
      return unsubscribe;
    } catch (error) {
      console.error("❌ Failed to subscribe to marketplace items:", error);
      return () => {};
    }
  }

  // ==================== COMMUNITY LEADERBOARDS ====================

  /**
   * Get community leaderboards
   */
  async getCommunityLeaderboards(type: "reliability" | "activity" | "helpfulness"): Promise<CommunityLeaderboard[]> {
    try {
      const queryFilters: Array<{ field: string; operator: any; value: any }> = [
        { field: "type", operator: "==", value: type },
        { field: "isActive", operator: "==", value: true },
      ];

      const leaderboards = await firestoreService.queryDocuments(
        "community_leaderboards",
        queryFilters,
        "updatedAt",
        "desc",
      );
      return leaderboards as CommunityLeaderboard[];
    } catch (error) {
      console.error("❌ Failed to get community leaderboards:", error);
      return [];
    }
  }

  // ==================== COMMUNITY INSIGHTS ====================

  /**
   * Get community insights for a user
   */
  async getCommunityInsights(
    userId: string,
    communityId: string,
    users: User[],
    expenses: any[],
    budgets: any[],
    goals: any[],
    communityPosts: CommunityPost[],
    roomListings: RoomListing[],
    marketplaceItems: MarketplaceItem[],
  ) {
    try {
      return await this.insightsService.generateCommunityInsights(
        userId,
        communityId,
        users,
        expenses,
        budgets,
        goals,
        communityPosts,
        roomListings,
        marketplaceItems,
      );
    } catch (error) {
      console.error("❌ Failed to get community insights:", error);
      throw error;
    }
  }

  // ==================== ENGAGEMENT ACTIONS ====================

  /**
   * Like a community post
   */
  async likePost(postId: string, userId: string): Promise<void> {
    try {
      const post = await firestoreService.getDocument("community_posts", postId);
      if (!post) throw new Error("Post not found");

      const newLikes = (post.likes || 0) + 1;
      await firestoreService.updateDocument("community_posts", postId, {
        likes: newLikes,
        updatedAt: new Date(),
      });

      console.log("✅ Post liked successfully");
    } catch (error) {
      console.error("❌ Failed to like post:", error);
      throw error;
    }
  }

  /**
   * Comment on a community post
   */
  async commentOnPost(postId: string, userId: string, comment: string): Promise<void> {
    try {
      const post = await firestoreService.getDocument("community_posts", postId);
      if (!post) throw new Error("Post not found");

      const newComments = (post.comments || 0) + 1;
      await firestoreService.updateDocument("community_posts", postId, {
        comments: newComments,
        updatedAt: new Date(),
      });

      // Create comment document
      await firestoreService.createDocument("post_comments", {
        postId,
        userId,
        comment,
        createdAt: new Date(),
      });

      console.log("✅ Comment added successfully");
    } catch (error) {
      console.error("❌ Failed to add comment:", error);
      throw error;
    }
  }

  /**
   * Share a community post
   */
  async sharePost(postId: string, userId: string): Promise<void> {
    try {
      const post = await firestoreService.getDocument("community_posts", postId);
      if (!post) throw new Error("Post not found");

      const newShares = (post.shares || 0) + 1;
      await firestoreService.updateDocument("community_posts", postId, {
        shares: newShares,
        updatedAt: new Date(),
      });

      console.log("✅ Post shared successfully");
    } catch (error) {
      console.error("❌ Failed to share post:", error);
      throw error;
    }
  }

  // ==================== SEARCH FUNCTIONALITY ====================

  /**
   * Search across all community content
   */
  async searchCommunity(
    query: string,
    filters?: {
      type?: string;
      category?: string;
      location?: string;
      limit?: number;
    },
  ): Promise<{
    posts: CommunityPost[];
    rooms: RoomListing[];
    marketplace: MarketplaceItem[];
    roommates: RoommateSearch[];
  }> {
    try {
      const searchResults = {
        posts: [] as CommunityPost[],
        rooms: [] as RoomListing[],
        marketplace: [] as MarketplaceItem[],
        roommates: [] as RoommateSearch[],
      };

      // Search posts
      if (!filters?.type || filters.type === "all" || filters.type === "post") {
        const postsFilters = [
          { field: "isActive", operator: "==", value: true },
          { field: "title", operator: ">=", value: query },
          { field: "title", operator: "<=", value: query + "\uf8ff" },
        ];
        searchResults.posts = (await firestoreService.queryDocuments(
          "community_posts",
          postsFilters,
        )) as CommunityPost[];
      }

      // Search rooms
      if (!filters?.type || filters.type === "all" || filters.type === "room") {
        const roomsFilters = [
          { field: "status", operator: "==", value: "active" },
          { field: "title", operator: ">=", value: query },
          { field: "title", operator: "<=", value: query + "\uf8ff" },
        ];
        searchResults.rooms = (await firestoreService.queryDocuments("room_listings", roomsFilters)) as RoomListing[];
      }

      // Search marketplace
      if (!filters?.type || filters.type === "all" || filters.type === "marketplace") {
        const marketplaceFilters = [
          { field: "status", operator: "==", value: "active" },
          { field: "title", operator: ">=", value: query },
          { field: "title", operator: "<=", value: query + "\uf8ff" },
        ];
        searchResults.marketplace = (await firestoreService.queryDocuments(
          "marketplace_items",
          marketplaceFilters,
        )) as MarketplaceItem[];
      }

      // Search roommates
      if (!filters?.type || filters.type === "all" || filters.type === "roommate") {
        const roommatesFilters = [
          { field: "status", operator: "==", value: "active" },
          { field: "title", operator: ">=", value: query },
          { field: "title", operator: "<=", value: query + "\uf8ff" },
        ];
        searchResults.roommates = (await firestoreService.queryDocuments(
          "roommate_searches",
          roommatesFilters,
        )) as RoommateSearch[];
      }

      // Apply limit if specified
      if (filters?.limit) {
        searchResults.posts = searchResults.posts.slice(0, filters.limit);
        searchResults.rooms = searchResults.rooms.slice(0, filters.limit);
        searchResults.marketplace = searchResults.marketplace.slice(0, filters.limit);
        searchResults.roommates = searchResults.roommates.slice(0, filters.limit);
      }

      return searchResults;
    } catch (error) {
      console.error("❌ Failed to search community:", error);
      return {
        posts: [],
        rooms: [],
        marketplace: [],
        roommates: [],
      };
    }
  }

  // ==================== ANALYTICS & INSIGHTS ====================

  /**
   * Get community statistics
   */
  async getCommunityStats(): Promise<{
    totalMembers: number;
    totalPosts: number;
    totalRooms: number;
    totalMarketplaceItems: number;
    activeUsers: number;
  }> {
    try {
      const [members, posts, rooms, marketplace] = await Promise.all([
        firestoreService.queryDocuments("community_members", [{ field: "isActive", operator: "==", value: true }]),
        firestoreService.queryDocuments("community_posts", [{ field: "isActive", operator: "==", value: true }]),
        firestoreService.queryDocuments("room_listings", [{ field: "status", operator: "==", value: "active" }]),
        firestoreService.queryDocuments("marketplace_items", [{ field: "status", operator: "==", value: "active" }]),
      ]);

      return {
        totalMembers: members.length,
        totalPosts: posts.length,
        totalRooms: rooms.length,
        totalMarketplaceItems: marketplace.length,
        activeUsers: members.filter((m: any) => m.lastActiveAt > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length,
      };
    } catch (error) {
      console.error("❌ Failed to get community stats:", error);
      return {
        totalMembers: 0,
        totalPosts: 0,
        totalRooms: 0,
        totalMarketplaceItems: 0,
        activeUsers: 0,
      };
    }
  }
}
